// v4 games: Case files, Faces & names, Emotion flash, Mirror, Shadow match, Clock glance, N-back, Go / No-go, Quick count
import { useEffect, useRef, useState } from 'preact/hooks';
import { Card, buzz } from '../components/ui.jsx';
import { OBJ } from './GymMore.jsx';
import { CASES } from '../cases.js';

const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const shuffle = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function Hud({ left, right }) { return <div class="gym-hud"><span>{left}</span><span class="muted small">{right}</span></div>; }
function useTimeouts() {
  const ts = useRef([]);
  useEffect(() => () => ts.current.forEach(clearTimeout), []);
  return (fn, ms) => { const t = setTimeout(fn, ms); ts.current.push(t); return t; };
}

// ---------------------------------------------------------------- Case files
const SEEN_KEY = 'bell-cases-seen';
export function Cases({ level, rounds = 5, onDone }) {
  const [list] = useState(() => {
    let seen = [];
    try { seen = JSON.parse(localStorage.getItem(SEEN_KEY) || '[]'); } catch (e) {}
    const pool = CASES.filter((c) => c.diff <= level + (level === 3 ? 0 : 0));
    const fresh = shuffle(pool.filter((c) => !seen.includes(c.id)));
    const old = shuffle(pool.filter((c) => seen.includes(c.id)));
    return [...fresh, ...old].slice(0, rounds).map((c) => ({ ...c, order: shuffle([0, 1, 2, 3]) }));
  });
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null);
  const [right, setRight] = useState(0);
  const c = list[i];
  const n = list.length;
  const choose = (k) => {
    if (picked != null) return;
    setPicked(k);
    const ok = k === c.a;
    buzz(ok ? 10 : 45);
    if (ok) setRight(right + 1);
    try { const seen = JSON.parse(localStorage.getItem(SEEN_KEY) || '[]'); if (!seen.includes(c.id)) localStorage.setItem(SEEN_KEY, JSON.stringify([...seen, c.id].slice(-60))); } catch (e) {}
  };
  const next = () => {
    if (i + 1 >= n) { onDone((right / n) * 100, { solved: right }, `${right}/${n} cases solved. The best answer is the one the clues support — not the most dramatic one.`); return; }
    setI(i + 1); setPicked(null);
  };
  if (!c) return <Card><p>No cases at this level yet.</p></Card>;
  return (
    <Card class="case">
      <Hud left={<>Case <b class="pct">{i + 1}</b>/{n}</>} right={`${'★'.repeat(c.diff)} · solved ${right}`} />
      <div class="case-file">
        <div class="kicker brass">Case file · {c.title}</div>
        <p class="case-scene">{c.scene}</p>
        <p class="case-q">{c.q}</p>
      </div>
      <div class="case-opts">
        {c.order.map((k) => (
          <button class={`btn ghost case-opt ${picked != null ? (k === c.a ? 'right' : k === picked ? 'wrong' : 'dim') : ''}`} onClick={() => choose(k)}>{c.opts[k]}</button>
        ))}
      </div>
      {picked != null && (
        <div class="case-why">
          <b>{picked === c.a ? 'Well reasoned.' : 'Not quite.'}</b> {c.why}
          <button class="btn primary block" data-primary style={{ marginTop: 10 }} onClick={next}>{i + 1 >= n ? 'Close the files' : 'Next case →'}</button>
        </div>
      )}
    </Card>
  );
}

