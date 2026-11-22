// Generic book course: every card of a book in book order, grouped by part and chapter, taught through
// our real-person clips (figüranlar). Used by the Pandora's Box and Ekman modules.
// src format: "<Part>, Bölüm N — Chapter / Section" (or "Chapter: Section"); "<Part>, Giriş" etc. → chapter 0.
import { useEffect, useMemo, useState } from 'preact/hooks';
import { useStore, update } from '../store.js';
import { Header, buzz } from '../components/ui.jsx';
import { sfx } from '../components/fx.js';
import { CARDS, QUIZ, SCEN, srsOf, isLearned, rate, saveTest, shuffle } from '../okuma.js';
import { CLIPS } from '../videos.js';
import { Player, FIG10 } from './Videos.jsx';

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

function Learn({ ch, startAt, onExit }) {
  const s = useStore();
  const [i, setI] = useState(startAt || 0);
  const [shown, setShown] = useState(false);
  const c = ch.cards[i];
  useEffect(() => setShown(false), [c.id]);
  const r = srsOf(s, c.id);
  const go = (d) => setI((x) => Math.max(0, Math.min(ch.cards.length - 1, x + d)));
  const mark = (v) => { rate(c.id, v); buzz(8); if (i < ch.cards.length - 1) go(1); else onExit(); };
  const vid = !!CLIPS_OF[c.id];
  return (
    <div class="hx-learn">
      <div class="pt-top"><button class="btn ghost" onClick={onExit}>← Bölüm</button><span class="small muted">{i + 1} / {ch.cards.length}</span></div>
      <div class="hx-bar"><span style={{ width: `${((i + 1) / ch.cards.length) * 100}%` }} /></div>
      {c._sec && <div class="small muted">{c._sec}</div>}
      <h3 class="hx-title">{c.title}{isLearned(r) && <span class="chip on" style={{ marginLeft: 8 }}>öğrenildi</span>}</h3>
      {vid && <CardClips card={c} />}
      <p class="hx-q">{c.front}</p>
      {!shown && <button class="btn primary block" data-primary onClick={() => setShown(true)}>{vid ? 'Videoyu izledim — cevabı göster' : 'Cevabı göster'}</button>}
      {shown && <>
        <p class="hx-a">{c.back}</p>
        {c.hook && <p class="hx-hook"><b>Akılda tut:</b> {c.hook}</p>}
        {c.context && <p class="small muted hx-ctx">{c.context}</p>}
        <div class="btn-row three">
          <button class="btn ghost" onClick={() => mark(0)}>Tekrar göster</button>
          <button class="btn ghost" onClick={() => mark(1)}>Zor</button>
          <button class="btn primary" data-primary onClick={() => mark(2)}>Öğrendim</button>
        </div>
      </>}
      <div class="vid-nav">
        <button class="btn ghost" disabled={i === 0} onClick={() => go(-1)}>← Önceki</button>
        <button class="btn ghost" disabled={i === ch.cards.length - 1} onClick={() => go(1)}>Sonraki →</button>
      </div>
    </div>
  );
}

function Quiz({ items, scope, onExit, n = 12 }) {
  const [list] = useState(() => shuffle(items).slice(0, n));
  const [i, setI] = useState(0);
  const [pick, setPick] = useState(null);
  const [right, setRight] = useState(0);
  const [wrong, setWrong] = useState([]);
  if (!list.length) return <div><p class="small muted">Bu bölüm için test sorusu yok.</p><button class="btn ghost" onClick={onExit}>← Geri</button></div>;
  if (i >= list.length) {
    return (
      <div class="scene-reveal">
        <div class="sr-head ok"><span>Sonuç</span><b>{right} / {list.length}</b></div>
        <button class="btn primary block" data-primary onClick={onExit}>Bitir</button>
      </div>
    );
  }
  const q = list[i];
  const answer = (j) => {
    if (pick != null) return;
    setPick(j); const ok = j === q.a; buzz(ok ? 10 : 40); sfx(ok ? 'win' : 'tap');
    if (ok) setRight((x) => x + 1); else setWrong((w) => [...w, q.id]);
    if (i === list.length - 1) saveTest(scope, 'quiz', right + (ok ? 1 : 0), list.length, ok ? wrong : [...wrong, q.id]);
  };
  return (
    <div class="hx-quiz">
      <div class="pt-top"><button class="btn ghost" onClick={onExit}>← Bölüm</button><span class="small muted">{i + 1} / {list.length} · {right} doğru</span></div>
      {q.scene && <p class="hx-scene">{q.scene}</p>}
      <p class="hx-q"><b>{q.q}</b></p>
      <div class="case-opts">
        {q.opts.map((o, j) => {
          const st = pick == null ? '' : j === q.a ? 'ok' : j === pick ? 'no' : '';
          return <button class={`btn ghost case-opt ${st}`} onClick={() => answer(j)}><kbd>{j + 1}</kbd>{o}</button>;
        })}
      </div>
      {pick != null && <>
        <p class="hx-a">{q.why}</p>
        <button class="btn primary block" data-primary onClick={() => { setI(i + 1); setPick(null); }}>Sonraki</button>
      </>}
    </div>
  );
}

