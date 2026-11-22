// 13 · AI mentor. Five modes, every answer grounded in the user's own book cards and own records.
// The Claude API key stays on this device (same key as the lexicon / book modules).
import { useState } from 'preact/hooks';
import { useStore, update } from '../store.js';
import { Header } from '../components/ui.jsx';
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

export default function Mentor() {
  const s = useStore();
  const key = (() => { try { return localStorage.getItem(AI_KEY) || ''; } catch (e) { return ''; } })();
  const [mode, setMode] = useState('explain');
  const [model, setModel] = useState('claude-sonnet-5-5');
  const [q, setQ] = useState('');
  const [chats, setChats] = useState({});
  const [busy, setBusy] = useState(false);
  const chat = chats[mode] || [];
  const m = MODES.find((x) => x.id === mode);
  const starter = { debrief: 'Son kayıtlarımı değerlendir.', coach: 'Bugün için 20 dakikalık plan yap.' }[mode];
  const ask = async (txt) => {
    const text = (txt || q).trim(); if (!text || busy) return;
    const req = buildRequest(mode, s, chat, text, model);
    const refs = req._refs; delete req._refs;
    setChats((c) => ({ ...c, [mode]: [...(c[mode] || []), { role: 'user', text }] })); setQ(''); setBusy(true);
    let out;
    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST',
        headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json', 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify(req) });
      const j = await res.json().catch(() => ({}));
      out = res.ok && j.content ? j.content.map((b) => b.text || '').join('') : (res.status === 401 ? 'API anahtarı reddedildi.' : (j.error && j.error.message) || `HTTP ${res.status}`);
      if (res.ok) update((st) => { st.aiAsk = [...(st.aiAsk || []), { t: Date.now(), m: 'mentor:' + mode, q: text }].slice(-300); });
    } catch (e) { out = 'Bağlantı hatası: ' + e.message; }
    setChats((c) => ({ ...c, [mode]: [...(c[mode] || []), { role: 'assistant', text: out, refs }] }));
    setBusy(false);
  };
  return (
    <div class="screen">
      <Header back title="AI mentor" kicker="13 · AI mentor" />
      <div class="chip-row mentor-modes">{MODES.map((x) => <button class={`chip ${mode === x.id ? 'on' : ''}`} onClick={() => setMode(x.id)}>{x.name}</button>)}</div>
      <p class="small muted">{m.blurb}</p>
      {!key ? (
        <p class="small muted">The mentor needs a Claude API key. Enter it once in the lexicon tool (Aa); it is stored only on this device.</p>
      ) : (
        <>
          <div class="chip-row">{[['claude-sonnet-5-5', 'Best'], ['claude-haiku-5-5', 'Fast']].map(([id, l]) => <button class={`chip ${model === id ? 'on' : ''}`} onClick={() => setModel(id)}>{l}</button>)}</div>
          <div class="mentor-log">
            {chat.map((x) => <div class={x.role === 'user' ? 'hx-q' : 'hx-a'} style={{ whiteSpace: 'pre-wrap' }}>{x.role === 'user' ? <b>{x.text}</b> : x.text}{x.refs && x.refs.length ? <small class="muted" data-notr><br />Kartlar: {x.refs.join(' · ')}</small> : null}</div>)}
            {busy && <p class="small muted">…</p>}
          </div>
          {starter && !chat.length && <button class="btn ghost block" onClick={() => ask(starter)}>{starter}</button>}
          <div class="mentor-in">
            <textarea rows="3" value={q} placeholder={mode === 'devil' ? 'Ne gördün, nasıl okudun?' : 'Sor…'} onInput={(e) => setQ(e.target.value)} onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); ask(); } }} />
            <button class="btn primary" disabled={busy || !q.trim()} onClick={() => ask()}>Send</button>
          </div>
        </>
      )}
    </div>
  );
}
