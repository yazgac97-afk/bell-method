import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Card, buzz, toast } from '../components/ui.jsx';

const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
export const OBJ = ['🔑','⌚','📎','✏️','🕯️','🧭','📷','🎲','🧲','🔦','📌','✂️','🧵','🪙','💍','🔔','📕','🧪','🪶','🍎','🍋','🍐','🥕','🌰','🍄','🌵','🌹','🍀','🐚','🪨','🧸','🎩','👓','🧤','🧣','👞','🎈','🪁','🎻','🥁','🎺','☕','🍷','🫖','🥄','🔨','🪛','🔧','⚙️','🧰','🪜','💡','🔋','📱','💾','🖋️','📐','📏','🧮','🗝️','⏳','🧯','🪣','🧹','🧺','🪞','🖼️','🪑','🛎️','📯'];

function Hud({ left, right }) {
  return <div class="gym-hud"><span>{left}</span><span class="muted small">{right}</span></div>;
}

// ---------------------------------------------------------------- Missing item
export function Missing({ level, rounds = 5, onDone }) {
  const k = [6, 9, 12][level - 1];
  const study = [10, 12, 15][level - 1];
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [stage, setStage] = useState('study');
  const [left, setLeft] = useState(study);
  const [set, setSet] = useState(() => mk());
  const [fb, setFb] = useState('');
  function mk() {
    const items = shuffle(OBJ).slice(0, k);
    const gone = rnd(0, k - 1);
    const after = shuffle(items.filter((_, i) => i !== gone));
    const decoys = shuffle(OBJ.filter((o) => !items.includes(o))).slice(0, 3);
    return { items, gone: items[gone], after, options: shuffle([items[gone], ...decoys]) };
  }
  useEffect(() => {
    if (stage !== 'study') return;
    const t = setInterval(() => setLeft((l) => { if (l <= 1) { clearInterval(t); setStage('ask'); return 0; } return l - 1; }), 1000);
    return () => clearInterval(t);
  }, [stage, round]);
  const answer = (o) => {
    const ok = o === set.gone;
    buzz(ok ? 10 : 40);
    const ns = score + (ok ? 1 : 0);
    setScore(ns);
    setFb(ok ? 'Correct.' : `It was ${set.gone}.`);
    if (round + 1 >= rounds) onDone((ns / rounds) * 100, {}, `${ns}/${rounds} missing items spotted.`);
    else { setRound(round + 1); setSet(mk()); setLeft(study); setStage('study'); }
  };
  return (
    <Card>
      <Hud left={<>Round <b class="pct">{round + 1}</b>/{rounds}</>} right={stage === 'study' ? `${left}s · memorise` : fb || 'One item vanished'} />
      {stage === 'study' && (
        <>
          <div class="kim-tray">{set.items.map((o) => <span class="kim-item">{o}</span>)}</div>
          <button class="btn ghost block" onClick={() => setStage('ask')}>Ready</button>
        </>
      )}
      {stage === 'ask' && (
        <>
          <div class="kim-tray dim">{set.after.map((o) => <span class="kim-item">{o}</span>)}</div>
          <p class="small muted">Which one is missing?</p>
          <div class="opt-row">{set.options.map((o) => <button class="kim-item opt" onClick={() => answer(o)}>{o}</button>)}</div>
        </>
      )}
    </Card>
  );
}

