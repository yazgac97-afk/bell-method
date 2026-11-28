import { bestModel, fastModel, getKey, openAiSettings, explainError, HEADERS } from '../ai11.js';
import { copyText } from './More.jsx';
import QuizRun from '../qa/QuizRun.jsx';
// Generic book course: every card of a book in book order, grouped by part and chapter, taught through
// our real-person clips (figüranlar). Used by the Pandora's Box and Ekman modules.
// src format: "<Part>, Bölüm N — Chapter / Section" (or "Chapter: Section"); "<Part>, Giriş" etc. → chapter 0.
import { useEffect, useMemo, useState } from 'preact/hooks';
import { useStore, update } from '../store.js';
import { Header, Icon, buzz, toast } from '../components/ui.jsx';
import { sfx } from '../components/fx.js';
import { CARDS, QUIZ, SCEN, srsOf, isLearned, rate, saveTest, shuffle } from '../okuma.js';
import { CLIPS } from '../videos.js';
import { Player, FIG10 } from './Videos.jsx';
import Explainer from '../components/Explainer.jsx';

export function parseSrc(src) {
  const m0 = (src || '').match(/^(Etkili Beden Dili) — (.+)$/) || (src || '').match(/^(.*?),\s*(.*)$/) || (src || '').match(/^(.+?) — (.+)$/);
  const part = m0 ? m0[1].trim() : '';
  const s = m0 ? m0[2] : src || '';
  const m = s.match(/^Bölüm (\d+) — (.+?) \/ (.+)$/) || s.match(/^Bölüm (\d+) — (.+?):\s*(.+)$/);
  if (m) return { part, ch: +m[1], chTitle: m[2].trim(), sec: m[3].trim() };
  const m2 = s.match(/^Bölüm (\d+) — (.+)$/);
  if (m2) return { part, ch: +m2[1], chTitle: m2[2].trim(), sec: '' };
  const m3 = s.match(/^(.+?) \/ (.+)$/) || (part === 'Etkili Beden Dili' && s.match(/^([^:]{3,60}):\s*(.+)$/));
  if (m3) return { part, ch: 0, chTitle: m3[1].trim(), sec: m3[2].trim() };
  return { part, ch: 0, chTitle: s.trim() || 'Giriş', sec: '' };
}

export const CLIPS_OF = (() => {
  const m = {};
  for (const k of CLIPS) for (const id of k.c) (m[id] = m[id] || []).push(k);
  return m;
})();

function buildChapters(cards, parts) {
  const map = new Map();
  for (const c of cards) {
    const p = parseSrc(c.src);
    const key = p.part + '|' + p.ch + '|' + (p.ch ? '' : p.chTitle);
    if (!map.has(key)) map.set(key, { key, part: p.part, ch: p.ch, title: p.chTitle, cards: [], secs: [] });
    const ch = map.get(key);
    ch.cards.push(c);
    if (p.sec && !ch.secs.includes(p.sec)) ch.secs.push(p.sec);
    c._sec = p.sec;
  }
  const pi = (x) => { const i = (parts || []).indexOf(x); return i < 0 ? 99 : i; };
  // keep book order: by part order, then first appearance (cards are in book order)
  return [...map.values()].sort((a, b) => pi(a.part) - pi(b.part) || cards.indexOf(a.cards[0]) - cards.indexOf(b.cards[0]));
}

/** Real-person clip when one exists, otherwise the code-drawn explainer. */
export function CardMedia({ card, compact }) {
  return (CLIPS_OF[card.id] || []).length ? <CardClips card={card} /> : <Explainer card={card} compact={compact} />;
}

export function CardClips({ card }) {
  const list = CLIPS_OF[card.id] || [];
  const [i, setI] = useState(0);
  useEffect(() => setI(0), [card.id]);
  if (!list.length) return null;
  const k = list[Math.min(i, list.length - 1)];
  return (
    <div class="hx-clip">
      <Player clip={k} hideTitle />
      <div class="chip-row">
        {list.map((x, j) => <button class={`chip ${j === i ? 'on' : ''}`} onClick={() => setI(j)}>{x.n.length > 26 ? x.n.slice(0, 25) + '…' : x.n} · {(FIG10[x.g] || '').split(' · ')[0]}</button>)}
      </div>
    </div>
  );
}

