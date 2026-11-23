// Answer reveal: the full explanation is shown at once (a 'shorter view' toggle is remembered).
// why · why your choice is weaker · what the book says · option by option · video or animated explainer ·
// more source cards · what went wrong · remember · check yourself · AI tutor on request (grounded in the cards)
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

const first = (t) => (t || '').split(/(?<=[.!?…])\s+/u)[0];
const DEFAULT_PRINCIPLE = 'Read behaviour as evidence: what you saw, in which context, as part of which cluster — then how sure you can be.';

export default function Reveal({ sq, pick, cat, onNext, onRetry, last, order }) {
  const s = useStore();
  const ok = sq.options[pick] && sq.options[pick].ok;
  const best = sq.options.find((o) => o.ok);
  const [brief, setBrief] = useState(() => { try { return localStorage.getItem('sg-reveal-brief') === '1'; } catch (e) { return false; } });
  const [saved, setSaved] = useState(!!(qa(s).rev || {})[sq.id]);
  const [ai, setAi] = useState((qa(s).ai || {})[sq.id] || null);
  const [busy, setBusy] = useState(false);
  const [showFollow, setShowFollow] = useState(false);
  const cards = ((sq.source && sq.source.cards) || []).map((id) => CARD[id]).filter(Boolean);
  const main = cards[0];
  const clips = clipsFor(sq);
  const remember = sq.explanation.remember || (main && main.hook) || null;
  const toggleBrief = () => { const v = !brief; setBrief(v); try { localStorage.setItem('sg-reveal-brief', v ? '1' : '0'); } catch (e) {} };
  const runAI = async () => {
    setBusy(true);
    const r = await askTutor(sq, pick, cards);
    setAi(r);
    if (r.ok) update((st) => { st.qa = st.qa || { log: [], rev: {}, ai: {}, gen: [] }; st.qa.ai = { ...(st.qa.ai || {}), [sq.id]: r }; });
    setBusy(false);
  };
  const H = ({ n, children }) => <h4 class="rv-h"><span class="rv-n">{n}</span>{children}</h4>;
  return (
    <section class={`rv ${ok ? 'ok' : 'no'}`} aria-live="polite">
      <div class="rv-head">{ok ? 'Correct' : 'Not quite'}</div>
      <div class="rv-grid">
        <div class={`rv-box ${ok ? 'ok' : 'no'}`}><small>Your answer</small><b>{sq.options[pick] ? sq.options[pick].t : '—'}</b></div>
        {!ok && <div class="rv-box ok"><small>Best-supported answer</small><b>{best && best.t}</b></div>}
      </div>

      <H n={1}>Why this is the answer</H>
      <p class="rv-p">{sq.explanation.short}</p>
      {!ok && sq.options[pick] && sq.options[pick].why && <p class="rv-p rv-mine"><b>Why your choice is weaker: </b>{sq.options[pick].why}</p>}
      {sq.explanation.caution && <p class="rv-caution"><b>Careful: </b>{sq.explanation.caution}</p>}

      {!brief && (
        <>
          {main && (
            <>
              <H n={2}>What the book says</H>
              <div class="rv-card"><b>{main.title}</b>{main.front && <i class="rv-cq">{main.front}</i>}<span>{main.back}</span>{main.context && <small>{main.context}</small>}</div>
              <p class="rv-src">{sq.source.ref}</p>
            </>
          )}
          <H n={main ? 3 : 2}>Option by option</H>
          <ul class="rv-all">
            {(order || sq.options.map((_, k) => k)).map((k) => sq.options[k]).map((o, i, arr) => { const k = (order || sq.options.map((_, j) => j))[i]; return (
              <li class={o.ok ? 'is-ok' : k === pick ? 'is-mine' : ''}>
                <span class="rv-mark" aria-hidden="true">{o.ok ? '✓' : '✗'}</span>
                <div><b>{o.t}</b>{k === pick && <small class="rv-tag">your choice</small>}
                  <span>{o.ok ? first(sq.explanation.short) : (o.why || 'The book does not support this option for this question; compare it with the source text above.')}</span></div>
              </li>
            ); })}
          </ul>
          {(clips.length > 0 || main) && <H n={main ? 4 : 3}>See it</H>}
          {clips.length > 0 && (
            <div class="rv-vid">
              <Player clip={clips[0]} />
              {clips.length > 1 && <small class="muted">{clips.length} clips show this — more in the clip library.</small>}
            </div>
          )}
          {!clips.length && main && <Explainer card={main} compact />}
          {cards.length > 1 && (
            <details class="rv-more"><summary>More from the book ({cards.length - 1})</summary>
              {cards.slice(1, 4).map((c) => <div class="rv-card"><b>{c.title}</b><span>{c.back}</span>{c.context && <small>{c.context}</small>}</div>)}
            </details>
          )}
          {!ok && cat && ERR[cat] && (
            <div class="rv-err"><small>What went wrong</small><b>{ERR[cat].l}</b><span>{ERR[cat].fix}</span></div>
          )}
          {sq.explanation.misconception && <p class="rv-p"><b>Common misconception: </b>{sq.explanation.misconception}</p>}
          <div class="rv-remember"><small>Remember</small><b>{remember || sq.explanation.principle || DEFAULT_PRINCIPLE}</b></div>
          <div class="rv-follow">
            <small>Check yourself</small>
            {sq.followUp ? (<><p>{sq.followUp.q}</p>{showFollow ? <p class="rv-p"><b>{sq.followUp.a}</b></p> : <button class="btn sm ghost" onClick={() => setShowFollow(true)}>Show answer</button>}</>)
              : <p>Explain the answer in one sentence in your own words, then compare it with “What the book says”.</p>}
          </div>
        </>
      )}
      {ai && (
        <>
          <H n="AI">AI tutor</H>
          {ai.ok ? <div class="rv-ai"><p style={{ whiteSpace: 'pre-wrap' }}>{ai.text}</p><small class="muted">AI explanation based only on the linked source cards{ai.flags && ai.flags.length ? ` · checks: ${ai.flags.join(', ')}` : ''}.</small></div> : <p class="small" style={{ color: 'var(--error)' }}>{ai.text}</p>}
        </>
      )}

      <div class="rv-actions">
        {!ok && onRetry && <button class="btn ghost" onClick={onRetry}>Try again</button>}
        <button class="btn ghost" onClick={toggleBrief}>{brief ? 'Detailed explanation' : 'Shorter view'}</button>
        <button class="btn ghost" disabled={busy} onClick={runAI}>{busy ? 'Thinking…' : 'Explain more (AI)'}</button>
        <button class="btn ghost" disabled={saved} onClick={() => { saveForReview(sq); setSaved(true); }}>{saved ? 'In review' : 'Save to review'}</button>
        <button class="btn primary" data-primary onClick={onNext}>{last ? 'See results' : 'Next'}</button>
      </div>
    </section>
  );
}