// ---------------------------------------------------------------- Position memory (Corsi-style span)
export function Corsi({ level, onDone }) {
  const n = [4, 5, 6][level - 1];
  const [span, setSpan] = useState(3);
  const [seq, setSeq] = useState([]);
  const [lit, setLit] = useState(-1);
  const [input, setInput] = useState([]);
  const [stage, setStage] = useState('show');
  const [lives, setLives] = useState(2);
  const [best, setBest] = useState(0);
  const play = (len) => {
    const s = [];
    while (s.length < len) { const c = rnd(0, n * n - 1); if (s[s.length - 1] !== c) s.push(c); }
    setSeq(s); setInput([]); setStage('show');
    s.forEach((c, i) => {
      setTimeout(() => setLit(c), 700 + i * 650);
      setTimeout(() => setLit(-1), 700 + i * 650 + 450);
    });
    setTimeout(() => setStage('input'), 700 + s.length * 650);
  };
  useEffect(() => { play(3); }, []);
  const tap = (c) => {
    if (stage !== 'input') return;
    buzz(6);
    const ni = [...input, c];
    setInput(ni);
    if (seq[ni.length - 1] !== c) {
      buzz(50);
      const nl = lives - 1;
      setLives(nl);
      if (nl <= 0) { onDone(best, {}, best ? `Longest sequence remembered: ${best} squares.` : 'The 3-square sequence did not stick this time — watch the order, not the squares.'); return; }
      toast('Wrong — same length again');
      setTimeout(() => play(span), 500);
      return;
    }
    if (ni.length === seq.length) {
      setBest(Math.max(best, span));
      setLives(2);
      const ns = span + 1;
      setSpan(ns);
      setTimeout(() => play(ns), 500);
    }
  };
  return (
    <Card>
      <Hud left={<>Span <b class="pct">{span}</b> · best {best}</>} right={`${stage === 'show' ? 'Watch the order…' : 'Tap them in order'} · ${'♥'.repeat(lives)}`} />
      <div class="corsi" style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }}>
        {[...Array(n * n)].map((_, i) => (
          <button class={`corsi-cell ${lit === i ? 'lit' : ''} ${input.includes(i) && stage === 'input' ? 'tapped' : ''}`} onClick={() => tap(i)} />
        ))}
      </div>
    </Card>
  );
}

// ---------------------------------------------------------------- Peripheral flash
const SYMS = ['▲', '■', '●', '◆'];
export function Peripheral({ level, rounds = 12, onDone }) {
  const ms = [180, 110, 70][level - 1];
  const [round, setRound] = useState(0);
  const [st, setSt] = useState({ sym: null, x: 0, y: 0, phase: 'fix' });
  const [ok, setOk] = useState(0);
  const [fb, setFb] = useState('');
  const go1 = () => {
    const ang = Math.random() * Math.PI * 2;
    const r = 85 + Math.random() * 20;
    const s = { sym: pick(SYMS), x: 160 + Math.cos(ang) * r * 1.35, y: 110 + Math.sin(ang) * r * 0.85 };
    setSt({ ...s, phase: 'fix' });
    setTimeout(() => setSt({ ...s, phase: 'show' }), 700 + rnd(0, 600));
    setTimeout(() => setSt({ ...s, phase: 'mask' }), 700 + 600 + ms + 10);
    setTimeout(() => setSt({ ...s, phase: 'ask' }), 700 + 600 + ms + 250);
  };
  useEffect(() => { go1(); }, []);
  const ans = (s) => {
    if (st.phase !== 'ask' && st.phase !== 'mask') return;
    const good = s === st.sym;
    buzz(good ? 10 : 40);
    const no = ok + (good ? 1 : 0);
    setOk(no);
    setFb(good ? 'Yes' : `It was ${st.sym}`);
    if (round + 1 >= rounds) onDone((no / rounds) * 100, {}, `${no}/${rounds} caught in the corner of your eye (${ms} ms flashes).`);
    else { setRound(round + 1); go1(); }
  };
  return (
    <Card>
      <Hud left={<>Round <b class="pct">{round + 1}</b>/{rounds}</>} right={fb || 'Keep your eyes on the +'} />
      <svg viewBox="0 0 320 220" class="dotfield">
        <rect x="0" y="0" width="320" height="220" rx="12" fill="var(--bg2)" stroke="var(--line)" />
        <text x="160" y="118" text-anchor="middle" style={{ fontSize: '22px', fill: 'var(--text)' }}>+</text>
        {st.phase === 'show' && <text x={st.x} y={st.y + 7} text-anchor="middle" style={{ fontSize: '20px', fill: 'var(--brass)' }}>{st.sym}</text>}
        {st.phase === 'mask' && <text x={st.x} y={st.y + 7} text-anchor="middle" style={{ fontSize: '20px', fill: 'var(--muted)' }}>▩</text>}
      </svg>
      <div class="opt-row">{SYMS.map((s) => <button class="kim-item opt sym" disabled={st.phase === 'fix' || st.phase === 'show'} onClick={() => ans(s)}>{s}</button>)}</div>
    </Card>
  );
}