// ---------------------------------------------------------------- faces
const SKIN = ['#f1c9a5', '#e0ac85', '#c68a62', '#9a6544', '#6e4630'];
const HAIR = ['#1b1b1b', '#5a3a22', '#a8732f', '#d9b25f', '#9a9a9a', '#b6462a'];
const HSTY = ['short', 'long', 'bald', 'bun', 'curly', 'side'];
export function mkFace() {
  return { skin: pick(SKIN), hair: pick(HAIR), style: pick(HSTY), glasses: Math.random() < 0.3, beard: Math.random() < 0.25, mole: Math.random() < 0.25,
    eyes: pick(['round', 'narrow', 'wide']), nose: pick(['small', 'long', 'wide']), brows: pick(['thin', 'thick']), earring: Math.random() < 0.2, jaw: pick([0, 4, 8]) };
}
export function Face({ f, emo = 'neutral', size = 120 }) {
  const by = emo === 'surprise' || emo === 'fear' ? -5 : emo === 'angry' ? 3 : 0;
  const tilt = emo === 'angry' ? 6 : emo === 'sad' || emo === 'fear' ? -6 : 0;
  const bw = f.brows === 'thick' ? 4 : 2.2;
  const eyeR = emo === 'surprise' || emo === 'fear' ? 5.2 : f.eyes === 'wide' ? 4.2 : f.eyes === 'narrow' ? 2.6 : 3.6;
  const eyeRy = emo === 'happy' ? eyeR * 0.6 : emo === 'disgust' || emo === 'angry' ? eyeR * 0.7 : f.eyes === 'narrow' ? 2 : eyeR;
  const mouth = {
    neutral: <line x1="50" y1="80" x2="70" y2="80" stroke="#5b2e24" stroke-width="2.6" stroke-linecap="round" />,
    happy: <path d="M46 77 Q60 92 74 77" fill="none" stroke="#5b2e24" stroke-width="2.8" stroke-linecap="round" />,
    sad: <path d="M48 84 Q60 74 72 84" fill="none" stroke="#5b2e24" stroke-width="2.8" stroke-linecap="round" />,
    angry: <path d="M48 82 L72 82" stroke="#5b2e24" stroke-width="3.6" stroke-linecap="round" />,
    surprise: <ellipse cx="60" cy="82" rx="6" ry="8" fill="#5b2e24" />,
    fear: <path d="M47 82 Q60 76 73 82 Q60 88 47 82Z" fill="#5b2e24" />,
    disgust: <path d="M48 80 Q55 76 62 81 Q68 84 72 78" fill="none" stroke="#5b2e24" stroke-width="2.8" stroke-linecap="round" />,
  }[emo];
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} class="face">
      {(f.style === 'long') && <rect x="26" y="30" width="68" height="70" rx="22" fill={f.hair} />}
      <path d={`M32 48 Q32 ${96 + f.jaw} 60 ${100 + f.jaw} Q88 ${96 + f.jaw} 88 48 Q88 18 60 18 Q32 18 32 48Z`} fill={f.skin} />
      {f.style === 'short' && <path d="M31 46 Q30 16 60 15 Q90 16 89 46 Q80 30 60 30 Q40 30 31 46Z" fill={f.hair} />}
      {f.style === 'side' && <path d="M31 48 Q28 14 62 14 Q92 16 89 44 Q74 26 46 34 Q36 38 31 48Z" fill={f.hair} />}
      {f.style === 'curly' && <g fill={f.hair}>{[34, 44, 54, 64, 74, 84].map((x, i) => <circle cx={x} cy={i % 2 ? 22 : 26} r="9" />)}</g>}
      {f.style === 'bun' && <g fill={f.hair}><circle cx="60" cy="10" r="9" /><path d="M31 46 Q30 16 60 16 Q90 16 89 46 Q80 28 60 28 Q40 28 31 46Z" /></g>}
      {f.style === 'long' && <path d="M31 46 Q30 16 60 16 Q90 16 89 46 Q78 26 60 26 Q42 26 31 46Z" fill={f.hair} />}
      {f.earring && <circle cx="33" cy="66" r="2.6" fill="#e2c35a" />}
      <g stroke={f.hair === '#9a9a9a' ? '#666' : f.hair} stroke-width={bw} stroke-linecap="round">
        <line x1="40" y1={46 + by - tilt / 2} x2="53" y2={46 + by + tilt / 2} />
        <line x1="67" y1={46 + by + tilt / 2} x2="80" y2={46 + by - tilt / 2} />
      </g>
      <ellipse cx="47" cy="56" rx={eyeR} ry={eyeRy} fill="#222" />
      <ellipse cx="73" cy="56" rx={eyeR} ry={eyeRy} fill="#222" />
      {f.glasses && <g fill="none" stroke="#222" stroke-width="2"><circle cx="47" cy="56" r="9" /><circle cx="73" cy="56" r="9" /><line x1="56" y1="56" x2="64" y2="56" /></g>}
      {f.nose === 'small' && <path d="M60 60 L57 69 L62 69" fill="none" stroke="#0004" stroke-width="2" />}
      {f.nose === 'long' && <path d="M60 58 L55 74 L63 74" fill="none" stroke="#0004" stroke-width="2" />}
      {f.nose === 'wide' && <path d="M55 68 Q60 72 65 68" fill="none" stroke="#0004" stroke-width="2.4" />}
      {emo === 'disgust' && <path d="M54 70 Q57 66 60 70" fill="none" stroke="#0005" stroke-width="2" />}
      {f.beard && <path d={`M36 70 Q40 ${98 + f.jaw} 60 ${101 + f.jaw} Q80 ${98 + f.jaw} 84 70 Q76 88 60 88 Q44 88 36 70Z`} fill={f.hair} opacity=".9" />}
      {mouth}
      {f.mole && <circle cx="78" cy="72" r="1.8" fill="#4a2b1b" />}
    </svg>
  );
}
const NAMES = ['Alice', 'Bruno', 'Clara', 'Daniel', 'Elif', 'Farid', 'Greta', 'Hugo', 'Ines', 'Jonas', 'Kemal', 'Lena', 'Marco', 'Nadia', 'Oscar', 'Pia', 'Rafael', 'Selin', 'Tomas', 'Una', 'Victor', 'Wanda', 'Yusuf', 'Zoe'];
export function FaceNames({ level, rounds = 2, onDone }) {
  const k = [3, 5, 7][level - 1];
  const study = [12, 18, 24][level - 1];
  const mk = () => { const names = shuffle(NAMES).slice(0, k); return names.map((name) => ({ name, f: mkFace() })); };
  const [round, setRound] = useState(0);
  const [set, setSet] = useState(mk);
  const [stage, setStage] = useState('study');
  const [left, setLeft] = useState(study);
  const [order, setOrder] = useState([]);
  const [qi, setQi] = useState(0);
  const [right, setRight] = useState(0);
  const [total, setTotal] = useState(0);
  const [fb, setFb] = useState(null);
  useEffect(() => {
    if (stage !== 'study') return;
    const t = setInterval(() => setLeft((l) => { if (l <= 1) { clearInterval(t); begin(); return 0; } return l - 1; }), 1000);
    return () => clearInterval(t);
  }, [stage, round]);
  function begin() { setOrder(shuffle(set.map((_, i) => i))); setQi(0); setStage('ask'); }
  const cur = set[order[qi]];
  const opts = cur ? shuffle([cur.name, ...shuffle(set.filter((x) => x !== cur).map((x) => x.name)).slice(0, 3)]) : [];
  const [optsFixed, setOptsFixed] = useState([]);
  useEffect(() => { if (stage === 'ask') setOptsFixed(opts); }, [qi, stage]);
  const ans = (o) => {
    if (fb) return;
    const ok = o === cur.name;
    buzz(ok ? 10 : 45);
    setFb({ o, ok });
    const nr = right + (ok ? 1 : 0), nt = total + 1;
    setRight(nr); setTotal(nt);
    setTimeout(() => {
      setFb(null);
      if (qi + 1 < set.length) { setQi(qi + 1); return; }
      if (round + 1 >= rounds) onDone((nr / nt) * 100, {}, `${nr}/${nt} names matched to faces.`);
      else { setRound(round + 1); setSet(mk()); setLeft(study); setStage('study'); }
    }, ok ? 450 : 1100);
  };
  return (
    <Card>
      <Hud left={<>Group <b class="pct">{round + 1}</b>/{rounds}</>} right={stage === 'study' ? `${left}s · learn the names` : `Face ${qi + 1}/${set.length}`} />
      {stage === 'study' && (
        <>
          <div class="face-grid">{set.map((x) => <div class="face-card"><Face f={x.f} size={92} /><b>{x.name}</b></div>)}</div>
          <button class="btn ghost block" onClick={begin}>Ready</button>
        </>
      )}
      {stage === 'ask' && cur && (
        <>
          <div class="face-big"><Face f={cur.f} size={150} /></div>
          <div class="wit-opts center">{optsFixed.map((o) => (
            <button class={`btn ghost ${fb ? (o === cur.name ? 'right' : o === fb.o ? 'wrong' : '') : ''}`} onClick={() => ans(o)}>{o}</button>
          ))}</div>
        </>
      )}
    </Card>
  );
}

