// Chase Hughes · Six-Minute X-Ray — a full course module that follows the book chapter by chapter.
// Every card from the book (in book order), the real-person clips of each behaviour, the book's own
// quiz questions per chapter, a video drill for the visible behaviours, the Behaviour Compass worksheet
// and the 25-week training plan.
import { useEffect, useMemo, useState } from 'preact/hooks';
import { useStore, update } from '../store.js';
import { Header, buzz } from '../components/ui.jsx';
import { sfx } from '../components/fx.js';
import { CARDS, QUIZ, SCEN, srsOf, isLearned, rate, saveTest, shuffle } from '../okuma.js';
import { CLIPS } from '../videos.js';
import { Player, FIG10 } from './Videos.jsx';
import { BookTest, AskAI } from './BookCourse.jsx';

const SIX = CARDS.filter((c) => c.book === '6mx');
// "Hughes, Bölüm 4 — Gözler: Göz Kırpma Hızı" / "Hughes, Bölüm 8 — Bilgi Çekme / Giriş" / "Hughes, Giriş"
function parseSrc(src) {
  const s = src.replace(/^Hughes,\s*/, '');
  const m = s.match(/^Bölüm (\d+) — (.+?) \/ (.+)$/) || s.match(/^Bölüm (\d+) — (.+?):\s*(.+)$/);
  if (m) return { ch: +m[1], chTitle: m[2].trim(), sec: m[3].trim() };
  const m2 = s.match(/^Bölüm (\d+) — (.+)$/);
  if (m2) return { ch: +m2[1], chTitle: m2[2].trim(), sec: '' };
  return { ch: 0, chTitle: 'Giriş', sec: '' };
}
const CH = (() => {
  const map = new Map();
  for (const c of SIX) {
    const p = parseSrc(c.src || '');
    if (!map.has(p.ch)) map.set(p.ch, { ch: p.ch, title: p.chTitle, cards: [], secs: [] });
    const ch = map.get(p.ch);
    ch.cards.push(c);
    if (p.sec && !ch.secs.includes(p.sec)) ch.secs.push(p.sec);
    c._sec = p.sec;
  }
  return [...map.values()].sort((a, b) => a.ch - b.ch);
})();
const CLIPS_OF = (() => {
  const m = {};
  for (const k of CLIPS) for (const id of k.c) (m[id] = m[id] || []).push(k);
  return m;
})();
const QZ = QUIZ.filter((q) => q.book === '6mx');
const SC = SCEN.filter((q) => q.book === '6mx');
const chOfQ = (q) => parseSrc(q.src || '').ch;
const VIS = SIX.filter((c) => CLIPS_OF[c.id]); // visible behaviours with real-person clips

function CardClips({ card }) {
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
  const c = ch.cards[i];
  const r = srsOf(s, c.id);
  const go = (d) => setI((x) => Math.max(0, Math.min(ch.cards.length - 1, x + d)));
  const mark = (v) => { rate(c.id, v); buzz(8); if (i < ch.cards.length - 1) go(1); else onExit(); };
  return (
    <div class="hx-learn">
      <div class="pt-top"><button class="btn ghost" onClick={onExit}>← Bölüm</button><span class="small muted">{i + 1} / {ch.cards.length}</span></div>
      <div class="hx-bar"><span style={{ width: `${((i + 1) / ch.cards.length) * 100}%` }} /></div>
      {c._sec && <div class="small muted">{c._sec}</div>}
      <h3 class="hx-title">{c.title}{isLearned(r) && <span class="chip on" style={{ marginLeft: 8 }}>öğrenildi</span>}</h3>
      <p class="hx-q">{c.front}</p>
      <p class="hx-a">{c.back}</p>
      {c.context && <p class="small muted hx-ctx">{c.context}</p>}
      <CardClips card={c} />
      <div class="btn-row three">
        <button class="btn ghost" onClick={() => mark(0)}>Tekrar göster</button>
        <button class="btn ghost" onClick={() => mark(1)}>Zor</button>
        <button class="btn primary" data-primary onClick={() => mark(2)}>Öğrendim</button>
      </div>
      <div class="vid-nav">
        <button class="btn ghost" disabled={i === 0} onClick={() => go(-1)}>← Önceki</button>
        <button class="btn ghost" disabled={i === ch.cards.length - 1} onClick={() => go(1)}>Sonraki →</button>
      </div>
    </div>
  );
}