// ---------------------------------------------------------------- Odd one out
const PAIRS = [['E', 'F'], ['O', 'Q'], ['b', 'd'], ['6', '9'], ['M', 'N'], ['p', 'q'], ['C', 'G'], ['8', 'B'], ['V', 'U'], ['I', 'l'], ['R', 'P'], ['5', 'S']];
export function OddOne({ level, rounds = 10, onDone }) {
  const n = [5, 7, 9][level - 1];
  const [round, setRound] = useState(0);
  const [grid, setGrid] = useState(() => mk());
  const [times, setTimes] = useState([]);
  const t0 = useRef(performance.now());
  function mk() {
    const [a, b] = shuffle(pick(PAIRS));
    const odd = rnd(0, n * n - 1);
    return { cells: [...Array(n * n)].map((_, i) => (i === odd ? b : a)), odd };
  }
  const tap = (i) => {
    const secs = (performance.now() - t0.current) / 1000;
    const good = i === grid.odd;
    buzz(good ? 8 : 40);
    const nt = [...times, good ? secs : secs + 3];
    setTimes(nt);
    if (round + 1 >= rounds) {
      const avg = nt.reduce((x, y) => x + y, 0) / rounds;
      onDone(avg, {}, `Average ${avg.toFixed(2)} s to find the odd one (${n}×${n} grid; wrong taps +3 s).`);
    } else { setRound(round + 1); setGrid(mk()); t0.current = performance.now(); }
  };
  return (
    <Card>
      <Hud left={<>Round <b class="pct">{round + 1}</b>/{rounds}</>} right="Tap the one that is different" />
      <div class="oddgrid" style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }}>
        {grid.cells.map((c, i) => <button class="odd-cell" onClick={() => tap(i)}>{c}</button>)}
      </div>
    </Card>
  );
}

// ---------------------------------------------------------------- Find all targets (T among L)
export function Targets({ level, rounds = 5, onDone }) {
  const total = [18, 30, 44][level - 1];
  const [round, setRound] = useState(0);
  const [field, setField] = useState(() => mk());
  const [found, setFound] = useState([]);
  const [wrong, setWrong] = useState(0);
  const [acc, setAcc] = useState([]);
  const t0 = useRef(performance.now());
  function mk() {
    const nt = rnd(3, 7);
    const pts = [];
    let g = 0;
    while (pts.length < total && g < 5000) {
      g++;
      const x = rnd(16, 304), y = rnd(16, 204);
      if (pts.every((p) => (p.x - x) ** 2 + (p.y - y) ** 2 > 22 ** 2)) pts.push({ x, y, rot: pick([0, 90, 180, 270]), t: pts.length < nt });
    }
    return { pts: shuffle(pts), nt };
  }
  const finishRound = (f = found, w = wrong) => {
    const secs = (performance.now() - t0.current) / 1000;
    const sc = Math.max(0, (f.length - w) / field.nt) * 100;
    const na = [...acc, { sc, secs }];
    setAcc(na);
    if (round + 1 >= rounds) {
      const avg = na.reduce((a, b) => a + b.sc, 0) / rounds;
      const ts = na.reduce((a, b) => a + b.secs, 0) / rounds;
      onDone(avg, { secs: Math.round(ts * 10) / 10 }, `Found ${Math.round(avg)}% of targets on average, ${ts.toFixed(1)} s per field.`);
    } else { setRound(round + 1); setField(mk()); setFound([]); setWrong(0); t0.current = performance.now(); }
  };
  const tap = (i) => {
    if (found.includes(i)) return;
    if (field.pts[i].t) { buzz(8); const nf = [...found, i]; setFound(nf); if (nf.length === field.nt) setTimeout(() => finishRound(nf, wrong), 200); }
    else { buzz(40); setWrong(wrong + 1); }
  };
  return (
    <Card>
      <Hud left={<>Field <b class="pct">{round + 1}</b>/{rounds}</>} right={`Tap every T (any rotation) · ${found.length} found · ${wrong} ✕`} />
      <svg viewBox="0 0 320 220" class="dotfield">
        <rect x="0" y="0" width="320" height="220" rx="12" fill="var(--bg2)" stroke="var(--line)" />
        {field.pts.map((p, i) => (
          <g transform={`rotate(${p.rot} ${p.x} ${p.y})`} onClick={() => tap(i)} style={{ cursor: 'pointer' }}>
            <rect x={p.x - 11} y={p.y - 11} width="22" height="22" fill="transparent" />
            <text x={p.x} y={p.y + 7} text-anchor="middle" style={{ fontSize: '19px', fontWeight: 700, fill: found.includes(i) ? 'var(--green)' : 'var(--text)' }}>{p.t ? 'T' : 'L'}</text>
          </g>
        ))}
      </svg>
      <button class="btn ghost block" onClick={() => finishRound()}>I found them all</button>
    </Card>
  );
}