// ---------------------------------------------------------------- Emotion flash
const EMOS = [['happy', 'Happy'], ['sad', 'Sad'], ['angry', 'Angry'], ['surprise', 'Surprised'], ['fear', 'Afraid'], ['disgust', 'Disgusted']];
export function Emotions({ level, rounds = 10, onDone }) {
  const ms = [900, 400, 180][level - 1];
  const later = useTimeouts();
  const [round, setRound] = useState(0);
  const [st, setSt] = useState({ phase: 'ready' });
  const [right, setRight] = useState(0);
  const [fb, setFb] = useState('');
  const start = () => {
    const f = mkFace(); f.glasses = false;
    const emo = pick(EMOS)[0];
    setSt({ phase: 'fix', f, emo });
    later(() => setSt((s) => ({ ...s, phase: 'show' })), 600);
    later(() => setSt((s) => ({ ...s, phase: 'ask' })), 600 + ms);
  };
  useEffect(() => { start(); }, []);
  const ans = (e) => {
    if (st.phase !== 'ask') return;
    const ok = e === st.emo;
    buzz(ok ? 10 : 45);
    const nr = right + (ok ? 1 : 0);
    setRight(nr);
    setFb(ok ? 'Yes' : `It was ${EMOS.find((x) => x[0] === st.emo)[1].toLowerCase()}`);
    setSt((s) => ({ ...s, phase: 'fb' }));
    if (round + 1 >= rounds) { later(() => onDone((nr / rounds) * 100, {}, `${nr}/${rounds} expressions read correctly (${ms} ms flashes).`), 700); return; }
    later(() => { setRound(round + 1); setFb(''); start(); }, ok ? 500 : 1300);
  };
  return (
    <Card>
      <Hud left={<>Face <b class="pct">{round + 1}</b>/{rounds}</>} right={fb || 'What did the face show?'} />
      <div class="emo-stage">
        {st.phase === 'fix' && <span class="fix">+</span>}
        {(st.phase === 'show' || st.phase === 'fb') && st.f && <Face f={st.f} emo={st.emo} size={170} />}
        {st.phase === 'ask' && <div class="mask" />}
      </div>
      <div class="emo-btns">{EMOS.map(([k, l]) => <button class="btn ghost" disabled={st.phase !== 'ask'} onClick={() => ans(k)}>{l}</button>)}</div>
    </Card>
  );
}