// 11.0 book workspace helpers: bookmarks, per-card notes and the last position per book
// (additive store keys: bookmarks, cardNotes, bookPos).
export const isMarked = (s, id) => (s.bookmarks || []).includes(id);
export function toggleMark(id) { update((st) => { const b = st.bookmarks || []; st.bookmarks = b.includes(id) ? b.filter((x) => x !== id) : [...b, id]; }); }
function CardTools({ c }) {
  const s = useStore();
  const note = (s.cardNotes || {})[c.id] || '';
  const [open, setOpen] = useState(!!note);
  useEffect(() => setOpen(!!note), [c.id]);
  return (
    <div class="bk-tools">
      <div class="bk-row">
        <button class={`btn ghost sm ${isMarked(s, c.id) ? 'on' : ''}`} aria-pressed={isMarked(s, c.id)} onClick={() => { toggleMark(c.id); toast(isMarked(s, c.id) ? 'Bookmark removed' : 'Bookmarked'); }}><Icon name="bookmark" size={14} /> {isMarked(s, c.id) ? 'Bookmarked' : 'Bookmark'}</button>
        <button class="btn ghost sm" aria-expanded={open} onClick={() => setOpen(!open)}><Icon name="note" size={14} /> {note ? 'Note' : 'Add note'}</button>
      </div>
      {open && <textarea class="bk-note" rows="3" aria-label="Your note on this card" placeholder="Your note: an example you saw, a question, a link to another card…" value={note} onInput={(e) => { const v = e.currentTarget.value; update((st) => { st.cardNotes = { ...(st.cardNotes || {}), [c.id]: v }; if (!v) delete st.cardNotes[c.id]; }); }} />}
    </div>
  );
}

function Learn({ ch, startAt, onExit, book }) {
  const s = useStore();
  const [i, setI] = useState(startAt || 0);
  const [shown, setShown] = useState(false);
  const c = ch.cards[i];
  useEffect(() => setShown(false), [c.id]);
  useEffect(() => { if (book) update((st) => { st.bookPos = { ...(st.bookPos || {}), [book]: { ch: ch.key, i, t: Date.now() } }; }); }, [c.id]);
  const r = srsOf(s, c.id);
  const go = (d) => setI((x) => Math.max(0, Math.min(ch.cards.length - 1, x + d)));
  const mark = (v) => { rate(c.id, v); buzz(8); if (i < ch.cards.length - 1) go(1); else onExit(); };
  const vid = !!CLIPS_OF[c.id];
  return (
    <div class="hx-learn">
      <div class="pt-top"><button class="btn ghost" onClick={onExit}><Icon name="back" size={16} /> Chapter</button><span class="small muted">{i + 1} / {ch.cards.length}</span></div>
      <div class="hx-bar"><span style={{ width: `${((i + 1) / ch.cards.length) * 100}%` }} /></div>
      {c._sec && <div class="small muted">{c._sec}</div>}
      <h3 class="hx-title">{c.title}{isLearned(r) && <span class="chip on" style={{ marginLeft: 8 }}>learned</span>}</h3>
      {vid && <CardClips card={c} />}
      <p class="hx-q">{c.front}</p>
      <CardTools c={c} />
      {!shown && <button class="btn primary block" data-primary onClick={() => setShown(true)}>{vid ? 'I watched the clip — show the answer' : 'Show the answer'}</button>}
      {shown && <>
        <p class="hx-a">{c.back}</p>
        {!vid && <Explainer card={c} />}
        {c.hook && <p class="hx-hook"><b>Remember:</b> {c.hook}</p>}
        {c.context && <p class="small muted hx-ctx">{c.context}</p>}
        <div class="btn-row three">
          <button class="btn ghost" onClick={() => mark(0)}>Show again</button>
          <button class="btn ghost" onClick={() => mark(1)}>Zor</button>
          <button class="btn primary" data-primary onClick={() => mark(2)}>Learned it</button>
        </div>
      </>}
      <div class="vid-nav">
        <button class="btn ghost" disabled={i === 0} onClick={() => go(-1)}><Icon name="left" size={16} /> Previous</button>
        <button class="btn ghost" disabled={i === ch.cards.length - 1} onClick={() => go(1)}>Sonraki →</button>
      </div>
    </div>
  );
}