function Quiz({ items, title, onExit }) {
  const [list] = useState(() => shuffle(items).slice(0, 12));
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
    if (i === list.length - 1) saveTest('6mx:' + title, 'quiz', right + (ok ? 1 : 0), list.length, ok ? wrong : [...wrong, q.id]);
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

function Chapter({ ch, onBack }) {
  const s = useStore();
  const [mode, setMode] = useState(null);
  const [start, setStart] = useState(0);
  const qs = [...QZ.filter((q) => chOfQ(q) === ch.ch), ...SC.filter((q) => chOfQ(q) === ch.ch)];
  const learned = ch.cards.filter((c) => isLearned(srsOf(s, c.id))).length;
  const vids = ch.cards.filter((c) => CLIPS_OF[c.id]).length;
  if (mode === 'learn') return <Learn ch={ch} startAt={start} onExit={() => setMode(null)} />;
  if (mode === 'quiz') return <Quiz items={qs} title={'b' + ch.ch} onExit={() => setMode(null)} />;
  const firstNew = Math.max(0, ch.cards.findIndex((c) => !isLearned(srsOf(s, c.id))));
  return (
    <div>
      <div class="pt-top"><button class="btn ghost" onClick={onBack}>← Bölümler</button><span class="small muted">{learned}/{ch.cards.length} öğrenildi · {vids} videolu kart</span></div>
      <h3 class="hx-title">{ch.ch ? `Bölüm ${ch.ch} — ` : ''}{ch.title}</h3>
      <div class="btn-row">
        <button class="btn primary" data-primary onClick={() => { setStart(firstNew); setMode('learn'); }}>{learned ? 'Kaldığın yerden öğren' : 'Öğrenmeye başla'}</button>
        <button class="btn ghost" disabled={!qs.length} onClick={() => setMode('quiz')}>Bölüm testi ({qs.length})</button>
      </div>
      {ch.secs.map((sec) => {
        const cs = ch.cards.filter((c) => c._sec === sec);
        return (
          <div class="hx-sec">
            <h4 class="sr-h">{sec}</h4>
            {cs.map((c) => (
              <button class="hx-row" onClick={() => { setStart(ch.cards.indexOf(c)); setMode('learn'); }}>
                <span class={`hx-dot ${isLearned(srsOf(s, c.id)) ? 'on' : srsOf(s, c.id) ? 'mid' : ''}`} />
                <span class="hx-row-t">{c.title}</span>
                {CLIPS_OF[c.id] && <span class="chip">▶ {CLIPS_OF[c.id].length}</span>}
              </button>
            ))}
          </div>
        );
      })}
      {!ch.secs.length && ch.cards.map((c) => (
        <button class="hx-row" onClick={() => { setStart(ch.cards.indexOf(c)); setMode('learn'); }}>
          <span class={`hx-dot ${isLearned(srsOf(s, c.id)) ? 'on' : ''}`} /><span class="hx-row-t">{c.title}</span>
        </button>
      ))}
    </div>
  );
}

function Drill() {
  const [q, setQ] = useState(null);
  const [pick, setPick] = useState(null);
  const [score, setScore] = useState({ n: 0, r: 0 });
  const next = () => {
    const card = VIS[Math.floor(Math.random() * VIS.length)];
    const clip = shuffle(CLIPS_OF[card.id])[0];
    const others = shuffle(VIS.filter((c) => c.id !== card.id && c.title !== card.title && !clip.c.includes(c.id))).slice(0, 3);
    setQ({ card, clip, opts: shuffle([card, ...others]) }); setPick(null);
  };
  useEffect(next, []);
  if (!q) return null;
  const answer = (id) => {
    if (pick) return;
    const ok = id === q.card.id; setPick(id || 'none'); buzz(ok ? 10 : 40); sfx(ok ? 'win' : 'tap');
    setScore((x) => ({ n: x.n + 1, r: x.r + (ok ? 1 : 0) }));
    update((st) => { st.hxDrill = [...(st.hxDrill || []), { t: Date.now(), k: q.clip.k, c: q.card.id, ok }].slice(-500); });
  };
  return (
    <div>
      <p class="small muted">Kitaptaki görsel davranışlardan biri. Hangisi? ({score.r}/{score.n})</p>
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
          {q.card.context && <p class="small muted">{q.card.context}</p>}
          <p class="small muted">{q.card.src}</p>
          <button class="btn primary block" data-primary onClick={next}>Sonraki</button>
        </div>
      )}
    </div>
  );
}