// ---------------------------------------------------------------- Stroop
const INKS = [['RED', '#e05a5a'], ['BLUE', '#5b8ef0'], ['GREEN', '#3fb871'], ['YELLOW', '#e0b33a']];
export function Stroop({ level, onDone }) {
  const secs = 45;
  const incong = [0.5, 0.75, 0.9][level - 1];
  const mk = () => {
    const word = rnd(0, 3);
    let ink = word;
    if (Math.random() < incong) while (ink === word) ink = rnd(0, 3);
    return { word, ink };
  };
  const [cur, setCur] = useState(mk);
  const [left, setLeft] = useState(secs);
  const [ok, setOk] = useState(0);
  const [bad, setBad] = useState(0);
  const okRef = useRef(0), badRef = useRef(0);
  useEffect(() => {
    const t = setInterval(() => setLeft((l) => {
      if (l <= 1) { clearInterval(t); onDone(okRef.current - badRef.current, { ok: okRef.current, bad: badRef.current }, `${okRef.current} correct, ${badRef.current} wrong in ${secs} s (score = correct − wrong).`); return 0; }
      return l - 1;
    }), 1000);
    return () => clearInterval(t);
  }, []);
  const ans = (i) => {
    if (left <= 0) return;
    if (i === cur.ink) { okRef.current++; setOk(okRef.current); buzz(5); } else { badRef.current++; setBad(badRef.current); buzz(40); }
    setCur(mk());
  };
  return (
    <Card>
      <Hud left={<>Tap the <b>ink colour</b>, not the word</>} right={`${left}s · ${ok} ✓ ${bad} ✕`} />
      <div class="stroop-word" style={{ color: INKS[cur.ink][1] }}>{INKS[cur.word][0]}</div>
      <div class="stroop-btns">
        {INKS.map(([n, c], i) => <button class="stroop-btn" style={{ background: c }} onClick={() => ans(i)} aria-label={n} />)}
      </div>
    </Card>
  );
}