function Quiz({ items, scope, onExit, n = 12 }) {
  return <QuizRun items={items} n={n} scope={scope} onExit={onExit} />;
}

function Chapter({ ch, qs, book, onBack, jump }) {
  const s = useStore();
  const [mode, setMode] = useState(jump != null ? 'learn' : null);
  const [start, setStart] = useState(jump || 0);
  const learned = ch.cards.filter((c) => isLearned(srsOf(s, c.id))).length;
  const vids = ch.cards.filter((c) => CLIPS_OF[c.id]).length;
  if (mode === 'learn') return <Learn ch={ch} startAt={start} book={book} onExit={() => setMode(null)} />;
  if (mode === 'quiz') return <Quiz items={qs} scope={book + ':' + ch.key} onExit={() => setMode(null)} />;
  const firstNew = Math.max(0, ch.cards.findIndex((c) => !isLearned(srsOf(s, c.id))));
  const row = (c) => (
    <button class="hx-row" onClick={() => { setStart(ch.cards.indexOf(c)); setMode('learn'); }}>
      <span class={`hx-dot ${isLearned(srsOf(s, c.id)) ? 'on' : srsOf(s, c.id) ? 'mid' : ''}`} />
      <span class="hx-row-t">{c.title}</span>
      {isMarked(s, c.id) && <span class="bk-ic" title="Bookmarked"><Icon name="bookmark" size={14} label="Bookmarked" /></span>}
      {(s.cardNotes || {})[c.id] && <span class="bk-ic" title="Has a note"><Icon name="note" size={14} label="Has a note" /></span>}
      {CLIPS_OF[c.id] && <span class="chip">▶ {CLIPS_OF[c.id].length}</span>}
    </button>
  );
  return (
    <div>
      <div class="pt-top"><button class="btn ghost" onClick={onBack}><Icon name="back" size={16} /> Chapters</button><span class="small muted">{`${learned}/${ch.cards.length} learned · ${vids} cards with clips`}</span></div>
      {ch.part && <div class="small muted">{ch.part}</div>}
      <h3 class="hx-title">{ch.ch ? <span>{`Chapter ${ch.ch} —`}</span> : ''} <span data-notr>{ch.title}</span></h3>
      <div class="btn-row">
        <button class="btn primary" data-primary onClick={() => { setStart(firstNew); setMode('learn'); }}>{learned ? 'Continue where you left off' : 'Start learning'}</button>
        <button class="btn ghost" disabled={!qs.length} onClick={() => setMode('quiz')}>{`Chapter test (${qs.length})`}</button>
      </div>
      {ch.secs.length ? ch.secs.map((sec) => (
        <div class="hx-sec"><h4 class="sr-h">{sec}</h4>{ch.cards.filter((c) => c._sec === sec).map(row)}</div>
      )).concat(ch.cards.some((c) => !c._sec) ? [<div class="hx-sec">{ch.cards.filter((c) => !c._sec).map(row)}</div>] : []) : ch.cards.map(row)}
    </div>
  );
}