// ---------------------------------------------------------------- Mirror (mental rotation)
function mkShape(n) {
  // random connected polyomino on a 4x4 grid, rejected if mirror-symmetric
  for (let tries = 0; tries < 200; tries++) {
    const cells = [[0, 0]];
    while (cells.length < n) {
      const [x, y] = pick(cells);
      const [dx, dy] = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]);
      const c = [x + dx, y + dy];
      if (!cells.some((p) => p[0] === c[0] && p[1] === c[1])) cells.push(c);
    }
    const norm = (cs) => { const mx = Math.min(...cs.map((c) => c[0])), my = Math.min(...cs.map((c) => c[1])); return cs.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).join(';'); };
    const rot = (cs) => cs.map(([x, y]) => [-y, x]);
    const mir = (cs) => cs.map(([x, y]) => [-x, y]);
    let r = cells, sym = false;
    for (let k = 0; k < 4; k++) { if (norm(mir(cells)) === norm(r)) sym = true; r = rot(r); }
    if (!sym) return cells;
  }
  return [[0, 0], [1, 0], [2, 0], [2, 1], [3, 1]];
}
function ShapeSVG({ cells, angle = 0, mirror = false }) {
  const xs = cells.map((c) => c[0]), ys = cells.map((c) => c[1]);
  const cx = (Math.min(...xs) + Math.max(...xs) + 1) / 2, cy = (Math.min(...ys) + Math.max(...ys) + 1) / 2;
  return (
    <svg viewBox="-3 -3 6 6" class="shape-svg">
      <g transform={`rotate(${angle}) scale(${mirror ? -1 : 1},1) translate(${-cx},${-cy})`}>
        {cells.map(([x, y]) => <rect x={x} y={y} width="0.94" height="0.94" rx="0.12" fill="var(--brass)" />)}
      </g>
    </svg>
  );
}
export function Mirror({ level, rounds = 12, onDone }) {
  const n = [4, 5, 6][level - 1];
  const mk = () => ({ cells: mkShape(n), angle: pick([0, 90, 180, 270].concat(level > 1 ? [45, 135, 225, 315] : [])), mirror: Math.random() < 0.5 });
  const [round, setRound] = useState(0);
  const [cur, setCur] = useState(mk);
  const [right, setRight] = useState(0);
  const [fb, setFb] = useState('');
  const t0 = useRef(performance.now());
  const times = useRef([]);
  const ans = (m) => {
    if (fb) return;
    const ok = m === cur.mirror;
    times.current.push((performance.now() - t0.current) / 1000);
    buzz(ok ? 10 : 45);
    const nr = right + (ok ? 1 : 0);
    setRight(nr); setFb(ok ? '✓' : cur.mirror ? '✗ it was mirrored' : '✗ it was the same');
    setTimeout(() => {
      if (round + 1 >= rounds) { const avg = times.current.reduce((a, b) => a + b, 0) / times.current.length; onDone((nr / rounds) * 100, { secs: Math.round(avg * 100) / 100 }, `${nr}/${rounds} right · ${avg.toFixed(2)} s per shape.`); return; }
      setRound(round + 1); setCur(mk()); setFb(''); t0.current = performance.now();
    }, ok ? 300 : 900);
  };
  return (
    <Card>
      <Hud left={<>Shape <b class="pct">{round + 1}</b>/{rounds}</>} right={fb || 'Same shape turned — or a mirror image?'} />
      <div class="mirror-row">
        <div class="mirror-box"><ShapeSVG cells={cur.cells} /></div>
        <div class="mirror-box"><ShapeSVG cells={cur.cells} angle={cur.angle} mirror={cur.mirror} /></div>
      </div>
      <div class="btn-row">
        <button class="btn ghost" onClick={() => ans(false)}>Same (rotated)</button>
        <button class="btn ghost" onClick={() => ans(true)}>Mirror image</button>
      </div>
    </Card>
  );
}