// ---------------------------------------------------------------- Plate recall
const LET = 'ABCDEFGHJKLMNPRSTUVYZ';
export function Plate({ level, rounds = 8, onDone }) {
  const ms = [1400, 900, 550][level - 1];
  const mkPlate = () => {
    const l = [...Array(level === 1 ? 2 : 3)].map(() => pick(LET)).join('');
    return `${String(rnd(1, 81)).padStart(2, '0')} ${l} ${rnd(level === 3 ? 1000 : 10, level === 3 ? 9999 : 999)}`;
  };
  const [round, setRound] = useState(0);
  const [plate, setPlate] = useState(mkPlate);
  const [show, setShow] = useState(false);
  const [ready, setReady] = useState(false);
  const [val, setVal] = useState('');
  const [acc, setAcc] = useState([]);
  const [fb, setFb] = useState('');
  const inp = useRef(null);
  const run = (p) => {
    setReady(false); setVal('');
    setTimeout(() => { setShow(true); setTimeout(() => { setShow(false); setReady(true); setTimeout(() => inp.current && inp.current.focus(), 30); }, ms); }, 700);
  };
  useEffect(() => { run(plate); }, []);
  const submit = () => {
    const a = plate.replace(/\s/g, ''), b = val.toUpperCase().replace(/\s/g, '');
    let same = 0;
    for (let i = 0; i < a.length; i++) if (a[i] === b[i]) same++;
    const sc = (same / a.length) * 100;
    buzz(sc === 100 ? 10 : 40);
    const na = [...acc, sc];
    setAcc(na);
    setFb(sc === 100 ? 'Perfect' : `Was ${plate}`);
    if (round + 1 >= rounds) {
      const avg = na.reduce((x, y) => x + y, 0) / rounds;
      onDone(avg, {}, `${na.filter((x) => x === 100).length}/${rounds} plates exactly right · ${Math.round(avg)}% of characters correct.`);
    } else { const np = mkPlate(); setRound(round + 1); setPlate(np); run(np); }
  };
  return (
    <Card>
      <Hud left={<>Plate <b class="pct">{round + 1}</b>/{rounds}</>} right={fb} />
      <div class="plate-box">{show ? <span class="plate">{plate}</span> : <span class="plate blank">{ready ? '? ? ?' : '· · ·'}</span>}</div>
      <div class="add-row">
        <input ref={inp} placeholder={ready ? 'Type the plate' : 'Watch…'} disabled={!ready} value={val} autoCapitalize="characters"
          onInput={(e) => setVal(e.currentTarget.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} />
        <button class="btn primary sm" disabled={!ready} onClick={submit}>OK</button>
      </div>
    </Card>
  );
}

// ---------------------------------------------------------------- Sequence order
export function Sequence({ level, rounds = 5, onDone }) {
  const n = [4, 6, 8][level - 1];
  const [round, setRound] = useState(0);
  const [seq, setSeq] = useState(() => shuffle(OBJ).slice(0, n));
  const [idx, setIdx] = useState(-1);
  const [stage, setStage] = useState('show');
  const [answer, setAnswer] = useState([]);
  const [acc, setAcc] = useState([]);
  const pool = useMemo(() => shuffle(seq), [seq]);
  useEffect(() => {
    setStage('show'); setAnswer([]);
    const ts = seq.map((_, i) => setTimeout(() => setIdx(i), 500 + i * 900));
    const end = setTimeout(() => { setIdx(-1); setStage('order'); }, 500 + seq.length * 900);
    return () => { ts.forEach(clearTimeout); clearTimeout(end); };
  }, [seq]);
  const tap = (o) => {
    if (stage !== 'order' || answer.includes(o)) return;
    buzz(6);
    const na = [...answer, o];
    setAnswer(na);
    if (na.length === n) {
      const right = na.filter((x, i) => x === seq[i]).length;
      const sc = (right / n) * 100;
      const nacc = [...acc, sc];
      setAcc(nacc);
      if (round + 1 >= rounds) {
        const avg = nacc.reduce((a, b) => a + b, 0) / rounds;
        onDone(avg, {}, `${Math.round(avg)}% of positions correct over ${rounds} sequences of ${n}.`);
      } else setTimeout(() => { setRound(round + 1); setSeq(shuffle(OBJ).slice(0, n)); }, 700);
    }
  };
  return (
    <Card>
      <Hud left={<>Sequence <b class="pct">{round + 1}</b>/{rounds}</>} right={stage === 'show' ? 'Remember the order' : `Tap in order · ${answer.length}/${n}`} />
      <div class="seq-stage">{stage === 'show' && idx >= 0 ? <span class="seq-big">{seq[idx]}</span> : stage === 'show' ? <span class="muted">…</span> : (
        <div class="seq-ans">{answer.map((o, i) => <span class={o === seq[i] ? 'ok' : ''}>{o}</span>)}</div>
      )}</div>
      {stage === 'order' && <div class="opt-row wrap">{pool.map((o) => <button class={`kim-item opt ${answer.includes(o) ? 'on' : ''}`} onClick={() => tap(o)}>{o}</button>)}</div>}
    </Card>
  );
}

// ---------------------------------------------------------------- Witness (describe a person)
const COLS = [['black', '#22252c'], ['navy', '#2d3f74'], ['grey', '#8a8f99'], ['brown', '#7a5233'], ['green', '#3d7a4f'], ['red', '#b23a3a'], ['beige', '#d8c49a'], ['white', '#f0ede6']];
const HATS = ['none', 'cap', 'beanie', 'fedora'];
const BAGS = ['none', 'backpack', 'shoulder bag', 'briefcase'];
const HELD = ['nothing', 'phone', 'coffee cup', 'newspaper', 'umbrella'];
function mkPerson() {
  const c = () => pick(COLS);
  return {
    hat: pick(HATS), hatC: c(), coat: c(), trousers: c(), shoes: c(), glasses: Math.random() < 0.5,
    beard: Math.random() < 0.4, bag: pick(BAGS), watch: pick(['left', 'right', 'none']), held: pick(HELD),
    badge: Math.random() < 0.5 ? String(rnd(10, 99)) : null, scarf: Math.random() < 0.35 ? c() : null,
  };
}
function PersonSVG({ p }) {
  return (
    <svg viewBox="0 0 200 260" class="person">
      <rect x="0" y="0" width="200" height="260" rx="14" fill="var(--bg2)" stroke="var(--line)" />
      {/* legs */}
      <rect x="78" y="160" width="18" height="70" rx="4" fill={p.trousers[1]} />
      <rect x="104" y="160" width="18" height="70" rx="4" fill={p.trousers[1]} />
      <rect x="72" y="226" width="28" height="12" rx="5" fill={p.shoes[1]} stroke="#0004" />
      <rect x="100" y="226" width="28" height="12" rx="5" fill={p.shoes[1]} stroke="#0004" />
      {/* coat */}
      <rect x="66" y="82" width="68" height="86" rx="12" fill={p.coat[1]} stroke="#0003" />
      <rect x="48" y="88" width="16" height="62" rx="7" fill={p.coat[1]} stroke="#0003" />
      <rect x="136" y="88" width="16" height="62" rx="7" fill={p.coat[1]} stroke="#0003" />
      {p.scarf && <rect x="78" y="78" width="44" height="12" rx="5" fill={p.scarf[1]} />}
      {p.badge && <g><circle cx="118" cy="104" r="8" fill="#f2d16b" /><text x="118" y="107.5" text-anchor="middle" style={{ fontSize: '8px', fontWeight: 700 }} fill="#3a2a00">{p.badge}</text></g>}
      {p.watch !== 'none' && <rect x={p.watch === 'left' ? 136 : 48} y="138" width="16" height="6" rx="2" fill="#c9c9c9" stroke="#333" />}
      {/* bag */}
      {p.bag === 'backpack' && <rect x="136" y="92" width="22" height="40" rx="6" fill="#4d4a44" />}
      {p.bag === 'shoulder bag' && <g><line x1="72" y1="86" x2="128" y2="140" stroke="#3b2a1a" stroke-width="3" /><rect x="122" y="134" width="26" height="20" rx="4" fill="#6b4a2b" /></g>}
      {p.bag === 'briefcase' && <rect x="36" y="150" width="30" height="22" rx="3" fill="#3a2d22" />}
      {/* held */}
      {p.held === 'phone' && <rect x="150" y="140" width="10" height="17" rx="2" fill="#111" stroke="#888" />}
      {p.held === 'coffee cup' && <rect x="150" y="140" width="13" height="16" rx="2" fill="#f5f1e6" stroke="#8b6b3d" />}
      {p.held === 'newspaper' && <rect x="148" y="134" width="20" height="24" fill="#e8e3d3" stroke="#777" />}
      {p.held === 'umbrella' && <line x1="156" y1="120" x2="156" y2="232" stroke="#222" stroke-width="3" />}
      {/* head */}
      <circle cx="100" cy="56" r="24" fill="#e2b48c" />
      {p.beard && <path d="M80 60 Q100 92 120 60 Q112 74 100 74 Q88 74 80 60Z" fill="#4a3426" />}
      {p.glasses && <g fill="none" stroke="#111" stroke-width="2"><circle cx="91" cy="54" r="6" /><circle cx="109" cy="54" r="6" /><line x1="97" y1="54" x2="103" y2="54" /></g>}
      {p.hat === 'cap' && <path d="M76 44 Q100 18 124 44 Z M120 42 L138 46 L120 47Z" fill={p.hatC[1]} />}
      {p.hat === 'beanie' && <path d="M76 46 Q100 10 124 46 Z" fill={p.hatC[1]} />}
      {p.hat === 'fedora' && <g fill={p.hatC[1]}><rect x="70" y="40" width="60" height="6" rx="3" /><rect x="82" y="22" width="36" height="20" rx="6" /></g>}
    </svg>
  );
}
function questions(p) {
  const cname = (c) => c[0];
  const colourQ = (label, c) => ({ q: `Colour of the ${label}?`, a: cname(c), opts: shuffle([cname(c), ...shuffle(COLS.map((x) => x[0]).filter((x) => x !== cname(c))).slice(0, 3)]) });
  const qs = [
    colourQ('coat', p.coat), colourQ('trousers', p.trousers), colourQ('shoes', p.shoes),
    { q: 'Wearing glasses?', a: p.glasses ? 'yes' : 'no', opts: ['yes', 'no'] },
    { q: 'Beard?', a: p.beard ? 'yes' : 'no', opts: ['yes', 'no'] },
    { q: 'What kind of hat?', a: p.hat, opts: HATS },
    { q: 'What were they carrying (bag)?', a: p.bag, opts: BAGS },
    { q: 'Watch on which wrist (their side as you face them)?', a: p.watch === 'left' ? 'your right side' : p.watch === 'right' ? 'your left side' : 'no watch', opts: ['your left side', 'your right side', 'no watch'] },
    { q: 'What was in their hand?', a: p.held, opts: HELD },
    { q: 'Badge number?', a: p.badge || 'no badge', opts: shuffle([p.badge || 'no badge', ...(p.badge ? ['no badge', String(rnd(10, 99))] : [String(rnd(10, 99)), String(rnd(10, 99))])]) },
  ];
  if (p.hat !== 'none') qs.push(colourQ('hat', p.hatC));
  return shuffle(qs).slice(0, 6);
}
export function Witness({ level, rounds = 3, onDone }) {
  const study = [15, 10, 6][level - 1];
  const [round, setRound] = useState(0);
  const [p, setP] = useState(mkPerson);
  const [qs, setQs] = useState(() => []);
  const [qi, setQi] = useState(0);
  const [stage, setStage] = useState('study');
  const [left, setLeft] = useState(study);
  const [right, setRight] = useState(0);
  const [total, setTotal] = useState(0);
  useEffect(() => {
    if (stage !== 'study') return;
    const t = setInterval(() => setLeft((l) => { if (l <= 1) { clearInterval(t); begin(); return 0; } return l - 1; }), 1000);
    return () => clearInterval(t);
  }, [stage, round]);
  function begin() { setQs(questions(p)); setQi(0); setStage('ask'); }
  const ans = (o) => {
    const good = o === qs[qi].a;
    buzz(good ? 8 : 40);
    const nr = right + (good ? 1 : 0), nt = total + 1;
    setRight(nr); setTotal(nt);
    if (qi + 1 < qs.length) { setQi(qi + 1); return; }
    if (round + 1 >= rounds) onDone((nr / nt) * 100, {}, `${nr}/${nt} details right across ${rounds} witnesses.`);
    else { setRound(round + 1); setP(mkPerson()); setLeft(study); setStage('study'); }
  };
  return (
    <Card>
      <Hud left={<>Witness <b class="pct">{round + 1}</b>/{rounds}</>} right={stage === 'study' ? `${left}s · study them` : `Question ${qi + 1}/${qs.length}`} />
      {stage === 'study' && (
        <>
          <PersonSVG p={p} />
          <button class="btn ghost block" onClick={begin}>Ready</button>
        </>
      )}
      {stage === 'ask' && qs[qi] && (
        <div class="wit-q">
          <p class="wit-qt">{qs[qi].q}</p>
          <div class="wit-opts">{qs[qi].opts.map((o) => <button class="btn ghost" onClick={() => ans(o)}>{o}</button>)}</div>
          <p class="small muted">Score so far: {right}/{total}</p>
        </div>
      )}
    </Card>
  );
}