// Behaviour Compass (Bölüm 16): one sheet per person
const COMPASS = [
  ['needs', 'İhtiyaçlar (en baskın iki)', ['Önem', 'Onay / Tanınma', 'Kabul', 'Zekâ', 'Acınma', 'Güç / Kuvvet'], 2],
  ['dec', 'Karar stili', ['Sapma', 'Yenilik', 'Sosyal', 'Uyum', 'Yatırım', 'Gereklilik'], 2],
  ['ght', 'GHT (olumlu taraf)', ['Sol', 'Sağ'], 1],
  ['pro', 'Zamirler', ['Kendi', 'Takım', 'Diğerleri'], 1],
  ['loc', 'Kontrol odağı', ['İç', 'Dış'], 1],
  ['sens', 'Duyusal tercih', ['Görsel', 'İşitsel', 'Kinestetik'], 1],
  ['hand', 'El tercihi', ['Sağ', 'Sol'], 1],
];
function Compass() {
  const s = useStore();
  const list = s.hxCompass || [];
  const [cur, setCur] = useState(null);
  const save = (c) => update((st) => { const l = st.hxCompass || []; const i = l.findIndex((x) => x.id === c.id); st.hxCompass = i >= 0 ? l.map((x) => (x.id === c.id ? c : x)) : [...l, c]; });
  if (cur) {
    const set = (k, v, max) => {
      const a = cur[k] || [];
      const n = a.includes(v) ? a.filter((x) => x !== v) : max === 1 ? [v] : [...a, v].slice(-max);
      const c = { ...cur, [k]: n }; setCur(c); save(c);
    };
    const txt = (k) => (e) => { const c = { ...cur, [k]: e.currentTarget.value }; setCur(c); save(c); };
    return (
      <div>
        <div class="pt-top"><button class="btn ghost" onClick={() => setCur(null)}>← Pusulalar</button></div>
        <input class="hx-input" value={cur.name} placeholder="Kişinin adı" onInput={txt('name')} />
        {COMPASS.map(([k, label, opts, max]) => (
          <div class="hx-sec">
            <h4 class="sr-h">{label}</h4>
            <div class="chip-row">{opts.map((o) => <button class={`chip ${(cur[k] || []).includes(o) ? 'on' : ''}`} onClick={() => set(k, o, max)}>{o}</button>)}</div>
          </div>
        ))}
        <h4 class="sr-h">Olumlu tepki konuları (parmak açılması, kırpma azalması…)</h4>
        <textarea rows={2} value={cur.pos || ''} onInput={txt('pos')} />
        <h4 class="sr-h">Olumsuz tepki konuları (dudak sıkıştırma, bükülme, tek omuz…)</h4>
        <textarea rows={2} value={cur.neg || ''} onInput={txt('neg')} />
        <h4 class="sr-h">Notlar</h4>
        <textarea rows={3} value={cur.note || ''} onInput={txt('note')} />
      </div>
    );
  }
  const ex = SIX.filter((c) => /pusulası$/i.test(c.title));
  return (
    <div>
      <p class="small muted">Kitabın 16. bölümündeki Davranış Pusulası. Konuştuğun her kişi için bir pusula doldur; kitaba göre birkaç alan bile çok şey kazandırır.</p>
      <button class="btn primary block" data-primary onClick={() => setCur({ id: Date.now(), name: '', t: new Date().toISOString() })}>+ Yeni pusula</button>
      {list.slice().reverse().map((c) => (
        <button class="hx-row" onClick={() => setCur(c)}>
          <span class="hx-row-t"><b>{c.name || 'İsimsiz'}</b> <span class="small muted">{[...(c.needs || []), ...(c.dec || [])].join(' · ')}</span></span>
        </button>
      ))}
      <h4 class="sr-h">Kitaptaki örnek pusulalar</h4>
      {ex.map((c) => <div class="hx-ex"><b>{c.title}</b><p class="small">{c.back}</p></div>)}
    </div>
  );
}