// ---------------------------------------------------------------- Shadow match
export function Shadow({ level, rounds = 8, onDone }) {
  const show = [0, 1500, 600][level - 1];
  const later = useTimeouts();
  const mk = () => { const opts = shuffle(OBJ).slice(0, 4); return { t: pick(opts), opts }; };
  const [round, setRound] = useState(0);
  const [cur, setCur] = useState(mk);
  const [hidden, setHidden] = useState(false);
  const [right, setRight] = useState(0);
  const [fb, setFb] = useState('');
  useEffect(() => { setHidden(false); if (show) later(() => setHidden(true), show); }, [round]);
  const ans = (o) => {
    if (fb) return;
    const ok = o === cur.t;
    buzz(ok ? 10 : 45);
    const nr = right + (ok ? 1 : 0);
    setRight(nr); setFb(ok ? '✓' : '✗');
    setHidden(false);
    later(() => {
      if (round + 1 >= rounds) { onDone((nr / rounds) * 100, {}, `${nr}/${rounds} shadows matched.`); return; }
      setRound(round + 1); setCur(mk()); setFb('');
    }, ok ? 350 : 1000);
  };
  return (
    <Card>
      <Hud left={<>Shadow <b class="pct">{round + 1}</b>/{rounds}</>} right={fb || (show ? 'Glimpse the shadow…' : 'Which object casts this shadow?')} />
      <div class="shadow-stage">{hidden ? <div class="mask" /> : <span class={`shadow ${fb ? 'lit' : ''}`}>{cur.t}</span>}</div>
      <div class="opt-row">{cur.opts.map((o) => <button class={`kim-item opt ${fb && o === cur.t ? 'on' : ''}`} onClick={() => ans(o)}>{o}</button>)}</div>
    </Card>
  );
}

