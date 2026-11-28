// Bakış — read women's eyes: is she drawn to you or not? Video drills on real-person clips plus animated eye
// simulators (gaze direction, baseline deviation, pupils, eye-contact ratio, blink rate). Content = his books' cards.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useStore } from '../store.js';
import { Header, Icon, go, buzz } from '../components/ui.jsx';
import { sfx, confetti } from '../components/fx.js';
import { Player, CARD } from './Videos.jsx';
import { shuffle, CARDS } from '../okuma.js';
import { sourceStatus, CONTEXT_CHECK } from '../gaze.js';
import { CATS, LABELS, gazeClips, ZONES, DIRS, logGaze, exStats, gz, NLPV, NDIR, nlpClips, GTYPES, typeClips, PAIRS, STAGES, recordClip, nextClip, mastery, clipRec } from '../gaze.js';
import { getState } from '../store.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const cardTxt = (id) => { const c = CARD[id] || CARDS.find((x) => x.id === id); return c ? c : null; };

function Src({ id }) {
  const c = cardTxt(id);
  if (!c) return null;
  return <p class="small rv-card"><b>{c.title}:</b> {c.back}<br /><span class="mono muted" style={{ fontSize: 11 }}>{c.src}</span></p>;
}

// ---------- animated eyes ----------
export function Eyes({ look = [0, 0], pupil = 5, light = 0.6, lid = 0, blink = false, brow = 0, mouth = 'flat', size = 260, faceOn = true }) {
  const [dx, dy] = look;
  const eye = (cx) => {
    const ix = cx + dx * 13, iy = 62 + dy * 7;
    return (
      <g>
        <clipPath id={`ec${cx}`}><path d={`M${cx - 30} 62 Q ${cx} 34 ${cx + 30} 62 Q ${cx} 88 ${cx - 30} 62 Z`} /></clipPath>
        <path class="ey-white" d={`M${cx - 30} 62 Q ${cx} 34 ${cx + 30} 62 Q ${cx} 88 ${cx - 30} 62 Z`} />
        <g clip-path={`url(#ec${cx})`}>
          <circle class="ey-iris" cx={ix} cy={iy} r="13" style={{ transition: 'cx .35s ease, cy .35s ease' }} />
          <circle class="ey-pupil" cx={ix} cy={iy} r={pupil} style={{ transition: 'r 1.2s ease, cx .35s ease, cy .35s ease' }} />
          <circle class="ey-hl" cx={ix + 4} cy={iy - 4} r="2.4" style={{ transition: 'cx .35s ease, cy .35s ease' }} />
          <rect class="ey-lid" x={cx - 32} y="30" width="64" height={blink ? 60 : 4 + lid * 26} style={{ transition: blink ? 'height .06s' : 'height .4s ease' }} />
          <rect class="ey-lid" x={cx - 32} y={blink ? 92 : 86 - lid * 8} width="64" height="10" style={{ transition: 'y .4s ease' }} />
        </g>
        <path class="ey-line" d={`M${cx - 30} 62 Q ${cx} ${34 + (blink ? 28 : lid * 14)} ${cx + 30} 62`} fill="none" />
        <path class="ey-brow" d={`M${cx - 30} ${30 - brow * 6} Q ${cx} ${20 - brow * 9} ${cx + 30} ${30 - brow * 4}`} fill="none" style={{ transition: 'd .4s' }} />
      </g>
    );
  };
  const mouths = { flat: 'M 92 128 Q 110 130 128 128', smile: 'M 90 124 Q 110 140 130 124', tight: 'M 95 129 L 125 129', half: 'M 92 127 Q 112 133 130 122' };
  const bg = `rgba(${Math.round(30 + light * 200)},${Math.round(24 + light * 170)},${Math.round(14 + light * 120)},1)`;
  return (
    <svg class="eyes-svg" viewBox="0 0 220 150" width="100%" style={{ maxWidth: size, background: `radial-gradient(circle at 50% 35%, ${bg}, #0a0908 85%)` }}>
      {faceOn && <ellipse class="ey-face" cx="110" cy="80" rx="96" ry="78" />}
      {eye(70)}{eye(150)}
      {faceOn && <path class="ey-nose" d="M110 70 L104 102 Q110 106 116 102" fill="none" />}
      {faceOn && <path class="ey-mouth" d={mouths[mouth] || mouths.flat} fill="none" />}
    </svg>
  );
}

function Score({ ex }) {
  const s = useStore(); const st = exStats(s, ex);
  return <span class="mono small muted">{st.n ? `${st.r}/${st.n} · last 20: ${st.recent}%` : 'none yet'}</span>;
}

function Opts({ opts, right, picked, onPick }) {
  return (
    <div class="case-opts">
      {opts.map((o, k) => {
        const st = picked != null ? (o.id === right ? 'ok' : o.id === picked ? 'no' : '') : '';
        return <button class={`btn ghost case-opt ${st}`} onClick={() => picked == null && onPick(o.id)}><kbd>{k + 1}</kbd>{o.label}</button>;
      })}
    </div>
  );
}

function answerFx(ok) { buzz(ok ? 10 : 45); sfx(ok ? 'win' : 'tap'); }

function Streak({ n }) { return n > 1 ? <span class="combo">{n} seri</span> : null; }