export function Drill({ cards, logKey }) {
  const VIS = useMemo(() => cards.filter((c) => CLIPS_OF[c.id]), [cards]);
  const [q, setQ] = useState(null);
  const [pick, setPick] = useState(null);
  const [score, setScore] = useState({ n: 0, r: 0 });
  const next = () => {
    if (VIS.length < 2) return;
    const card = VIS[Math.floor(Math.random() * VIS.length)];
    const clip = shuffle(CLIPS_OF[card.id])[0];
    const others = shuffle(VIS.filter((c) => c.id !== card.id && c.title !== card.title && !clip.c.includes(c.id))).slice(0, 3);
    setQ({ card, clip, opts: shuffle([card, ...others]) }); setPick(null);
  };
  useEffect(next, [VIS.length]);
  if (VIS.length < 2) return <p class="small muted">The clips for this module are still being produced; the drill opens here as they arrive.</p>;
  if (!q) return null;
  const answer = (id) => {
    if (pick) return;
    const ok = id === q.card.id; setPick(id || 'none'); buzz(ok ? 10 : 40); sfx(ok ? 'win' : 'tap');
    setScore((x) => ({ n: x.n + 1, r: x.r + (ok ? 1 : 0) }));
    update((st) => { st[logKey] = [...(st[logKey] || []), { t: Date.now(), k: q.clip.k, c: q.card.id, ok }].slice(-500); });
  };
  return (
    <div>
      <p class="small muted">{`Which concept from the book is the person in the clip showing? (${score.r}/${score.n})`}</p>
      <Player clip={q.clip} hideTitle />
      <div class="case-opts">
        {q.opts.map((o, j) => {
          const st = pick ? (o.id === q.card.id ? 'ok' : o.id === pick ? 'no' : '') : '';
          return <button class={`btn ghost case-opt ${st}`} onClick={() => answer(o.id)}><kbd>{j + 1}</kbd>{o.title}</button>;
        })}
      </div>
      {!pick && <button class="btn ghost block" style={{ marginTop: 8 }} onClick={() => answer(null)}>I don't know — show me</button>}
      {pick && (
        <DrillReveal q={q} pick={pick} />
      )}
      {pick && <button class="btn primary block" data-primary onClick={next}>Sonraki</button>}
    </div>
  );
}


const first = (t) => { const m = String(t || '').match(/^.*?[.!?](\s|$)/); return (m ? m[0] : String(t || '')).trim(); };

// Drill answer: the full card for the right concept, why the picked one is a different concept, and one line per option.
export function DrillReveal({ q, pick }) {
  const ok = pick === q.card.id;
  const mine = !ok && q.opts.find((o) => o.id === pick);
  return (
    <div class="scene-reveal">
      <div class={`sr-head ${ok ? 'ok' : 'no'}`}><span>{ok ? 'Correct' : 'Answer'}</span><b>{q.card.title}</b></div>
      <h4 class="rv-h"><span class="n">1</span><span>What you see in the clip</span></h4>
      {q.card.front && <p class="rv-cq">{q.card.front}</p>}
      <p class="hx-a">{q.card.back}</p>
      {q.card.context && <p class="small muted">{q.card.context}</p>}
      {mine && (
        <>
          <h4 class="rv-h"><span class="n">2</span><span>Why your choice is not it</span></h4>
          <p class="rv-mine"><b>{mine.title}:</b> <span data-notr>{first(mine.back)}</span> <span>{`This concept does not describe the behaviour in the clip; the behaviour fits the “${q.card.title}” card.`}</span></p>
        </>
      )}
      <h4 class="rv-h"><span class="n">{mine ? 3 : 2}</span><span>Option by option</span></h4>
      <ul class="rv-all">
        {q.opts.map((o) => (
          <li class={o.id === q.card.id ? 'is-ok' : o.id === pick ? 'is-mine' : ''}>
            <span class="rv-mark">{o.id === q.card.id ? '✓' : '✗'}</span>
            <div><b>{o.title}{o.id === pick && <span class="rv-tag">your choice</span>}</b><span>{first(o.back)}</span></div>
          </li>
        ))}
      </ul>
      {q.card.hook && <div class="rv-remember"><small>Remember</small><b>{q.card.hook}</b></div>}
      <p class="small muted">{q.card.src}</p>
    </div>
  );
}

// Kitap testi: tüm bölümlerden karışık 20 soru (quiz + sahne).
export function BookTest({ book }) {
  const items = useMemo(() => [...QUIZ, ...SCEN].filter((q) => q.book === book), [book]);
  const [run, setRun] = useState(0);
  if (!items.length) return <p class="small muted">No test questions for this book yet.</p>;
  if (!run) return (
    <div>
      <p class="small muted">{`Mixed questions and scenes from every chapter (${items.length} in the pool). Each test has 20 questions; your mistakes are saved to the test history.`}</p>
      <button class="btn primary block" data-primary onClick={() => setRun(Date.now())}>Start the book test</button>
    </div>
  );
  return <Quiz key={run} items={items} scope={book + ':all'} n={20} onExit={() => setRun(0)} />;
}

// AI'ye sor: soruya en yakın kartları seçer, yalnızca onlara dayanarak Claude'a cevaplatır (anahtar cihazda).
export const AI_KEY = 'bell-lexicon-key';
const norm = (t) => (t || '').toLocaleLowerCase('tr').replace(/[^a-zçğıöşü0-9 ]/g, ' ');
export function pickCards(cards, q, k = 28) {
  const ws = norm(q).split(/\s+/).filter((w) => w.length > 2);
  const scored = cards.map((c) => {
    const hay = norm(`${c.title} ${c.title} ${c.front} ${c.back} ${c.src} ${c.hook || ''}`);
    let sc = 0; for (const w of ws) { const st = w.slice(0, Math.max(4, w.length - 2)); if (hay.includes(st)) sc += hay.includes(' ' + w) ? 2 : 1; }
    return [sc, c];
  }).filter(([sc]) => sc > 0).sort((a, b) => b[0] - a[0]);
  return (scored.length ? scored.slice(0, k).map((x) => x[1]) : shuffle(cards).slice(0, 12));
}
export function AskAI({ cards, title }) {
  const key = getKey();
  const [model, setModel] = useState(bestModel());
  const [q, setQ] = useState('');
  const [chat, setChat] = useState([]);
  const [busy, setBusy] = useState(false);
  if (!key) return (
    <div class="sg-state"><Icon name="key" size={20} /><b>Add a Claude API key to ask the books</b>
      <p>The key is stored only on this device and is never included in backups. Cards, tests and clips work without it.</p>
      <div class="row"><button class="btn primary sm" onClick={openAiSettings}><Icon name="gear" size={14} /> Open AI settings</button></div></div>
  );
  const ask = async () => {
    const text = q.trim(); if (!text || busy) return;
    const ctx = pickCards(cards, text + ' ' + chat.slice(-2).map((m) => m.text).join(' '));
    const sys = `Sen "${title}" modülünün öğretmenisin. Kullanıcı bu kitap(lar)dan öğrendiklerini soruyor. Cevabını YALNIZCA aşağıdaki kartlara dayandır; kartlarda olmayan bir şeyi kitapta varmış gibi söyleme, emin değilsen "kartlarda bu yok" de. Türkçe, sıcak ve net yaz; kısa paragraflar. Cevabın sonunda dayandığın kart başlıklarını ve bölümleri (src) "Kaynak:" satırında listele. Kitap manipülatif ya da rıza dışı bir şey öneriyorsa bunu açıkça belirt ve saygılı, rızaya dayalı alternatifi söyle. Gerektiğinde kullanıcıya gerçek hayatta nasıl uygulayacağını ve hangi videoyu/kartı tekrar etmesi gerektiğini öner.\n\nKARTLAR:\n` + ctx.map((c) => `[${c.title}] (${c.src})\nSoru: ${c.front}\nCevap: ${c.back}${c.context ? '\nNot: ' + c.context : ''}`).join('\n\n');
    const msgs = [...chat.slice(-6).map((m) => ({ role: m.role, content: m.text })), { role: 'user', content: text }];
    setChat((c) => [...c, { role: 'user', text }]); setQ(''); setBusy(true);
    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: HEADERS(key),
        body: JSON.stringify({ model, max_tokens: 1800, system: sys, messages: msgs }) });
      const j = await res.json().catch(() => ({}));
      if (res.ok && j.content) {
        setChat((c) => [...c, { role: 'assistant', text: j.content.map((b) => b.text || '').join(''), refs: ctx.slice(0, 6).map((c) => c.title), q: text }]);
        update((st) => { st.aiAsk = [...(st.aiAsk || []), { t: Date.now(), m: title, q: text }].slice(-300); });
      } else setChat((c) => [...c, { role: 'assistant', text: explainError(res.status, j), err: true, q: text }]);
    } catch (e) { setChat((c) => [...c, { role: 'assistant', text: explainError(0), err: true, q: text }]); }
    setBusy(false);
  };
  return (
    <div>
      <p class="small muted">Ask anything about this module: concepts, types, expressions, “what should I do in this situation?”. The AI relies only on this module’s cards and shows its sources.</p>
      <div class="chip-row">{[[bestModel(), 'Best'], [fastModel(), 'Fast']].map(([m, l]) => <button class={`chip ${model === m ? 'on' : ''}`} aria-pressed={model === m} onClick={() => setModel(m)}>{l}</button>)}</div>
      <p class="small muted ai-disclose"><Icon name="shield" size={14} /> Sent to Anthropic with your key: your question, the last 6 messages of this chat and up to 28 matching cards from this module.</p>
      {chat.map((m) => (
        <div class={`${m.role === 'user' ? 'hx-q' : 'hx-a'} ${m.err ? 'hx-err' : ''}`} style={{ whiteSpace: 'pre-wrap' }}>
          {m.role === 'user' ? <b>{m.text}</b> : m.err ? <span><Icon name="alert" size={14} /> {m.text}</span> : <span data-notr>{m.text}</span>}
          {m.role === 'assistant' && !m.err && (
            <div class="hx-tools">
              <button class="btn ghost sm" onClick={async () => toast((await copyText(m.text)) ? 'Copied' : 'Copy failed')}><Icon name="copy" size={14} /> Copy</button>
              <button class="btn ghost sm" onClick={() => { update((st) => { st.journal = [...(st.journal || []), { id: Math.random().toString(36).slice(2, 10), t: new Date().toISOString(), text: `${title} · AI\nQ: ${m.q || ''}\n\n${m.text}` }]; }); toast('Saved to the journal'); }}><Icon name="notebook" size={14} /> Save to journal</button>
            </div>
          )}
        </div>
      ))}
      {busy && <p class="small muted" role="status">Thinking…</p>}
      <textarea class="input" rows={3} value={q} placeholder="e.g. How do I tell a Duchenne smile from a polite one?" aria-label="Your question" onInput={(e) => setQ(e.currentTarget.value)} />
      <div class="btn-row">
        <button class="btn primary" data-primary disabled={busy || !q.trim()} onClick={ask}>Sor</button>
        {chat.length > 0 && <button class="btn ghost" onClick={() => setChat([])}>Yeni sohbet</button>}
      </div>
    </div>
  );
}