// ---------------------------------------------------------------- Clock glance
const fmtT = (h, m) => `${h}:${String(m).padStart(2, '0')}`;
function ClockSVG({ h, m }) {
  const ma = m * 6, ha = (h % 12) * 30 + m * 0.5;
  return (
    <svg viewBox="-60 -60 120 120" class="clock">
      <circle r="56" fill="#f4f1e8" stroke="#222" stroke-width="3" />
      {Array.from({ length: 12 }, (_, i) => <line x1="0" y1="-50" x2="0" y2={i % 3 ? -45 : -41} stroke="#222" stroke-width={i % 3 ? 1.5 : 3} transform={`rotate(${i * 30})`} />)}
      <line x1="0" y1="6" x2="0" y2="-30" stroke="#222" stroke-width="4.5" stroke-linecap="round" transform={`rotate(${ha})`} />
      <line x1="0" y1="8" x2="0" y2="-44" stroke="#222" stroke-width="2.6" stroke-linecap="round" transform={`rotate(${ma})`} />
      <circle r="3" fill="#b03a2e" />
    </svg>
  );
}
export function Clock({ level, rounds = 8, onDone }) {
  const ms = [2200, 1100, 550][level - 1];
  const step = [30, 5, 1][level - 1];
  const later = useTimeouts();
  const mk = () => {
    const h = rnd(1, 12), m = rnd(0, 59 / step | 0) * step;
    const cand = new Set([fmtT(h, m)]);
    const near = [[0, step], [0, -step], [1, 0], [-1, 0], [0, step * 2], [0, 15], [6, 0]];
    for (const [dh, dm] of shuffle(near)) {
      if (cand.size >= 4) break;
      let mm = m + dm, hh = h + dh;
      if (mm >= 60) { mm -= 60; hh++; } if (mm < 0) { mm += 60; hh--; }
      hh = ((hh - 1 + 12) % 12) + 1;
      cand.add(fmtT(hh, mm));
    }
    return { h, m, opts: shuffle([...cand]) };
  };
  const [round, setRound] = useState(0);
  const [cur, setCur] = useState(mk);
  const [phase, setPhase] = useState('show');
  const [right, setRight] = useState(0);
  const [fb, setFb] = useState('');
  useEffect(() => { setPhase('show'); later(() => setPhase('ask'), ms); }, [round]);
  const ans = (o) => {
    if (phase !== 'ask') return;
    const ok = o === fmtT(cur.h, cur.m);
    buzz(ok ? 10 : 45);
    const nr = right + (ok ? 1 : 0);
    setRight(nr); setFb(ok ? '✓' : `✗ it was ${fmtT(cur.h, cur.m)}`); setPhase('fb');
    later(() => {
      if (round + 1 >= rounds) { onDone((nr / rounds) * 100, {}, `${nr}/${rounds} clocks read in ${ms} ms.`); return; }
      setRound(round + 1); setCur(mk()); setFb('');
    }, ok ? 400 : 1200);
  };
  return (
    <Card>
      <Hud left={<>Clock <b class="pct">{round + 1}</b>/{rounds}</>} right={fb || 'What time was it?'} />
      <div class="clock-stage">{phase === 'ask' ? <div class="mask" /> : <ClockSVG h={cur.h} m={cur.m} />}</div>
      <div class="opt-row">{cur.opts.map((o) => <button class="btn ghost" disabled={phase !== 'ask'} onClick={() => ans(o)}>{o}</button>)}</div>
    </Card>
  );
}

