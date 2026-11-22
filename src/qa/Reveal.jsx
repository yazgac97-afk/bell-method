// Answer reveal with layered explanations (levels 1–8, revealed one by one).
// 1 answer · 2 why · 3 evidence (source card + video) · 4 why the others are weaker ·
// 5 principle / remember · 6 reasoning error & misconception · 7 follow-up · 8 AI tutor (grounded)
import { useState } from 'preact/hooks';
import { useStore, update } from '../store.js';
import { CARDS } from '../okuma.js';
import { CLIPS } from '../videos.js';
import { Player } from '../screens/Videos.jsx';
import Explainer from '../components/Explainer.jsx';
import { ERR, saveForReview, qa } from './engine.js';
import { askTutor } from './tutor.js';

const CARD = Object.fromEntries(CARDS.map((c) => [c.id, c]));
const CLIP_OF = (() => { const m = {}; for (const k of CLIPS) for (const id of k.c) (m[id] = m[id] || []).push(k); return m; })();
export const LEVELS = ['Answer', 'Why', 'Evidence', 'Why the others are weaker', 'Principle', 'Reasoning error', 'Follow-up', 'AI tutor'];

export function clipsFor(sq) {
  const out = [];
  for (const id of (sq.source && sq.source.cards) || []) for (const k of CLIP_OF[id] || []) if (!out.includes(k)) out.push(k);
  return out;
}

export default function Reveal({ sq, pick, cat, onNext, onRetry, last }) {
  const s = useStore();
  const ok = sq.options[pick] && sq.options[pick].ok;
  const best = sq.options.find((o) => o.ok);
  const [lvl, setLvl] = useState(sq.difficulty >= 3 || !ok ? 3 : 2);
  const [saved, setSaved] = useState(!!(qa(s).rev || {})[sq.id]);
  const [ai, setAi] = useState((qa(s).ai || {})[sq.id] || null);
  const [busy, setBusy] = useState(false);
  const [showFollow, setShowFollow] = useState(false);
  const cards = ((sq.source && sq.source.cards) || []).map((id) => CARD[id]).filter(Boolean);
  const clips = clipsFor(sq);
  const others = sq.options.filter((o) => !o.ok);
  const runAI = async () => {
    setBusy(true);
    const r = await askTutor(sq, pick, cards);
    setAi(r);
    if (r.ok) update((st) => { st.qa = st.qa || { log: [], rev: {}, ai: {}, gen: [] }; st.qa.ai = { ...(st.qa.ai || {}), [sq.id]: r }; });
    setBusy(false);
    setLvl(8);
  };
  const H = ({ n, children }) => <h4 class="rv-h"><span class="rv-n">{n}</span>{children}</h4>;
  return (
    <section class={`rv ${ok ? 'ok' : 'no'}`} aria-live="polite">
      <div class="rv-head">{ok ? 'Correct' : 'Not quite'}</div>
      <div class="rv-grid">
        <div class={`rv-box ${ok ? 'ok' : 'no'}`}><small>Your answer</small><b>{sq.options[pick] ? sq.options[pick].t : '—'}</b></div>
        {!ok && <div class="rv-box ok"><small>Best-supported answer</small><b>{best && best.t}</b></div>}
      </div>
      <H n={2}>Why</H>
      <p class="rv-p">{sq.explanation.short}</p>
      {sq.explanation.caution && <p class="rv-caution">{sq.explanation.caution}</p>}
      {!ok && sq.options[pick] && sq.options[pick].why && <p class="rv-p"><b>Your choice: </b>{sq.options[pick].why}</p>}

      {lvl >= 3 && (
        <>
          <H n={3}>Evidence</H>
          <p class="rv-src">{sq.source.ref}</p>
          {cards.slice(0, 2).map((c) => (
            <div class="rv-card"><b>{c.title}</b><span>{c.back}</span>{c.context && <small>{c.context}</small>}</div>
          ))}
          {clips.length > 0 && (
            <div class="rv-vid">
              <Player clip={clips[0]} />
              {clips.length > 1 && <small class="muted">{clips.length} clips show this — more in the clip library.</small>}
            </div>
          )}
          {!clips.length && cards.length > 0 && <Explainer card={cards[0]} compact />}
          {!cards.length && <p class="small muted">No source card is linked to this question yet; the reference above is the book section.</p>}
        </>
      )}
      {lvl >= 4 && (
        <>
          <H n={4}>Why the others are weaker</H>
          <ul class="rv-others">
            {others.map((o) => <li><b>{o.t}</b><span>{o.why || 'No separate note for this option yet — the book supports the answer above. Ask the AI tutor for a source-based comparison.'}</span></li>)}
          </ul>
        </>
      )}
      {lvl >= 5 && (
        <>
          <H n={5}>Principle</H>
          <p class="rv-p">{sq.explanation.principle || sq.explanation.remember || 'Read behaviour as evidence: what you saw, in which context, as part of which cluster — then how sure you can be.'}</p>
        </>
      )}
      {lvl >= 6 && (
        <>
          <H n={6}>Reasoning error</H>
          {ok ? <p class="rv-p">No error this time.</p> : cat && ERR[cat] ? <p class="rv-p"><b>{ERR[cat].l}</b> · {ERR[cat].fix}</p> : <p class="rv-p">Not classified.</p>}
          {sq.explanation.misconception && <p class="rv-p"><b>Common misconception: </b>{sq.explanation.misconception}</p>}
        </>
      )}
      {lvl >= 7 && (
        <>
          <H n={7}>Follow-up</H>
          {sq.followUp ? (
            <div class="rv-follow"><p>{sq.followUp.q}</p>{showFollow ? <p class="rv-p"><b>{sq.followUp.a}</b></p> : <button class="btn sm ghost" onClick={() => setShowFollow(true)}>Show answer</button>}</div>
          ) : <p class="rv-p">Explain the answer in one sentence in your own words, then check it against the evidence above.</p>}
        </>
      )}
      {(lvl >= 8 || ai) && (
        <>
          <H n={8}>AI tutor</H>
          {!ai && <p class="small muted">Ask the AI tutor for a deeper, source-based explanation.</p>}
          {ai && (ai.ok ? <div class="rv-ai"><p style={{ whiteSpace: 'pre-wrap' }}>{ai.text}</p><small class="muted">AI explanation based only on the linked source cards{ai.flags && ai.flags.length ? ` · checks: ${ai.flags.join(', ')}` : ''}.</small></div> : <p class="small" style={{ color: 'var(--error)' }}>{ai.text}</p>)}
        </>
      )}
      {sq.explanation.remember && <div class="rv-remember"><small>Remember</small><b>{sq.explanation.remember}</b></div>}

      <div class="rv-actions">
        {!ok && onRetry && <button class="btn ghost" onClick={onRetry}>Try again</button>}
        {lvl < 8 && <button class="btn ghost" onClick={() => setLvl(lvl + 1)}>Detailed explanation <small class="muted">{lvl}/8</small></button>}
        <button class="btn ghost" disabled={busy} onClick={runAI}>{busy ? 'Thinking…' : 'Ask AI'}</button>
        <button class="btn ghost" disabled={saved} onClick={() => { saveForReview(sq); setSaved(true); }}>{saved ? 'In review' : 'Save to review'}</button>
        <button class="btn primary" data-primary onClick={onNext}>{last ? 'See results' : 'Next'}</button>
      </div>
    </section>
  );
}