function Plan() {
  const s = useStore();
  const done = s.hxPlan || {};
  const weeks = SIX.filter((c) => /Hafta \d+/.test(c.src || '') || /^Hafta \d+/.test(c.title))
    .map((c) => ({ c, w: +((c.src.match(/Hafta (\d+)/) || c.title.match(/Hafta (\d+)/) || [])[1]) }))
    .filter((x) => x.w).sort((a, b) => a.w - b.w);
  const byW = {};
  for (const x of weeks) (byW[x.w] = byW[x.w] || []).push(x.c);
  const intro = SIX.filter((c) => /Bölüm 18/.test(c.src) && !/Hafta/.test(c.src));
  const toggle = (w) => update((st) => { st.hxPlan = { ...(st.hxPlan || {}), [w]: st.hxPlan && st.hxPlan[w] ? null : Date.now() }; });
  const n = Object.values(done).filter(Boolean).length;
  return (
    <div>
      <p class="small muted">Kitabın 18. bölümündeki 25 haftalık eğitim planı. Her hafta tek bir beceriye odaklan; bitirince işaretle. {n}/25 hafta tamam.</p>
      <details class="hx-ex"><summary><b>Planın mantığı (dört aşama)</b></summary>{intro.map((c) => <p class="small"><b>{c.title}:</b> {c.back}</p>)}</details>
      {Object.keys(byW).map((w) => (
        <div class={`hx-week ${done[w] ? 'done' : ''}`}>
          <button class="hx-check" onClick={() => toggle(w)}>{done[w] ? '✓' : ''}</button>
          <div>
            <b>Hafta {w}</b>
            {byW[w].map((c) => <p class="small">{c.back}</p>)}
            {byW[w].some((c) => CLIPS_OF[c.id]) && <CardClips card={byW[w].find((c) => CLIPS_OF[c.id])} />}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Hughes() {
  const s = useStore();
  const [tab, setTab] = useState('ch');
  const [open, setOpen] = useState(null);
  const learned = SIX.filter((c) => isLearned(srsOf(s, c.id))).length;
  const tabs = [['ch', 'Bölümler'], ['drill', 'Video drill'], ['compass', 'Pusula'], ['plan', '25 hafta'], ['test', 'Kitap testi'], ['ai', 'AI’ye sor']];
  return (
    <div class="screen">
      <Header back title="Chase Hughes · 6MX" kicker={`${SIX.length} kart · ${learned} öğrenildi · ${VIS.length} davranış videolu`} />
      {!open && <div class="chip-row">{tabs.map(([k, l]) => <button class={`chip ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)}>{l}</button>)}</div>}
      {tab === 'ch' && (open ? <Chapter ch={open} onBack={() => setOpen(null)} /> : (
        <div>
          <p class="small muted">Six-Minute X-Ray'in her bölümü kitaptaki sırasıyla: kartlar, davranışların gerçek insan videoları ve bölüm testleri.</p>
          {CH.map((ch) => {
            const l = ch.cards.filter((c) => isLearned(srsOf(s, c.id))).length;
            const v = ch.cards.filter((c) => CLIPS_OF[c.id]).length;
            return (
              <button class="hx-chap" onClick={() => setOpen(ch)}>
                <span class="hx-chap-n">{ch.ch || '·'}</span>
                <span class="hx-chap-t"><b>{ch.title}</b><span class="small muted">{ch.cards.length} kart{v ? ` · ${v} videolu` : ''}</span></span>
                <span class="hx-chap-p"><span style={{ width: `${(l / ch.cards.length) * 100}%` }} /></span>
              </button>
            );
          })}
        </div>
      ))}
      {tab === 'drill' && <Drill />}
      {tab === 'compass' && <Compass />}
      {tab === 'plan' && <Plan />}
      {tab === 'test' && <BookTest book="6mx" />}
      {tab === 'ai' && <AskAI cards={SIX} title="Chase Hughes · Six-Minute X-Ray" />}
    </div>
  );
}