// props: book (card book key), title, intro, parts (part order), extraTabs [[key,label,Component]]
export default function BookCourse({ book, title, intro, parts, extraTabs = [], filter }) {
  const s = useStore();
  const cards = useMemo(() => CARDS.filter((c) => c.book === book && (!filter || filter(c))), [book]);
  const chapters = useMemo(() => buildChapters(cards, parts), [cards]);
  const qsOf = useMemo(() => {
    const all = [...QUIZ, ...SCEN].filter((q) => q.book === book);
    return (ch) => all.filter((q) => { const p = parseSrc(q.src); return p.part === ch.part && (ch.ch ? p.ch === ch.ch : !p.ch && p.chTitle === ch.title); });
  }, [book]);
  const [tab, setTab] = useState('ch');
  const [open, setOpen] = useState(null);
  const [jump, setJump] = useState(null);
  const [bq, setBq] = useState('');
  const openAt = (ch, i) => { setJump(i); setOpen(ch); };
  const chOf = (c) => chapters.find((x) => x.cards.includes(c));
  const pos = (s.bookPos || {})[book];
  const posCh = pos && chapters.find((x) => x.key === pos.ch);
  const marks = cards.filter((c) => isMarked(s, c.id) || (s.cardNotes || {})[c.id]);
  const bqq = bq.trim().toLocaleLowerCase('tr');
  const hits = bqq.length > 1 ? cards.filter((c) => (c.title + ' ' + c.front + ' ' + c.back + ' ' + ((s.cardNotes || {})[c.id] || '')).toLocaleLowerCase('tr').includes(bqq)) : null;
  const learned = cards.filter((c) => isLearned(srsOf(s, c.id))).length;
  const vis = cards.filter((c) => CLIPS_OF[c.id]).length;
  const tabs = [['ch', 'Chapters'], ['drill', 'Video drill'], ...extraTabs.map(([k, l]) => [k, l]), ['test', 'Book test'], ['ai', 'Ask AI']];
  let lastPart = null;
  return (
    <div class="screen">
      <Header back title={title} kicker={`${cards.length} cards · ${learned} learned · ${vis} concepts with clips`} />
      {!open && <div class="chip-row">{tabs.map(([k, l]) => <button class={`chip ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)}>{l}</button>)}</div>}
      {tab === 'ch' && (open ? <Chapter key={open.key + ':' + jump} ch={open} qs={qsOf(open)} book={book} jump={jump} onBack={() => { setOpen(null); setJump(null); }} /> : (
        <div>
          {intro && <p class="small muted">{intro}</p>}
          <div class="bk-home">
            <label class="ok-search bk-search"><Icon name="search" size={16} /><input type="search" aria-label="Search this book" placeholder="Search this book (cards and your notes)" value={bq} onInput={(e) => setBq(e.currentTarget.value)} /></label>
            {posCh && !hits && <button class="continue" onClick={() => openAt(posCh, Math.min(pos.i, posCh.cards.length - 1))}><span class="c-l"><span class="c-k">Continue reading</span><span class="c-t">{`${posCh.ch ? posCh.ch + ' · ' : ''}${posCh.title} · ${Math.min(pos.i, posCh.cards.length - 1) + 1}/${posCh.cards.length}`}</span></span><span class="c-go"><Icon name="chevron" size={22} /></span></button>}
          </div>
          {hits && (
            <div class="bk-hits">
              <p class="small muted">{`${hits.length} cards match`}</p>
              {hits.slice(0, 80).map((c) => { const ch = chOf(c); return <button class="hx-row" onClick={() => openAt(ch, ch.cards.indexOf(c))}><span class={`hx-dot ${isLearned(srsOf(s, c.id)) ? 'on' : srsOf(s, c.id) ? 'mid' : ''}`} /><span class="hx-row-t">{c.title}<small class="muted"> · {ch.ch ? `${ch.ch}. ` : ''}{ch.title}</small></span></button>; })}
              {hits.length > 80 && <p class="small muted">{`Showing the first 80 of ${hits.length}. Add a word to narrow the search.`}</p>}
            </div>
          )}
          {!hits && marks.length > 0 && (
            <details class="bk-marks" open>
              <summary><b>{`Bookmarks & notes (${marks.length})`}</b></summary>
              {marks.map((c) => { const ch = chOf(c); return <button class="hx-row" onClick={() => openAt(ch, ch.cards.indexOf(c))}><Icon name={isMarked(s, c.id) ? 'bookmark' : 'note'} size={14} /><span class="hx-row-t">{c.title}{(s.cardNotes || {})[c.id] && <small class="muted"> · {(s.cardNotes || {})[c.id].slice(0, 80)}</small>}</span></button>; })}
            </details>
          )}
          {!hits && <h4 class="sr-h">Contents</h4>}
          {!hits && chapters.map((ch) => {
            const l = ch.cards.filter((c) => isLearned(srsOf(s, c.id))).length;
            const v = ch.cards.filter((c) => CLIPS_OF[c.id]).length;
            const head = parts && parts.length > 1 && ch.part !== lastPart ? <h4 class="sr-h hx-part">{ch.part}</h4> : null;
            lastPart = ch.part;
            return (
              <>
                {head}
                <button class="hx-chap" onClick={() => setOpen(ch)}>
                  <span class="hx-chap-n">{ch.ch || '·'}</span>
                  <span class="hx-chap-t"><b>{ch.title}</b><span class="small muted">{ch.cards.length} kart{v ? ` · ${v} videolu` : ''}</span></span>
                  <span class="hx-chap-p"><span style={{ width: `${(l / ch.cards.length) * 100}%` }} /></span>
                </button>
              </>
            );
          })}
        </div>
      ))}
      {tab === 'drill' && <Drill cards={cards} logKey={'drill_' + book} />}
      {extraTabs.map(([k, , C]) => tab === k && <C cards={cards} />)}
      {tab === 'test' && <BookTest book={book} />}
      {tab === 'ai' && <AskAI cards={cards} title={title} />}
    </div>
  );
}
