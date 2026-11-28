// 13 · AI mentor. Five modes, every answer grounded in the user's own book cards and own records.
// The Claude API key stays on this device (same key as the lexicon / book modules).
import { bestModel, fastModel, getKey, openAiSettings, explainError, HEADERS } from '../ai11.js';
import { useEffect, useRef, useState } from 'preact/hooks';
import { useStore, update, uid } from '../store.js';
import { copyText } from './More.jsx';
import { Header, Icon, toast } from '../components/ui.jsx';
import { CARDS, topicOf } from '../okuma.js';
import { AI_KEY, pickCards } from './BookCourse.jsx';
import { weakTopics } from '../lab.js';
import { skillDomains, fmtPct } from '../metrics.js';

export const MODES = [
  { id: 'explain', name: 'Explain', tr: 'Açıkla', blurb: 'Asks what you want explained and answers only from your book cards, with sources.',
    sys: 'Mode EXPLAIN: explain the concept the user asks about using only the cards. Short paragraphs, one concrete everyday example, then the card titles you used.' },
  { id: 'socratic', name: 'Socratic', tr: 'Sokratik', blurb: 'Never gives the answer first: asks you one question at a time until you reach it.',
    sys: 'Mode SOCRATIC: do not give the answer. Ask exactly one short question that moves the user one step closer, based on the cards. After the user answers, say what was right, then ask the next question. Give the full answer only if the user writes "cevap" or "answer".' },
  { id: 'devil', name: "Devil's advocate", tr: 'Şeytanın avukatı', blurb: 'Takes your reading and argues the strongest alternative explanations.',
    sys: "Mode DEVIL'S ADVOCATE: the user gives an observation and their reading. List the 3 strongest alternative explanations (context, baseline, physical causes such as cold, tiredness, comfort, habit), say what single observation or question would separate them, and give a rough probability split. Never treat one behaviour as proof." },
  { id: 'debrief', name: 'Debrief', tr: 'Değerlendirme', blurb: 'Reviews your latest field notes, studio sessions and case files and names one thing to change.',
    sys: 'Mode DEBRIEF: you receive the user\'s own recent records. Point out (1) one thing done well, (2) the most important pattern of error, with the record it comes from, (3) one concrete drill for tomorrow from the cards. Do not invent records.' },
  { id: 'coach', name: 'Training coach', tr: 'Antrenman koçu', blurb: 'Builds a 20-minute plan from your weakest skills and mastery data.',
    sys: 'Mode TRAINING COACH: you receive mastery numbers per skill. Build a 20-minute plan in 3–4 blocks (minutes, which module, what to look for), prioritising the weakest skills with data and one skill with no data yet. Ground every look-for in a card.' },
];

const RULES = 'Rules: answer in the user\'s language (Turkish if they write Turkish). Base claims only on the CARDS below; if the cards do not cover it, say "kartlarda bu yok". End with a "Kaynak:" line listing card titles and their src. Eye direction is not a lie detector; a visible behaviour is never proof of hidden romantic interest, intent or deception: always mention baseline, cluster and context, and suggest asking. If a card suggests something manipulative or non-consensual, say so and give the respectful, consent-based alternative.';

function recordsDigest(s) {
  const f = (s.field || []).slice(-5).map((x) => `FIELD ${String(x.t).slice(0, 10)} [${x.kind}, conf ${x.conf}%]: "${(x.text || '').slice(0, 160)}"${x.alt ? ` alt="${x.alt.slice(0, 100)}"` : ''}`);
  const st = (s.studio || []).slice(-3).map((x) => `STUDIO ${String(x.t).slice(0, 10)} ${x.title}: facts ${x.facts.length}, recalled ${x.recalled}, caught ${x.caught.length}/${x.total}, reflect="${(x.reflect || '').slice(0, 120)}"`);
  const cs = Object.entries((s.lab || {}).cases || {}).slice(-4).map(([id, c]) => `CASE ${id}: stars ${c.last}, brier ${c.brier != null ? c.brier.toFixed(2) : '—'}, alt="${(c.alt || '').slice(0, 100)}"`);
  const out = [...f, ...st, ...cs];
  return out.length ? out.join('\n') : '(no records yet)';
}
function masteryDigest(s) {
  const w = weakTopics(s, 6).map((x) => `${topicOf(x.t)[1]}: mastery ${x.m}%, answers ${x.p ? x.p.n : 0}`);
  const d = skillDomains(s).map((x) => `${x.name}: ${fmtPct(x.acc)} (${x.n || 0})`);
  return `Weakest skills:\n${w.join('\n')}\nDomains:\n${d.join('\n')}`;
}