// ---------------------------------------------------------------- N-back (position)
export function NBack({ level, onDone }) {
  const n = level;
  const total = 20 + n;
  const gap = 2400;
  const [seq] = useState(() => {
    const s = [];
    for (let i = 0; i < total; i++) s.push(i >= n && Math.random() < 0.3 ? s[i - n] : rnd(0, 8));
    return s;
  });
  const [i, setI] = useState(-1);
  const [lit, setLit] = useState(-1);
  const pressed = useRef({});
  const [flash, setFlash] = useState('');
  useEffect(() => {
    let k = -1;
    const tick = () => {
      k++;
      if (k >= total) { finish(); return; }
      setI(k); setLit(seq[k]); setFlash('');
      setTimeout(() => setLit(-1), 900);
    };
    const t0 = setTimeout(tick, 800);
    const t = setInterval(tick, gap);
    return () => { clearTimeout(t0); clearInterval(t); };
  }, []);
  const done = useRef(false);
  function finish() {
    if (done.current) return; done.current = true;
    let hits = 0, targets = 0, fa = 0, non = 0;
    for (let k = n; k < total; k++) {
      const isT = seq[k] === seq[k - n];
      if (isT) { targets++; if (pressed.current[k]) hits++; } else { non++; if (pressed.current[k]) fa++; }
    }
    const acc = ((hits + (non - fa)) / (targets + non)) * 100;
    onDone(acc, { hits, targets, fa }, `${hits}/${targets} matches caught · ${fa} false alarms · ${Math.round(acc)}% of decisions right (${n}-back).`);
  }
  const press = () => {
    if (i < n || pressed.current[i]) return;
    pressed.current[i] = true;
    const ok = seq[i] === seq[i - n];
    buzz(ok ? 10 : 45); setFlash(ok ? 'ok' : 'bad');
  };
  useEffect(() => {
    const k = (e) => { if (e.key === 'm' || e.key === 'Enter') { e.preventDefault(); press(); } };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [i]);
  return (
    <Card>
      <Hud left={<>Step <b class="pct">{Math.max(0, i + 1)}</b>/{total}</>} right={`Same place as ${n} step${n > 1 ? 's' : ''} ago? Tap Match`} />
      <div class="nback">{Array.from({ length: 9 }, (_, c) => <div class={`nb-cell ${lit === c ? 'lit' : ''}`} />)}</div>
      <button class={`btn block nb-btn ${flash}`} onClick={press} disabled={i < n}>Match <kbd>M</kbd></button>
    </Card>
  );
}

// ---------------------------------------------------------------- Go / No-go
export function GoNoGo({ level, onDone }) {
  const gap = [950, 750, 580][level - 1];
  const total = 40;
  const later = useTimeouts();
  const [seq] = useState(() => Array.from({ length: total }, () => (Math.random() < 0.25 ? 'stop' : 'go')));
  const [i, setI] = useState(-1);
  const [show, setShow] = useState(false);
  const res = useRef({ hits: 0, miss: 0, fa: 0, cr: 0, rts: [] });
  const tapped = useRef(false);
  const shownAt = useRef(0);
  const [fb, setFb] = useState('');
  useEffect(() => {
    let k = -1;
    const step = () => {
      if (k >= 0) {
        const r = res.current;
        if (seq[k] === 'go') tapped.current ? r.hits++ : r.miss++;
        else tapped.current ? r.fa++ : r.cr++;
      }
      k++;
      if (k >= total) {
        const r = res.current;
        const acc = ((r.hits + r.cr) / total) * 100;
        const rt = r.rts.length ? r.rts.reduce((a, b) => a + b, 0) / r.rts.length : 0;
        onDone(acc, { rt: Math.round(rt), fa: r.fa }, `${Math.round(acc)}% right · ${r.fa} taps on STOP · ${r.miss} missed · ${Math.round(rt)} ms average reaction.`);
        return;
      }
      tapped.current = false; setI(k); setShow(true); setFb(''); shownAt.current = performance.now();
      later(() => setShow(false), gap * 0.7);
      later(step, gap);
    };
    later(step, 700);
  }, []);
  const tap = () => {
    if (i < 0 || tapped.current) return;
    tapped.current = true;
    const ok = seq[i] === 'go';
    if (ok) res.current.rts.push(performance.now() - shownAt.current);
    buzz(ok ? 8 : 50); setFb(ok ? 'ok' : 'bad');
  };
  useEffect(() => {
    const k = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); tap(); } };
    window.addEventListener('keydown', k, true); return () => window.removeEventListener('keydown', k, true);
  }, [i]);
  const stim = seq[i];
  return (
    <Card>
      <Hud left={<>Signal <b class="pct">{Math.max(0, i + 1)}</b>/{total}</>} right="Tap on ● — never on ■" />
      <button class={`gng-pad ${fb}`} onPointerDown={tap}>
        {show && (stim === 'go' ? <span class="gng go" /> : <span class={`gng stop ${level === 3 ? 'sneaky' : ''}`} />)}
      </button>
    </Card>
  );
}