function Chapter({ ch, qs, book, onBack }) {
  const s = useStore();
  const [mode, setMode] = useState(null);
  const [start, setStart] = useState(0);
  const learned = ch.cards.filter((c) => isLearned(srsOf(s, c.id))).length;
  const vids = ch.cards.filter((c) => CLIPS_OF[c.id]).length;
  if (mode === 'learn') return <Learn ch={ch} startAt={start} onExit={() => setMode(null)} />;
  if (mode === 'quiz') return <Quiz items={qs} scope={book + ':' + ch.key} onExit={() => setMode(null)} />;
  const firstNew = Math.max(0, ch.cards.findIndex((c) => !isLearned(srsOf(s, c.id))));
  const row = (c) => (
    <button class="hx-row" onClick={() => { setStart(ch.cards.indexOf(c)); setMode('learn'); }}>
      <span class={`hx-dot ${isLearned(srsOf(s, c.id)) ? 'on' : srsOf(s, c.id) ? 'mid' : ''}`} />
      <span class="hx-row-t">{c.title}</span>
      {CLIPS_OF[c.id] && <span class="chip">▶ {CLIPS_OF[c.id].length}</span>}
    </button>
  );
  return (
    <div>
      <div class="pt-top"><button class="btn ghost" onClick={onBack}>← Bölümler</button><span class="small muted">{learned}/{ch.cards.length} öğrenildi · {vids} videolu kart</span></div>
      {ch.part && <div class="small muted">{ch.part}</div>}
      <h3 class="hx-title">{ch.ch ? `Bölüm ${ch.ch} — ` : ''}{ch.title}</h3>
      <div class="btn-row">
        <button class="btn primary" data-primary onClick={() => { setStart(firstNew); setMode('learn'); }}>{learned ? 'Kaldığın yerden öğren' : 'Öğrenmeye başla'}</button>
        <button class="btn ghost" disabled={!qs.length} onClick={() => setMode('quiz')}>Bölüm testi ({qs.length})</button>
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
  if (VIS.length < 2) return <p class="small muted">Bu modülün videoları henüz üretiliyor; videolar geldikçe drill burada açılacak.</p>;
  if (!q) return null;
  const answer = (id) => {
    if (pick) return;
    const ok = id === q.card.id; setPick(id || 'none'); buzz(ok ? 10 : 40); sfx(ok ? 'win' : 'tap');
    setScore((x) => ({ n: x.n + 1, r: x.r + (ok ? 1 : 0) }));
    update((st) => { st[logKey] = [...(st[logKey] || []), { t: Date.now(), k: q.clip.k, c: q.card.id, ok }].slice(-500); });
  };
  return (
    <div>
      <p class="small muted">Videodaki kişi kitaptaki hangi kavramı gösteriyor? ({score.r}/{score.n})</p>
      <Player clip={q.clip} hideTitle />
      <div class="case-opts">
        {q.opts.map((o, j) => {
          const st = pick ? (o.id === q.card.id ? 'ok' : o.id === pick ? 'no' : '') : '';
          return <button class={`btn ghost case-opt ${st}`} onClick={() => answer(o.id)}><kbd>{j + 1}</kbd>{o.title}</button>;
        })}
      </div>
      {!pick && <button class="btn ghost block" style={{ marginTop: 8 }} onClick={() => answer(null)}>Bilmiyorum — göster</button>}
      {pick && (
        <div class="scene-reveal">
          <div class={`sr-head ${pick === q.card.id ? 'ok' : 'no'}`}><span>{pick === q.card.id ? 'Doğru' : 'Cevap'}</span><b>{q.card.title}</b></div>
          <p class="hx-a">{q.card.back}</p>
          {q.card.hook && <p class="hx-hook"><b>Akılda tut:</b> {q.card.hook}</p>}
          {q.card.context && <p class="small muted">{q.card.context}</p>}
          <p class="small muted">{q.card.src}</p>
          <button class="btn primary block" data-primary onClick={next}>Sonraki</button>
        </div>
      )}
    </div>
  );
}


// Kitap testi: tüm bölümlerden karışık 20 soru (quiz + sahne).
export function BookTest({ book }) {
  const items = useMemo(() => [...QUIZ, ...SCEN].filter((q) => q.book === book), [book]);
  const [run, setRun] = useState(0);
  if (!items.length) return <p class="small muted">Bu kitap için henüz test sorusu yok.</p>;
  if (!run) return (
    <div>
      <p class="small muted">Kitabın bütün bölümlerinden karışık sorular ve sahneler ({items.length} soru havuzu). Her test 20 soru; yanlışların test geçmişine kaydedilir.</p>
      <button class="btn primary block" data-primary onClick={() => setRun(Date.now())}>Kitap testini başlat</button>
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
  const key = (() => { try { return localStorage.getItem(AI_KEY) || ''; } catch (e) { return ''; } })();
  const [model, setModel] = useState('claude-sonnet-5-5');
  const [q, setQ] = useState('');
  const [chat, setChat] = useState([]);
  const [busy, setBusy] = useState(false);
  if (!key) return <p class="small muted">AI için Claude API anahtarı gerekiyor. Anahtarı “Aa” dil aracına bir kez girdiysen burada da kullanılır (yalnızca bu cihazda saklanır).</p>;
  const ask = async () => {
    const text = q.trim(); if (!text || busy) return;
    const ctx = pickCards(cards, text + ' ' + chat.slice(-2).map((m) => m.text).join(' '));
    const sys = `Sen "${title}" modülünün öğretmenisin. Kullanıcı bu kitap(lar)dan öğrendiklerini soruyor. Cevabını YALNIZCA aşağıdaki kartlara dayandır; kartlarda olmayan bir şeyi kitapta varmış gibi söyleme, emin değilsen "kartlarda bu yok" de. Türkçe, sıcak ve net yaz; kısa paragraflar. Cevabın sonunda dayandığın kart başlıklarını ve bölümleri (src) "Kaynak:" satırında listele. Kitap manipülatif ya da rıza dışı bir şey öneriyorsa bunu açıkça belirt ve saygılı, rızaya dayalı alternatifi söyle. Gerektiğinde kullanıcıya gerçek hayatta nasıl uygulayacağını ve hangi videoyu/kartı tekrar etmesi gerektiğini öner.\n\nKARTLAR:\n` + ctx.map((c) => `[${c.title}] (${c.src})\nSoru: ${c.front}\nCevap: ${c.back}${c.context ? '\nNot: ' + c.context : ''}`).join('\n\n');
    const msgs = [...chat.slice(-6).map((m) => ({ role: m.role, content: m.text })), { role: 'user', content: text }];
    setChat((c) => [...c, { role: 'user', text }]); setQ(''); setBusy(true);
    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST',
        headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json', 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify({ model, max_tokens: 1800, system: sys, messages: msgs }) });
      const j = await res.json();
      const out = j.content ? j.content.map((b) => b.text || '').join('') : (j.error && j.error.message) || 'Cevap alınamadı.';
      setChat((c) => [...c, { role: 'assistant', text: out, refs: ctx.slice(0, 6).map((c) => c.title) }]);
      update((st) => { st.aiAsk = [...(st.aiAsk || []), { t: Date.now(), m: title, q: text }].slice(-300); });
    } catch (e) { setChat((c) => [...c, { role: 'assistant', text: 'Bağlantı hatası: ' + e.message }]); }
    setBusy(false);
  };
  return (
    <div>
      <p class="small muted">Bu modüldeki her şey hakkında soru sor: kavramlar, tipler, ifadeler, “şu durumda ne yapmalıyım?”. AI yalnızca bu modülün kartlarına dayanır ve kaynağını gösterir.</p>
      <div class="chip-row">{[['claude-sonnet-5-5', 'En iyi'], ['claude-haiku-5-5', 'Hızlı']].map(([m, l]) => <button class={`chip ${model === m ? 'on' : ''}`} onClick={() => setModel(m)}>{l}</button>)}</div>
      {chat.map((m) => <div class={m.role === 'user' ? 'hx-q' : 'hx-a'} style={{ whiteSpace: 'pre-wrap' }}>{m.role === 'user' ? <b>{m.text}</b> : m.text}</div>)}
      {busy && <p class="small muted">Düşünüyor…</p>}
      <textarea class="input" rows={3} value={q} placeholder="Örn: Playette ile ilk randevuda nereye gitmeliyim? / Duchenne gülümsemesini nasıl ayırırım?" onInput={(e) => setQ(e.currentTarget.value)} />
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
  const learned = cards.filter((c) => isLearned(srsOf(s, c.id))).length;
  const vis = cards.filter((c) => CLIPS_OF[c.id]).length;
  const tabs = [['ch', 'Bölümler'], ['drill', 'Video drill'], ...extraTabs.map(([k, l]) => [k, l]), ['test', 'Kitap testi'], ['ai', 'AI’ye sor']];
  let lastPart = null;
  return (
    <div class="screen">
      <Header back title={title} kicker={`${cards.length} kart · ${learned} öğrenildi · ${vis} kavram videolu`} />
      {!open && <div class="chip-row">{tabs.map(([k, l]) => <button class={`chip ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)}>{l}</button>)}</div>}
      {tab === 'ch' && (open ? <Chapter ch={open} qs={qsOf(open)} book={book} onBack={() => setOpen(null)} /> : (
        <div>
          {intro && <p class="small muted">{intro}</p>}
          {chapters.map((ch) => {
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