// ---------- 1. interest reader (video, two stages) ----------
function Interest() {
  const pool = gazeClips();
  const lastK = useRef([]);
  const [round, setRound] = useState(0);
  const [streak, setStreak] = useState(0);
  const q = useMemo(() => {
    const k = nextClip(getState(), pool.map((x) => x.k), lastK.current);
    const c = pool.find((x) => x.k === k) || pick(pool);
    lastK.current = [c.k, ...lastK.current].slice(0, 6);
    const others = shuffle(pool.filter((x) => LABELS[x.k][1] !== LABELS[c.k][1])).reduce((a, x) => (a.some((y) => LABELS[y.k][1] === LABELS[x.k][1]) || a.length >= 3 ? a : [...a, x]), []);
    return { c, cues: shuffle([c, ...others]).map((x) => ({ id: x.k, label: LABELS[x.k][1] })) };
  }, [round]);
  const [p1, setP1] = useState(null);
  const [p2, setP2] = useState(null);
  useEffect(() => { setP1(null); setP2(null); }, [round]);
  if (!pool.length) return <div class="empty">Henüz bakış klibi yok.</div>;
  const [cat, cue, why] = LABELS[q.c.k];
  const a1 = (id) => { const ok = id === q.c.k; setP1(id); answerFx(ok); logGaze('ipucu', ok); };
  const a2 = (id) => { const ok = id === cat; setP2(id); answerFx(ok); logGaze('ilgi', ok); recordClip(q.c.k, ok && p1 === q.c.k); setStreak((n) => (ok ? n + 1 : 0)); };
  const st = sourceStatus(q.c.c[0]);
  return (
    <div class="gz-ex">
      <div class="dr-top"><span class="mono small">Tur {round + 1}</span><Streak n={streak} /><span style={{ marginLeft: 'auto' }}><Score ex="ilgi" /></span></div>
      <Player clip={q.c} hideTitle />
      <p class="dr-q">1 · Gözlem: hangi hareketi görüyorsun?</p>
      <Opts opts={q.cues} right={q.c.k} picked={p1} onPick={a1} />
      {p1 != null && (
        <div class="reveal">
          <div class={`sr-head ${p1 === q.c.k ? 'ok' : 'no'}`}><span>{p1 === q.c.k ? 'Doğru gözlem' : 'Görünen'}</span><b>{cue}</b></div>
          <p class="dr-q">2 · Yorum: kaynak kitap bu kümeyi nasıl sınıflıyor?</p>
          <Opts opts={Object.entries(CATS).map(([k, v]) => ({ id: k, label: `${v.ic} ${v.name}` }))} right={cat} picked={p2} onPick={a2} />
          {p2 != null && (
            <div class="reveal">
              <p class="small rv-card"><span class={`claim ${st.k}`}>{st.label}</span><b>{CATS[cat].short}.</b> {why}</p>
              {q.c.c[0] && <Src id={q.c.c[0]} />}
              <p class="small muted">{st.note}</p>
              <details class="small"><summary>Gerçek hayatta yorumlamadan önce</summary><ul>{CONTEXT_CHECK.map((x) => <li>{x}</li>)}</ul></details>
              <button class="btn primary block" data-primary onClick={() => setRound(round + 1)}>Sonraki klip</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ---------- 2. gaze direction (NLP map + mirror) ----------
function Direction() {
  const [round, setRound] = useState(0);
  const [mode, setMode] = useState('anlam');
  const q = useMemo(() => {
    const d = pick(DIRS);
    if (mode === 'anlam') return { d, opts: shuffle(DIRS).slice(0, 6).map((x) => ({ id: x.id, label: x.m })).filter((o, i, a) => a.findIndex((y) => y.label === o.label) === i) };
    return { d };
  }, [round, mode]);
  const [look, setLook] = useState([0, 0]);
  const [p, setP] = useState(null);
  useEffect(() => {
    setP(null); setLook([0, 0]);
    // viewer sees the mirror image: the person's right is our left
    const t = setTimeout(() => setLook([-q.d.dx, q.d.dy]), 600);
    const t2 = mode === 'anlam' ? setTimeout(() => setLook([0, 0]), 2600) : null;
    return () => { clearTimeout(t); t2 && clearTimeout(t2); };
  }, [round, mode]);
  const answer = (id) => { const ok = id === q.d.id || (mode === 'anlam' && DIRS.find((x) => x.id === id).m === q.d.m); setP(id); answerFx(ok); logGaze('yon', ok); };
  const grid = [['ul', 'u', 'ur'], ['l', 'c', 'r'], ['dl', 'd', 'dr']];
  // grid cells are in viewer space; map back to the person's own direction
  const fromViewer = { ul: 'ur', ur: 'ul', l: 'r', r: 'l', dl: 'dr', dr: 'dl' };
  return (
    <div class="gz-ex">
      <div class="chip-row">
        <button class={`chip ${mode === 'anlam' ? 'on' : ''}`} onClick={() => { setMode('anlam'); setRound(round + 1); }}>Yönün anlamı</button>
        <button class={`chip ${mode === 'ayna' ? 'on' : ''}`} onClick={() => { setMode('ayna'); setRound(round + 1); }}>Ayna (karşıdan görüş)</button>
        <span style={{ marginLeft: 'auto' }}><Score ex="yon" /></span>
      </div>
      <div class="eyes-stage"><Eyes look={mode === 'ayna' ? [0, 0] : look} pupil={5} /></div>
      {mode === 'anlam' ? (
        <>
          <p class="dr-q">Gözleri kısa bir an nereye gitti? Klasik NLP şemasına göre bu ne demek?</p>
          <button class="btn ghost sm" onClick={() => { setLook([0, 0]); setTimeout(() => setLook([-q.d.dx, q.d.dy]), 300); setTimeout(() => setLook([0, 0]), 2000); }}>Tekrar göster</button>
          <Opts opts={q.opts} right={q.d.id} picked={p} onPick={answer} />
        </>
      ) : (
        <>
          <p class="dr-q">Kişi <b>{q.d.own}</b>na baktı. Karşısında oturan sen bunu nerede görürsün?</p>
          <div class="dir-grid">
            {grid.flat().map((g) => {
              const own = fromViewer[g];
              const st = p != null && own ? (own === q.d.id ? 'ok' : own === p ? 'no' : '') : '';
              return <button class={`dg ${own ? '' : 'off'} ${st}`} disabled={!own || p != null} onClick={() => answer(own)}>{own ? '●' : ''}</button>;
            })}
          </div>
        </>
      )}
      {p != null && (
        <div class="reveal">
          <div class={`sr-head ${p === q.d.id || (mode === 'anlam' && DIRS.find((x) => x.id === p).m === q.d.m) ? 'ok' : 'no'}`}><span>Cevap</span><b>{q.d.own}: {q.d.m}</b></div>
          <Src id={q.d.card} />
          <p class="small rv-card warn"><b>Dikkat:</b> Wiseman ve ark. (2012) üç çalışmada göz yönünün yalanı göstermediğini buldu. Bu şemayı hüküm için değil, kişinin kendi alışkanlığını (baz çizgisi) öğrenip sapmaları fark etmek için kullan.</p>
          <button class="btn primary block" data-primary onClick={() => setRound(round + 1)}>Sonraki</button>
        </div>
      )}
    </div>
  );
}

// ---------- 3. baseline deviation (Hughes' Eye Home) ----------
const HOMES = [[1, -1], [-1, -1], [1, 0], [-1, 0], [1, 1], [-1, 1]];
const QS = ['Dün akşam ne yedin?', 'Hangi okula gittin?', 'Bu sabah işe nasıl geldin?', 'Ehliyetini ne zaman aldın?', 'Geçen hafta sonu ne yaptın?', 'İlk telefonun neydi?'];
const EMO = ['Kaybettiğin birini anlatır mısın?', 'Ayrılığın nasıl olmuştu?', 'Hayatının en zor günü hangisiydi?'];
function Baseline() {
  const [round, setRound] = useState(0);
  const q = useMemo(() => {
    const home = pick(HOMES);
    const kind = pick(['same', 'dev', 'emo']);
    let last = home;
    if (kind === 'dev') last = pick(HOMES.filter((h) => h[0] !== home[0] || h[1] !== home[1]));
    if (kind === 'emo') last = [pick([-1, 1]) * 0.4, 1];
    return { home, last, kind, qs: shuffle(QS).slice(0, 3), lastQ: kind === 'emo' ? pick(EMO) : pick(['Peki o gece saat kaçta eve döndün?', 'Toplantıda tam olarak kim vardı?', 'Parayı kime verdin?']) };
  }, [round]);
  const [step, setStep] = useState(0);
  const [look, setLook] = useState([0, 0]);
  const [p, setP] = useState(null);
  useEffect(() => { setStep(0); setP(null); setLook([0, 0]); }, [round]);
  useEffect(() => {
    if (step > 3) return;
    const target = step < 3 ? q.home : q.last;
    const t1 = setTimeout(() => setLook(target), 900);
    const t2 = setTimeout(() => setLook([0, 0]), 2400);
    const t3 = setTimeout(() => setStep(step + 1), 3000);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, [step, round]);
  const right = q.kind === 'dev' ? 'dev' : q.kind === 'emo' ? 'emo' : 'same';
  const answer = (id) => { const ok = id === right; setP(id); answerFx(ok); logGaze('baz', ok); };
  const curQ = step < 3 ? q.qs[step] : q.lastQ;
  return (
    <div class="gz-ex">
      <div class="dr-top"><span class="mono small">Soru {Math.min(step + 1, 4)} / 4</span><span style={{ marginLeft: 'auto' }}><Score ex="baz" /></span></div>
      <div class="eyes-stage"><Eyes look={look} pupil={5} mouth={step >= 3 && q.kind === 'emo' ? 'tight' : 'flat'} /></div>
      <p class="dr-q mono">“{curQ}”</p>
      <p class="small muted">İlk üç sıradan soruda gözlerin nereye gittiğini aklında tut: bu kişinin Göz Evi. Dördüncüde ne değişiyor?</p>
      {step >= 4 && (
        <>
          <Opts opts={[{ id: 'same', label: 'Sapma yok — her zamanki yöne gitti' }, { id: 'dev', label: 'Sapma var — Göz Evi dışına çıktı' }, { id: 'emo', label: 'Aşağı baktı ama konu duygusal — sapma sayılmaz' }]} right={right} picked={p} onPick={answer} />
          {p != null && (
            <div class="reveal">
              <div class={`sr-head ${p === right ? 'ok' : 'no'}`}><span>Cevap</span><b>{right === 'same' ? 'Sapma yok' : right === 'dev' ? 'Sapma var' : 'Duygusal konu: aşağı bakış normal'}</b></div>
              <Src id={right === 'emo' ? '6mx-a-108' : right === 'dev' ? '6mx-a-105' : '6mx-a-102'} />
              <Src id="nlp-010" />
              <button class="btn primary block" data-primary onClick={() => setRound(round + 1)}>Yeni kişi</button>
            </div>
          )}
        </>
      )}
      {step < 4 && <button class="btn ghost sm" onClick={() => setRound(round + 1)}>Baştan</button>}
    </div>
  );
}

// ---------- 4. pupils ----------
function Pupils() {
  const [round, setRound] = useState(0);
  const q = useMemo(() => {
    const kind = pick(['ilgi', 'isik', 'daral', 'yok', 'parlak']);
    const base = { pupil: 4.6, light: 0.55 };
    const after = { ilgi: { pupil: 7.6, light: 0.55 }, isik: { pupil: 7.6, light: 0.12 }, daral: { pupil: 2.7, light: 0.55 }, yok: { pupil: 4.7, light: 0.55 }, parlak: { pupil: 2.6, light: 1 } }[kind];
    const right = kind === 'parlak' ? 'isik' : kind;
    return { base, after, right, kind };
  }, [round]);
  const [phase, setPhase] = useState(0);
  const [p, setP] = useState(null);
  useEffect(() => { setPhase(0); setP(null); const t = setTimeout(() => setPhase(1), 2200); return () => clearTimeout(t); }, [round]);
  const cur = phase ? q.after : q.base;
  const answer = (id) => { const ok = id === q.right; setP(id); answerFx(ok); logGaze('pupil', ok); };
  const why = { ilgi: 'pease-223', isik: q.kind === 'parlak' ? '6mx-a-118' : 'pease-225', daral: '6mx-a-115', yok: '6mx-a-113' }[q.right];
  return (
    <div class="gz-ex">
      <div class="dr-top"><span class="mono small">{phase ? 'Sonra' : 'Önce'}</span><span class="mono small muted">Ortam ışığı: {cur.light > 0.8 ? 'parlak' : cur.light < 0.25 ? 'loş' : 'normal'}</span><span style={{ marginLeft: 'auto' }}><Score ex="pupil" /></span></div>
      <div class="eyes-stage"><Eyes look={[0, 0]} pupil={cur.pupil} light={cur.light} faceOn={false} size={320} /></div>
      <p class="dr-q">Seni gördüğü anda gözbebeklerinde ne oldu?</p>
      <button class="btn ghost sm" onClick={() => { setPhase(0); setTimeout(() => setPhase(1), 1600); }}>Tekrar göster</button>
      {phase === 1 && <Opts opts={[{ id: 'ilgi', label: 'Büyüdü, ışık aynı — heyecan/hoşlanma olabilir' }, { id: 'isik', label: 'Işık değişti — gözbebeğine bakma' }, { id: 'daral', label: 'Küçüldü, ışık aynı — hoşnutsuzluk olabilir' }, { id: 'yok', label: 'Belirgin değişim yok' }]} right={q.right} picked={p} onPick={answer} />}
      {p != null && (
        <div class="reveal">
          <Src id={why} />
          <p class="small muted">Gözbebeği gerçekte saniyeler içinde ve milimetrik değişir; bu yüzden en iyi, yakın mesafede ve sabit ışıkta okunur.</p>
          <button class="btn primary block" data-primary onClick={() => setRound(round + 1)}>Sonraki</button>
        </div>
      )}
    </div>
  );
}

// ---------- 5. eye-contact ratio ----------
function Ratio() {
  const [round, setRound] = useState(0);
  const q = useMemo(() => {
    const band = pick(['az', 'orta', 'cok', 'cok']);
    const frac = band === 'az' ? 0.15 + Math.random() * 0.13 : band === 'orta' ? 0.4 + Math.random() * 0.2 : 0.75 + Math.random() * 0.15;
    const hostile = band === 'cok' && Math.random() < 0.45;
    const segs = []; let on = 0; const N = 12;
    const k = Math.round(frac * N);
    const idx = shuffle([...Array(N).keys()]).slice(0, k);
    for (let i = 0; i < N; i++) segs.push(idx.includes(i));
    return { band, frac: k / N, hostile, segs };
  }, [round]);
  const [t, setT] = useState(-1);
  const [p1, setP1] = useState(null), [p2, setP2] = useState(null);
  useEffect(() => { setT(-1); setP1(null); setP2(null); let i = 0; const id = setInterval(() => { setT(i); i++; if (i > q.segs.length) clearInterval(id); }, 750); return () => clearInterval(id); }, [round]);
  const looking = t >= 0 && t < q.segs.length && q.segs[t];
  const awayDir = useMemo(() => q.segs.map(() => pick([[0.9, 0.3], [-0.9, 0.4], [0.3, 1], [-0.5, 1]])), [round]);
  const done = t >= q.segs.length;
  const a1 = (id) => { const ok = id === q.band; setP1(id); answerFx(ok); logGaze('oran', ok); };
  const a2 = (id) => { const ok = id === (q.hostile ? 'saldiri' : 'cekim'); setP2(id); answerFx(ok); logGaze('oran2', ok); };
  return (
    <div class="gz-ex">
      <div class="dr-top"><span class="mono small">{done ? 'Bitti' : `${Math.max(0, t + 1)} / ${q.segs.length}`}</span><span style={{ marginLeft: 'auto' }}><Score ex="oran" /></span></div>
      <div class="eyes-stage"><Eyes look={looking ? [0, 0] : t >= 0 && !done ? awayDir[t] : [0, 0]} pupil={q.band === 'cok' ? (q.hostile ? 3 : 7) : 5} lid={q.hostile ? 0.45 : 0} brow={q.hostile ? -1 : q.band === 'cok' ? 0.6 : 0} mouth={q.hostile ? 'tight' : q.band === 'cok' ? 'half' : 'flat'} /></div>
      <div class="ratio-strip">{q.segs.map((s, i) => <i class={i <= t ? (s ? 'on' : 'off') : ''} />)}</div>
      <p class="dr-q">Konuşma boyunca sana ne kadar baktı?</p>
      {done && <Opts opts={[{ id: 'az', label: 'Sürenin üçte birinden az' }, { id: 'orta', label: 'Üçte bir ile üçte iki arası' }, { id: 'cok', label: 'Üçte ikiden fazla' }]} right={q.band} picked={p1} onPick={a1} />}
      {p1 != null && q.band === 'cok' && (
        <div class="reveal">
          <p class="dr-q">Uzun bakış iki anlama gelebilir. Yüz ve gözbebeği ne diyor?</p>
          <Opts opts={[{ id: 'cekim', label: 'Çekim: yumuşak yüz, büyük gözbebeği' }, { id: 'saldiri', label: 'Meydan okuma: kısık göz, küçük gözbebeği' }]} right={q.hostile ? 'saldiri' : 'cekim'} picked={p2} onPick={a2} />
        </div>
      )}
      {p1 != null && (q.band !== 'cok' || p2 != null) && (
        <div class="reveal">
          <div class="sr-head ok"><span>Gerçek oran</span><b>%{Math.round(q.frac * 100)}</b></div>
          <Src id={q.band === 'az' ? 'pease-230' : q.band === 'cok' ? 'pease-231' : '6mx-a-084'} />
          <button class="btn primary block" data-primary onClick={() => setRound(round + 1)}>Sonraki</button>
        </div>
      )}
    </div>
  );
}

// ---------- 6. blink counter (Hughes: 15 s × 4) ----------
function Blink() {
  const [round, setRound] = useState(0);
  const q = useMemo(() => {
    const kind = pick(['yavas', 'normal', 'hizli']);
    const n = kind === 'yavas' ? 1 : kind === 'normal' ? 2 + Math.floor(Math.random() * 3) : 10 + Math.floor(Math.random() * 7);
    const times = [...Array(n)].map(() => 500 + Math.random() * 14000).sort((a, b) => a - b);
    return { kind, n, times };
  }, [round]);
  const [run, setRun] = useState(false);
  const [blink, setBlink] = useState(false);
  const [taps, setTaps] = useState(0);
  const [done, setDone] = useState(false);
  const [p, setP] = useState(null);
  useEffect(() => { setRun(false); setDone(false); setTaps(0); setP(null); }, [round]);
  useEffect(() => {
    if (!run) return;
    const ids = q.times.map((ms) => setTimeout(() => { setBlink(true); setTimeout(() => setBlink(false), 140); }, ms));
    ids.push(setTimeout(() => { setRun(false); setDone(true); }, 15200));
    return () => ids.forEach(clearTimeout);
  }, [run]);
  const answer = (id) => { const ok = id === q.kind; setP(id); answerFx(ok); logGaze('kirpma', ok); };
  return (
    <div class="gz-ex">
      <div class="dr-top"><span class="mono small">15 saniye</span><span style={{ marginLeft: 'auto' }}><Score ex="kirpma" /></span></div>
      <div class="eyes-stage"><Eyes look={[0, 0]} blink={blink} pupil={q.kind === 'yavas' ? 6.5 : 5} mouth={q.kind === 'yavas' ? 'half' : q.kind === 'hizli' ? 'tight' : 'flat'} /></div>
      {!run && !done && <button class="btn primary block" data-primary onClick={() => setRun(true)}>Başlat — her kırpmada dokun</button>}
      {run && <button class="btn ghost block tapper" onClick={() => { setTaps(taps + 1); buzz(8); }}>Kırptı! <b class="mono">{taps}</b></button>}
      {done && (
        <>
          <p class="dr-q">Saydığın: {taps} × 4 = dakikada ~{taps * 4}. Bu kırpma hızı ne söylüyor?</p>
          <Opts opts={[{ id: 'yavas', label: 'Çok yavaş — sohbete kapılmış, ilgili' }, { id: 'normal', label: 'Normal aralık' }, { id: 'hizli', label: 'Hızlı — stres ya da rahatsızlık' }]} right={q.kind} picked={p} onPick={answer} />
        </>
      )}
      {p != null && (
        <div class="reveal">
          <div class={`sr-head ${p === q.kind ? 'ok' : 'no'}`}><span>Gerçek</span><b>{q.n} kırpma → dakikada ~{q.n * 4}{taps !== q.n ? ` (sen ${taps} saydın)` : ' — tam saydın'}</b></div>
          <Src id="6mx-a-089" />
          <Src id={q.kind === 'yavas' ? '6mx-a-087' : q.kind === 'hizli' ? '6mx-a-091' : '6mx-a-085'} />
          <button class="btn primary block" data-primary onClick={() => setRound(round + 1)}>Sonraki</button>
        </div>
      )}
    </div>
  );
}


// ---------- 7. NLP directions on real video ----------
const NOPTS = ['vr', 'vc', 'up', 'ar', 'ac', 'k', 'ad', 'none', 'dev'];
function NlpQ({ c, onDone }) {
  const [d, cue, why, title] = NLPV[c.k];
  const [p1, setP1] = useState(null), [p2, setP2] = useState(null);
  useEffect(() => { setP1(null); setP2(null); }, [c.k]);
  const meanOpts = useMemo(() => shuffle([d, ...shuffle(NOPTS.filter((x) => x !== d && NDIR[x].m !== NDIR[d].m)).slice(0, 3)]).map((x) => ({ id: x, label: NDIR[x].m })), [c.k]);
  const a1 = (id) => { const ok = id === d; setP1(id); answerFx(ok); logGaze('nlpv', ok); };
  const a2 = (id) => { const ok = id === d; setP2(id); answerFx(ok); logGaze('nlpv2', ok); recordClip(c.k, ok && p1 === d); onDone && onDone(ok && p1 === d); };
  return (
    <>
      <Player clip={c} hideTitle />
      <p class="dr-q">1 · Gözleri ekranda nereye gitti?</p>
      <div class="dir-grid nlp">
        {[['vc', 'up', 'vr'], ['ac', 'none', 'ar'], ['k', 'dev', 'ad']].flat().map((x) => {
          const st = p1 != null ? (x === d ? 'ok' : x === p1 ? 'no' : '') : '';
          return <button class={`dg lbl ${st}`} disabled={p1 != null} onClick={() => a1(x)}>{x === 'none' ? 'sabit' : x === 'dev' ? 'sapma' : NDIR[x].view.replace('ekranda ', '')}</button>;
        })}
      </div>
      <p class="small muted">Karşıdan bakıyorsun: onun solu senin sağın. Orta = hiç kıpırdamadı, alt orta = her zamankinden farklı yöne saptı.</p>
      {p1 != null && (
        <div class="reveal">
          <div class={`sr-head ${p1 === d ? 'ok' : 'no'}`}><span>{p1 === d ? 'Doğru' : 'Cevap'}</span><b>{NDIR[d].view} → {NDIR[d].own}</b></div>
          <p class="dr-q">2 · Klasik şemaya göre bu ne?</p>
          <Opts opts={meanOpts} right={d} picked={p2} onPick={a2} />
          {p2 != null && (
            <div class="reveal">
              <p class="small rv-card"><b>{title}.</b> {cue}. {why}</p>
              <Src id={NDIR[d].card} />
              <p class="small rv-card warn"><b>Unutma:</b> Wiseman ve ark. (2012) göz yönünün yalanı göstermediğini buldu. Bunu okuma pratiği ve baz çizgisi için kullan, hüküm için değil.</p>
            </div>
          )}
        </div>
      )}
    </>
  );
}
function NlpVideo() {
  const pool = nlpClips();
  const lastK = useRef([]);
  const [round, setRound] = useState(0);
  const [done, setDone] = useState(false);
  const c = useMemo(() => { const k = nextClip(getState(), pool.map((x) => x.k), lastK.current); lastK.current = [k, ...lastK.current].slice(0, 4); return pool.find((x) => x.k === k); }, [round]);
  useEffect(() => setDone(false), [round]);
  if (!pool.length || !c) return <div class="empty">NLP klipleri hazırlanıyor — kuyruktan geldikçe burada açılacak.</div>;
  return (
    <div class="gz-ex">
      <div class="dr-top"><span class="mono small">Tur {round + 1}</span><span style={{ marginLeft: 'auto' }}><Score ex="nlpv" /></span></div>
      <NlpQ c={c} onDone={() => setDone(true)} />
      {done && <button class="btn primary block" data-primary onClick={() => setRound(round + 1)}>Sonraki klip</button>}
    </div>
  );
}

// ---------- 8. Pease gaze types on video ----------
function TypeQ({ it, onDone }) {
  const [p, setP] = useState(null);
  useEffect(() => setP(null), [it.c.k]);
  const types = Object.keys(GTYPES);
  const opts = useMemo(() => shuffle([it.t, ...shuffle(types.filter((x) => x !== it.t)).slice(0, 3)]).map((x) => ({ id: x, label: GTYPES[x].name })), [it.c.k]);
  const lab = LABELS[it.c.k];
  const answer = (id) => { const ok = id === it.t; setP(id); answerFx(ok); logGaze('tur', ok); recordClip(it.c.k, ok); onDone && onDone(ok); };
  return (
    <>
      <Player clip={it.c} hideTitle />
      <p class="dr-q">Bu hangi bakış türü?</p>
      <Opts opts={opts} right={it.t} picked={p} onPick={answer} />
      {p != null && (
        <div class="reveal">
          <div class={`sr-head ${p === it.t ? 'ok' : 'no'}`}><span>Cevap</span><b>{GTYPES[it.t].name}</b></div>
          {lab && <p class="small rv-card"><b>{lab[1]}.</b> {lab[2]}</p>}
          <Src id={GTYPES[it.t].card} />
          {it.t === 'yan' && <Src id="etkili-130" />}
        </div>
      )}
    </>
  );
}
function Types() {
  const pool = typeClips();
  const lastK = useRef([]);
  const [round, setRound] = useState(0);
  const [done, setDone] = useState(false);
  useEffect(() => setDone(false), [round]);
  const it = useMemo(() => { const k = nextClip(getState(), pool.map((x) => x.c.k), lastK.current); lastK.current = [k, ...lastK.current].slice(0, 4); return pool.find((x) => x.c.k === k); }, [round]);
  if (!it) return <div class="empty">Henüz klip yok.</div>;
  return (
    <div class="gz-ex">
      <div class="dr-top"><span class="mono small">Tur {round + 1}</span><span style={{ marginLeft: 'auto' }}><Score ex="tur" /></span></div>
      <TypeQ it={it} onDone={() => setDone(true)} />
      {done && <button class="btn primary block" data-primary onClick={() => setRound(round + 1)}>Sonraki</button>}
    </div>
  );
}

// ---------- 9. same move, opposite meaning (two clips) ----------
function Pairs() {
  const by = useMemo(() => Object.fromEntries(gazeClips().map((c) => [c.k, c])), []);
  const pool = PAIRS.filter((x) => by[x.a] && by[x.b]);
  const [round, setRound] = useState(0);
  const q = useMemo(() => { const x = pick(pool) || null; if (!x) return null; const flip = Math.random() < 0.5; return { ...x, L: by[flip ? x.b : x.a], R: by[flip ? x.a : x.b], right: flip ? 'R' : 'L' }; }, [round]);
  const [p, setP] = useState(null);
  useEffect(() => setP(null), [round]);
  if (!q) return <div class="empty">Çift klipler kuyruktan geldikçe açılacak.</div>;
  const answer = (id) => { const ok = id === q.right; setP(id); answerFx(ok); logGaze('cift', ok); recordClip(q.a, ok); };
  const side = (id, c) => {
    const l = LABELS[c.k];
    return (
      <div class={`pair-col ${p != null ? (id === q.right ? 'ok' : id === p ? 'no' : '') : ''}`}>
        <Player clip={c} hideTitle />
        <button class="btn ghost block" disabled={p != null} onClick={() => answer(id)}>{id === 'L' ? 'Soldaki' : 'Sağdaki'}</button>
        {p != null && <p class="small"><span style={{ color: CATS[l[0]].col }}>{CATS[l[0]].ic} {CATS[l[0]].short}</span> · {l[1]}</p>}
      </div>
    );
  };
  return (
    <div class="gz-ex">
      <div class="dr-top"><span class="mono small">Tur {round + 1}</span><span style={{ marginLeft: 'auto' }}><Score ex="cift" /></span></div>
      <p class="dr-q">{q.q} <span class="small muted">(kaynak kitaba göre)</span></p>
      <div class="gz-pair">{side('L', q.L)}{side('R', q.R)}</div>
      {p != null && (
        <div class="reveal">
          <p class="small rv-card">{LABELS[q.a][2]}</p>
          <Src id={q.card} />
          <p class="small muted">Hareket aynı, anlamı yüzün geri kalanı belirler: kaşlar, ağız köşeleri, gözbebeği ve kırpma.</p>
          <button class="btn primary block" data-primary onClick={() => setRound(round + 1)}>Sonraki çift</button>
        </div>
      )}
    </div>
  );
}

// ---------- 10. courtship stages: where is she? ----------
const STAGE_CLIPS = { 0: ['gz2-bar-sequence', 'gz2-look-check-back', 'gz2-hold-drop-down', 'gz-lookback'], 1: ['gz2-eye-smile', 'gz2-wink-smile', 'gz2-closed-eyes-laugh'], 2: ['gz2-preen-look', 'gz2-hair-touch-gaze', 'gz-mutual-hold'] };
function Stages() {
  const by = useMemo(() => Object.fromEntries(gazeClips().map((c) => [c.k, c])), []);
  const pool = Object.entries(STAGE_CLIPS).flatMap(([st, ks]) => ks.filter((k) => by[k]).map((k) => ({ st: +st, c: by[k] })));
  const [round, setRound] = useState(0);
  const it = useMemo(() => pick(pool), [round]);
  const [p, setP] = useState(null);
  useEffect(() => setP(null), [round]);
  if (!it) return <div class="empty">Henüz klip yok.</div>;
  const answer = (id) => { const ok = id === it.st; setP(id); answerFx(ok); logGaze('asama', ok); recordClip(it.c.k, ok); };
  return (
    <div class="gz-ex">
      <div class="dr-top"><span class="mono small">Tur {round + 1}</span><span style={{ marginLeft: 'auto' }}><Score ex="asama" /></span></div>
      <Player clip={it.c} hideTitle />
      <p class="dr-q">Cezbetmenin beş aşamasından hangisini görüyorsun?</p>
      <Opts opts={STAGES.map((t, i) => ({ id: i, label: `${i + 1}. ${t}` }))} right={it.st} picked={p} onPick={answer} />
      {p != null && (
        <div class="reveal">
          <div class={`sr-head ${p === it.st ? 'ok' : 'no'}`}><span>Cevap</span><b>{it.st + 1}. {STAGES[it.st]}</b></div>
          <p class="small rv-card"><b>{LABELS[it.c.k][1]}.</b> {LABELS[it.c.k][2]}</p>
          <Src id="etkili-212" />
          {it.st === 0 && <Src id="etkili-213" />}
          <button class="btn primary block" data-primary onClick={() => setRound(round + 1)}>Sonraki</button>
        </div>
      )}
    </div>
  );
}

// ---------- 11. mixed exam with spaced repetition until mastery ----------
const EXAM_N = 15;
function Exam() {
  const s = useStore();
  const ilgi = gazeClips(), nlp = nlpClips(), types = typeClips();
  const all = [...ilgi.map((c) => c.k), ...nlp.map((c) => c.k)];
  const [i, setI] = useState(0);
  const [res, setRes] = useState([]);
  const [answered, setAnswered] = useState(false);
  const [retry, setRetry] = useState(null);
  const seen = useRef([]);
  const q = useMemo(() => {
    if (i >= EXAM_N) return null;
    const st = getState();
    let k = retry && retry.length ? retry[i % retry.length] : nextClip(st, all, seen.current);
    seen.current = [k, ...seen.current].slice(0, 10);
    if (NLPV[k]) return { kind: 'nlp', c: nlp.find((x) => x.k === k) };
    const t = types.find((x) => x.c.k === k);
    if (t && Math.random() < 0.5) return { kind: 'tur', it: t };
    return { kind: 'ilgi', c: ilgi.find((x) => x.k === k) };
  }, [i, retry]);
  const [p, setP] = useState(null);
  useEffect(() => { setP(null); setAnswered(false); }, [i, retry]);
  const done = (ok) => { setAnswered(true); setRes((r) => [...r, { k: q.c ? q.c.k : q.it.c.k, ok, kind: q.kind }]); };
  const ms = mastery(s, all);
  useEffect(() => { if (!q && res.filter((r) => r.ok).length >= EXAM_N - 1) confetti(); }, [q]);
  if (!q) {
    const ok = res.filter((r) => r.ok).length;
    const wrong = [...new Set(res.filter((r) => !r.ok).map((r) => r.k))];
    return (
      <div class="gz-ex">
        <section class="dossier"><span class="stamp">SINAV</span>
          <div class="kpis"><div><b>{ok}/{res.length}</b><span>Doğru</span></div><div><b>{ms.m}/{ms.n}</b><span>Ustalaşılan klip</span></div></div>
          {['ilgi', 'tur', 'nlp'].map((kd) => { const l = res.filter((r) => r.kind === kd); return l.length ? <p class="small">{kd === 'ilgi' ? 'İlgi okuma' : kd === 'tur' ? 'Bakış türü' : 'NLP yön'}: {l.filter((r) => r.ok).length}/{l.length}</p> : null; })}
          <p class="small muted">Bir klip arka arkaya üç kez (10 dk, 1 gün, 3 gün arayla) doğru bilinince ustalaşılmış sayılır. Yanlış bilinen klip bir dakika sonra tekrar gelir.</p>
        </section>
        {wrong.length > 0 && <button class="btn primary block" data-primary onClick={() => { setRes([]); setRetry(shuffle(wrong)); setI(0); }}>Yanlışları tekrar et ({wrong.length})</button>}
        <button class="btn ghost block" onClick={() => { setRes([]); setRetry(null); setI(0); }}>Yeni sınav</button>
      </div>
    );
  }
  const a = (id) => { const ok = id === LABELS[q.c.k][0]; setP(id); answerFx(ok); logGaze('sinav', ok); recordClip(q.c.k, ok); done(ok); };
  return (
    <div class="gz-ex">
      <div class="dr-top"><span class="mono small">Soru {i + 1} / {EXAM_N}</span><span class="mono small muted">{res.filter((r) => r.ok).length} doğru</span><span style={{ marginLeft: 'auto' }} class="mono small">Ustalık {ms.m}/{ms.n}</span></div>
      <div class="ratio-strip">{[...Array(EXAM_N)].map((_, j) => <i class={j < res.length ? (res[j].ok ? 'on' : 'off') : ''} />)}</div>
      {q.kind === 'nlp' && <NlpQ c={q.c} onDone={done} />}
      {q.kind === 'tur' && <TypeQ it={q.it} onDone={done} />}
      {q.kind === 'ilgi' && (
        <>
          <Player clip={q.c} hideTitle />
          <p class="dr-q">Kaynak kitap bu kümeyi nasıl sınıflıyor?</p>
          <Opts opts={Object.entries(CATS).map(([k, v]) => ({ id: k, label: `${v.ic} ${v.name}` }))} right={LABELS[q.c.k][0]} picked={p} onPick={a} />
          {p != null && <div class="reveal"><p class="small rv-card"><span class={`claim ${sourceStatus(q.c.c[0]).k}`}>{sourceStatus(q.c.c[0]).label}</span><b>{LABELS[q.c.k][1]}.</b> {LABELS[q.c.k][2]}</p>{q.c.c[0] && <Src id={q.c.c[0]} />}</div>}
        </>
      )}
      {answered && <button class="btn primary block" data-primary onClick={() => setI(i + 1)}>{i + 1 >= EXAM_N ? 'Sonuç' : 'Sonraki'}</button>}
    </div>
  );
}

// ---------- face map ----------
function FaceMap() {
  const [z, setZ] = useState(ZONES[1]);
  return (
    <section class="dossier facemap">
      <div class="mono small muted">Gaze map · tap a zone</div>
      <svg viewBox="0 0 220 230" class="fm-svg">
        <ellipse class="fm-face" cx="110" cy="100" rx="70" ry="90" />
        <ellipse class="fm-eye" cx="84" cy="88" rx="12" ry="6" /><ellipse class="fm-eye" cx="136" cy="88" rx="12" ry="6" />
        <path class="fm-mouth" d="M92 140 Q110 150 128 140" fill="none" />
        <path class="fm-neck" d="M85 186 L82 230 M135 186 L138 230" />
        <polygon class={`fm-z mahrem ${z.id === 'mahrem' ? 'on' : ''}`} points="74,88 146,88 110,228" onClick={() => setZ(ZONES[2])} />
        <polygon class={`fm-z sosyal ${z.id === 'sosyal' ? 'on' : ''}`} points="78,90 142,90 110,146" onClick={() => setZ(ZONES[1])} />
        <polygon class={`fm-z is ${z.id === 'is' ? 'on' : ''}`} points="80,86 140,86 110,40" onClick={() => setZ(ZONES[0])} />
      </svg>
      <div class="chip-row">{ZONES.map((x) => <button class={`chip ${z.id === x.id ? 'on' : ''}`} onClick={() => setZ(x)}>{x.name}</button>)}</div>
      <div class="fm-info">
        <span class="chip" style={{ borderColor: CATS[z.cat].col, color: CATS[z.cat].col }}>{CATS[z.cat].ic} {CATS[z.cat].short}</span>
        <h3>{z.name}</h3>
        <p class="small muted mono">{z.area}</p>
        <p>{z.meaning}</p>
        <Src id={z.card} />
      </div>
    </section>
  );
}

const EXS = [
  { id: 'sinav', t: 'Mixed exam', d: '15 questions · interest + gaze type + NLP · mistakes come back until mastered', ic: '★', video: true },
  { id: 'cift', t: 'Same movement, opposite meaning', d: 'Two clips side by side: which is the interest signal according to the book? The rest of the face decides', ic: '⇄', video: true },
  { id: 'tur', t: 'Type of gaze (Pease)', d: 'Business, social, intimate, sideways, looking down, over the glasses, shutting out', ic: '△', video: true },
  { id: 'nlpv', t: 'NLP eye direction · video', d: 'On a real woman’s face: where do the eyes go, and what does the chart say?', ic: '↖', video: true },
  { id: 'asama', t: 'Courtship stage', d: 'Eye contact, smile, preening: which stage are you at?', ic: '❧', video: true },
  { id: 'ilgi', t: 'Observation → interpretation', d: 'Name the visible movement first, then see the book’s reading and its limits', ic: '♡', video: true },
  { id: 'oran', t: 'Eye-contact ratio', d: 'Under ⅓, ⅓–⅔, over ⅔ — and is a long gaze attraction or a challenge?', ic: '◐' },
  { id: 'pupil', t: 'Pupils', d: 'Is dilation interest, or the light? What does constriction say?', ic: '◉' },
  { id: 'kirpma', t: 'Blink counter', d: 'Count for 15 s, ×4: captivated or stressed?', ic: '◡' },
  { id: 'yon', t: 'Eye direction (NLP)', d: 'The classic meaning of each direction + the mirror view', ic: '↗' },
  { id: 'baz', t: 'Eye home and deviation', d: 'Learn the person’s habit first, then catch the deviation', ic: '⌂' },
];
const SCREENS = { sinav: Exam, cift: Pairs, tur: Types, nlpv: NlpVideo, asama: Stages, ilgi: Interest, oran: Ratio, pupil: Pupils, kirpma: Blink, yon: Direction, baz: Baseline };

export default function Gaze({ a }) {
  const s = useStore();
  if (a && SCREENS[a]) {
    const C = SCREENS[a]; const e = EXS.find((x) => x.id === a);
    return <div class="screen lab drill"><Header back title={e.t} kicker="Gaze lab" /><C /></div>;
  }
  const log = gz(s).log || [];
  const acc = log.length ? Math.round((log.filter((r) => r.ok).length / log.length) * 100) : null;
  const eyeCards = CARDS.filter((c) => c.topic === 'gozler').length + CARDS.filter((c) => c.topic === 'nlp').length;
  return (
    <div class="screen lab">
      <Header back title="Gaze" kicker="07 · Gaze & facial expression · observation first" />
      <section class="dossier">
        <span class="stamp">GAZE</span>
        <p class="br-text" style={{ fontSize: 17 }}>You practise reading gaze again and again with clips and live eye simulations. In every question you first name the visible movement, then see how the books (Pease, Effective Body Language, Hughes, NLP) interpret it and where that interpretation stands in research.</p>
        <p class="small muted"><span class="claim src">Source claim</span><span>the book’s interpretation</span> <span class="claim res">Research</span><span>a tested finding</span> <span class="claim weak">Not supported</span><span>a claim that failed in research.</span> <span>A single sign does not prove interest, a lie or an intention.</span></p>
        <div class="kpis"><div><b>{log.length}</b><span>Attempts</span></div><div><b>{acc == null ? '—' : acc + '%'}</b><span>Accuracy</span></div><div><b>{gazeClips().length + nlpClips().length}</b><span>Clips</span></div><div><b>{mastery(s, [...gazeClips(), ...nlpClips()].map((c) => c.k)).m}</b><span>Mastered</span></div><div><b>{eyeCards}</b><span>Cards</span></div></div>
      </section>
      <div class="gz-grid">
        {EXS.map((e) => (
          <button class="mission" onClick={() => go('/bakis/' + e.id)}>
            <span class="ms-ic">{e.ic}</span>
            <span class="ms-k mono">{e.video ? 'Video' : 'Simulation'}</span>
            <b>{e.t}</b>
            <small>{e.d}</small>
            <Score ex={e.id} />
          </button>
        ))}
      </div>
      <FaceMap />
      <button class="row-link" onClick={() => go('/okuma/study/gozler/all')}><span>Study the eye cards</span><small>Pease · Etkili · Hughes · Ekman</small><Icon name="chevron" size={18} /></button>
      <button class="row-link" onClick={() => go('/okuma/study/flort/all')}><span>Flirting and interest cards</span><small>Including Pandora’s Box</small><Icon name="chevron" size={18} /></button>
      <button class="row-link" onClick={() => go('/okuma/study/nlp/all')}><span>NLP eye-movement cards</span><small>with their scientific status</small><Icon name="chevron" size={18} /></button>
    </div>
  );
}