export function buildRequest(mode, s, chat, text, model) {
  const m = MODES.find((x) => x.id === mode) || MODES[0];
  const extra = mode === 'debrief' ? `\n\nUSER RECORDS:\n${recordsDigest(s)}` : mode === 'coach' ? `\n\nMASTERY:\n${masteryDigest(s)}` : '';
  const ctx = pickCards(CARDS, text + ' ' + chat.slice(-2).map((x) => x.text).join(' ') + (mode === 'coach' ? ' ' + weakTopics(s, 4).map((w) => topicOf(w.t)[1]).join(' ') : ''), 24);
  const system = `You are the mentor inside the Bell Method observation-training app.\n${m.sys}\n${RULES}${extra}\n\nCARDS:\n` + ctx.map((c) => `[${c.title}] (${c.src})\nQ: ${c.front}\nA: ${c.back}${c.context ? '\nNote: ' + c.context : ''}`).join('\n\n');
  return { model, max_tokens: 1600, system, messages: [...chat.slice(-8).map((x) => ({ role: x.role, content: x.text })), { role: 'user', content: text }], _refs: ctx.slice(0, 6).map((c) => c.title) };
}

// 11.0 workspace: missing-key state with a link to AI settings, a disclosure of what is sent,
// cancel while waiting, retry after an error, copy an answer or save it to the journal.
export default function Mentor() {
  const s = useStore();
  const [key, setKeyV] = useState(getKey());
  useEffect(() => { const on = () => setKeyV(getKey()); addEventListener('sg-ai', on); addEventListener('focus', on); return () => { removeEventListener('sg-ai', on); removeEventListener('focus', on); }; }, []);
  const [mode, setMode] = useState('explain');
  const [model, setModel] = useState(bestModel());
  const [q, setQ] = useState('');
  const [chats, setChats] = useState({});
  const [busy, setBusy] = useState(false);
  const ctl = useRef(null);
  const chat = chats[mode] || [];
  const m = MODES.find((x) => x.id === mode);
  const starter = { debrief: 'Son kayıtlarımı değerlendir.', coach: 'Bugün için 20 dakikalık plan yap.' }[mode];
  const push = (msg) => setChats((c) => ({ ...c, [mode]: [...(c[mode] || []), msg] }));
  const ask = async (txt, history = chat) => {
    const text = (txt || q).trim(); if (!text || busy) return;
    const req = buildRequest(mode, s, history, text, model);
    const refs = req._refs; delete req._refs;
    setChats((c) => ({ ...c, [mode]: [...history, { role: 'user', text }] })); setQ(''); setBusy(true);
    const ac = new AbortController(); ctl.current = ac;
    let out, err = false;
    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: HEADERS(key), body: JSON.stringify(req), signal: ac.signal });
      const j = await res.json().catch(() => ({}));
      if (res.ok && j.content) { out = j.content.map((b) => b.text || '').join(''); update((st) => { st.aiAsk = [...(st.aiAsk || []), { t: Date.now(), m: 'mentor:' + mode, q: text }].slice(-300); }); }
      else { out = explainError(res.status, j); err = true; }
    } catch (e) { err = true; out = e.name === 'AbortError' ? 'Cancelled.' : explainError(0); }
    ctl.current = null;
    push({ role: 'assistant', text: out, refs: err ? null : refs, err, q: text });
    setBusy(false);
  };
  const cancel = () => { if (ctl.current) ctl.current.abort(); };
  const retry = (k) => { const prev = chat.slice(0, k - 1); ask(chat[k].q, prev); };
  const copy = async (t) => { const ok = await copyText(t); toast(ok ? 'Copied' : 'Copy failed'); };
  const saveNote = (x) => { update((st) => { st.journal = [...(st.journal || []), { id: uid(), t: new Date().toISOString(), text: `AI mentor · ${m.name}\nQ: ${x.q || ''}\n\n${x.text}` }]; }); toast('Saved to the journal'); };
  return (
    <div class="screen">
      <Header back title="AI mentor" kicker="13 · AI mentor" />
      <div class="chip-row mentor-modes" role="group" aria-label="Mentor mode">{MODES.map((x) => <button class={`chip ${mode === x.id ? 'on' : ''}`} aria-pressed={mode === x.id} onClick={() => setMode(x.id)}>{x.name}</button>)}</div>
      <p class="small muted">{m.blurb}</p>
      {!key ? (
        <div class="sg-state">
          <Icon name="key" size={20} />
          <b>Add a Claude API key to use the mentor</b>
          <p>The key is stored only on this device and is never included in backups. Everything else in the app works without it.</p>
          <div class="row"><button class="btn primary sm" onClick={openAiSettings}><Icon name="gear" size={14} /> Open AI settings</button></div>
        </div>
      ) : (
        <>
          <div class="chip-row" role="group" aria-label="Model">{[[bestModel(), 'Best'], [fastModel(), 'Fast']].map(([id, l]) => <button class={`chip ${model === id ? 'on' : ''}`} aria-pressed={model === id} onClick={() => setModel(id)}>{l} <span class="mono small muted" data-notr>{id}</span></button>)}</div>
          <p class="small muted ai-disclose"><Icon name="shield" size={14} /> {mode === 'debrief' ? 'Sent to Anthropic with your key: your question, up to 24 matching book cards and a short digest of your latest field notes, studio sessions and case files.' : mode === 'coach' ? 'Sent to Anthropic with your key: your question, up to 24 matching book cards and your mastery numbers per skill.' : 'Sent to Anthropic with your key: your question, the last 8 messages of this chat and up to 24 matching book cards.'}</p>
          <div class="mentor-log" aria-live="polite">
            {chat.map((x, k) => (
              <div class={`${x.role === 'user' ? 'hx-q' : 'hx-a'} ${x.err ? 'hx-err' : ''}`} style={{ whiteSpace: 'pre-wrap' }}>
                {x.role === 'user' ? <b>{x.text}</b> : x.err ? <span><Icon name="alert" size={14} /> {x.text}</span> : <span data-notr>{x.text}</span>}
                {x.refs && x.refs.length ? <small class="muted" data-notr><br />Kartlar: {x.refs.join(' · ')}</small> : null}
                {x.role === 'assistant' && (
                  <div class="hx-tools">
                    {!x.err && <button class="btn ghost sm" onClick={() => copy(x.text)}><Icon name="copy" size={14} /> Copy</button>}
                    {!x.err && <button class="btn ghost sm" onClick={() => saveNote(x)}><Icon name="notebook" size={14} /> Save to journal</button>}
                    {x.err && x.q && <button class="btn ghost sm" disabled={busy} onClick={() => retry(k)}><Icon name="refresh" size={14} /> Retry</button>}
                  </div>
                )}
              </div>
            ))}
            {busy && <div class="hx-a hx-wait" role="status"><span class="spin" /> <span>Waiting for the answer…</span> <button class="btn ghost sm" onClick={cancel}><Icon name="square" size={14} /> Cancel</button></div>}
          </div>
          {starter && !chat.length && <button class="btn ghost block" onClick={() => ask(starter)}>{starter}</button>}
          <div class="mentor-in">
            <textarea rows="3" aria-label="Message" value={q} placeholder={mode === 'devil' ? 'Ne gördün, nasıl okudun?' : 'Sor…'} onInput={(e) => setQ(e.target.value)} onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); ask(); } }} />
            <div class="mentor-send">
              <button class="btn primary" disabled={busy || !q.trim()} onClick={() => ask()}><Icon name="send" size={16} /> Send</button>
              {chat.length > 0 && <button class="btn ghost sm" disabled={busy} onClick={() => setChats((c) => ({ ...c, [mode]: [] }))}>Clear chat</button>}
            </div>
          </div>
          <p class="small muted">Ctrl + Enter sends.</p>
        </>
      )}
    </div>
  );
}