// ---------------------------------------------------------------- Quick count
export function Count({ level, rounds = 6, onDone }) {
  const ms = [3500, 2200, 1300][level - 1];
  const kinds = [3, 4, 5][level - 1];
  const later = useTimeouts();
  const mk = () => {
    const ks = shuffle(OBJ).slice(0, kinds);
    const target = ks[0];
    const nT = rnd(3, [7, 9, 12][level - 1]);
    const items = [];
    for (let j = 0; j < nT; j++) items.push(target);
    const others = rnd(8, [12, 18, 24][level - 1]);
    for (let j = 0; j < others; j++) items.push(pick(ks.slice(1)));
    const pts = [];
    let g = 0;
    while (pts.length < items.length && g < 6000) { g++; const x = rnd(14, 306), y = rnd(14, 206); if (pts.every((p) => (p.x - x) ** 2 + (p.y - y) ** 2 > 26 ** 2)) pts.push({ x, y }); }
    return { target, nT: Math.min(nT, pts.length), items: shuffle(items.slice(0, pts.length)).map((e, j) => ({ e, ...pts[j] })), realT: 0 };
  };
  const [round, setRound] = useState(0);
  const [cur, setCur] = useState(mk);
  const [phase, setPhase] = useState('show');
  const [val, setVal] = useState('');
  const [score, setScore] = useState([]);
  const [fb, setFb] = useState('');
  const realCount = cur.items.filter((x) => x.e === cur.target).length;
  useEffect(() => { setPhase('show'); later(() => setPhase('ask'), ms); }, [round]);
  const submit = () => {
    if (phase !== 'ask' || val === '') return;
    const g = +val, ok = g === realCount;
    buzz(ok ? 10 : 45);
    const sc = Math.max(0, 100 - Math.abs(g - realCount) * 25);
    const ns = [...score, sc];
    setScore(ns); setFb(ok ? '✓ exact' : `✗ there were ${realCount}`); setPhase('fb'); setVal('');
    later(() => {
      if (round + 1 >= rounds) { const avg = ns.reduce((a, b) => a + b, 0) / rounds; onDone(avg, {}, `${ns.filter((x) => x === 100).length}/${rounds} exact counts (each off-by-one costs 25%).`); return; }
      setRound(round + 1); setCur(mk()); setFb('');
    }, ok ? 500 : 1300);
  };
  return (
    <Card>
      <Hud left={<>Scene <b class="pct">{round + 1}</b>/{rounds}</>} right={fb || <>Count every <span style={{ fontSize: 18 }}>{cur.target}</span></>} />
      <div class="count-stage">
        {phase === 'ask' ? <div class="mask"><span style={{ fontSize: 40 }}>{cur.target}</span><span>How many?</span></div> : (
          <svg viewBox="0 0 320 220" class="dotfield">
            <rect x="0" y="0" width="320" height="220" rx="12" fill="var(--bg2)" stroke="var(--line)" />
            {cur.items.map((x) => <text x={x.x} y={x.y + 8} text-anchor="middle" style={{ fontSize: '22px' }}>{x.e}</text>)}
          </svg>
        )}
      </div>
      <div class="add-row">
        <input type="number" inputmode="numeric" placeholder={phase === 'ask' ? 'How many?' : 'Look…'} value={val} disabled={phase !== 'ask'}
          onInput={(e) => setVal(e.currentTarget.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} ref={(el) => el && phase === 'ask' && el.focus()} />
        <button class="btn primary sm" disabled={phase !== 'ask'} onClick={submit}>OK</button>
      </div>
    </Card>
  );
}
