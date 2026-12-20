import { ExerciseShell } from '../components/Shell.jsx';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useStore, update, getState } from '../store.js';
import { Card, Header, Icon, go, toast } from '../components/ui.jsx';
import { Missing, Corsi, Peripheral, OddOne, Targets, Stroop, Plate, Sequence, Witness } from './GymMore.jsx';
import { Cases, FaceNames, Emotions, Mirror, Shadow, Clock, NBack, GoNoGo, Count } from './GymPlus.jsx';
import { starsFor, bestStars, totalStars, registerDrills, starTargets } from '../game.js';
import { sfx, confetti } from '../components/fx.js';
import { CoachButton } from '../components/CoachSheet.jsx';

// ---------------------------------------------------------------- helpers
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const buzz = (ms = 12) => {
  try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {}
};

export const CATS = [
  ['attention', 'Attention & search'],
  ['speed', 'Speed of seeing'],
  ['memory', 'Memory for detail'],
  ['people', 'People & scenes'],
  ['judgment', 'Judgment'],
];

export const DRILLS = [
  { id: 'schulte', cat: 'attention', name: 'Schulte table', icon: '⊞', unit: 's', lower: true,
    blurb: 'Find the numbers in order as fast as you can. Trains wide, steady visual search.' },
  { id: 'odd', cat: 'attention', name: 'Odd one out', icon: '◇', unit: 's', lower: true, rounds: [5, 10, 15],
    blurb: 'A grid of identical characters hides one look-alike (E/F, b/d, 6/9…). Find it fast.' },
  { id: 'targets', cat: 'attention', name: 'Find every T', icon: 'T', unit: '%', lower: false, rounds: [3, 5, 8],
    blurb: 'Rotated Ts hide among rotated Ls. Tap every T without false taps.' },
  { id: 'stroop', cat: 'attention', name: 'Ink, not word', icon: 'Aa', unit: '', lower: false,
    blurb: 'Colour words printed in the wrong ink. Tap the ink colour. Trains overriding your first reading.' },
  { id: 'flash', cat: 'speed', name: 'Flash count', icon: '⁘', unit: '%', lower: false, rounds: [5, 10, 15],
    blurb: 'Dots appear for a split second. How many were there? Trains fast, accurate first impressions.' },
  { id: 'peripheral', cat: 'speed', name: 'Corner of the eye', icon: '◎', unit: '%', lower: false, rounds: [8, 12, 20],
    blurb: 'Keep your eyes on the centre; a shape flashes at the edge. Which was it? Trains peripheral awareness.' },
  { id: 'plate', cat: 'speed', name: 'Plate recall', icon: '▭', unit: '%', lower: false, rounds: [5, 8, 12],
    blurb: 'A licence plate flashes past. Type it back. Trains grabbing exact details in a glance.' },
  { id: 'kim', cat: 'memory', name: "Kim's Game", icon: '◫', unit: '%', lower: false,
    blurb: 'Study a tray of objects, then pick out exactly what was there. Trains deliberate memory for detail.' },
  { id: 'missing', cat: 'memory', name: "What's missing?", icon: '▢', unit: '%', lower: false, rounds: [3, 5, 8],
    blurb: 'Study a tray; it is shuffled and one object vanishes. Which one?' },
  { id: 'corsi', cat: 'memory', name: 'Position memory', icon: '⌗', unit: '', lower: false,
    blurb: 'Squares light up in order; repeat the sequence. It grows until you miss twice.' },
  { id: 'sequence', cat: 'memory', name: 'Sequence order', icon: '⋯', unit: '%', lower: false, rounds: [3, 5, 8],
    blurb: 'Objects appear one at a time. Put them back in the right order.' },
  { id: 'witness', cat: 'people', name: 'Witness', icon: '☺', unit: '%', lower: false, rounds: [2, 3, 5],
    blurb: 'Study a person for a few seconds, then answer questions about clothes, hands and what they carry.' },
  { id: 'change', cat: 'people', name: 'Spot the change', icon: '◐', unit: 's', lower: true, rounds: [3, 5, 8],
    blurb: 'Two versions of a scene flicker. One thing is different — find it. Trains noticing what changed.' },
  { id: 'mirror', cat: 'attention', name: 'Mirror or turn?', icon: '◩', unit: '%', lower: false, rounds: [8, 12, 20], isNew: true,
    blurb: 'Is the second shape the same one rotated, or its mirror image? Trains mental rotation.' },
  { id: 'gonogo', cat: 'attention', name: 'Go / No-go', icon: '●', unit: '%', lower: false, isNew: true,
    blurb: 'Tap fast on every circle — but never on a square. Trains impulse control.' },
  { id: 'shadow', cat: 'speed', name: 'Shadow match', icon: '◐', unit: '%', lower: false, rounds: [6, 8, 12], isNew: true,
    blurb: 'A silhouette appears. Which object casts it? Trains recognising things from outline alone.' },
  { id: 'clock', cat: 'speed', name: 'Clock glance', icon: '◷', unit: '%', lower: false, rounds: [6, 8, 12], isNew: true,
    blurb: 'An analogue clock flashes. What time was it? Trains reading a detail in one glance.' },
  { id: 'count', cat: 'speed', name: 'Quick count', icon: '#', unit: '%', lower: false, rounds: [4, 6, 10], isNew: true,
    blurb: 'A busy scene flashes. How many of one object were there? Trains fast, exact counting.' },
  { id: 'nback', cat: 'memory', name: 'N-back', icon: '⟲', unit: '%', lower: false, isNew: true,
    blurb: 'A square lights up each step. Tap Match when it is in the same place as N steps ago. Trains working memory.' },
  { id: 'faces', cat: 'people', name: 'Faces & names', icon: '☻', unit: '%', lower: false, rounds: [1, 2, 3], isNew: true,
    blurb: 'Meet a group of people, learn their names, then name each face. Trains remembering who is who.' },
  { id: 'emotions', cat: 'people', name: 'Emotion flash', icon: '☹', unit: '%', lower: false, rounds: [6, 10, 16], isNew: true,
    blurb: 'A face flashes with an expression. Which emotion? Trains reading expressions quickly.' },
  { id: 'cases', cat: 'judgment', name: 'Case files', icon: '🔍', unit: '%', lower: false, rounds: [3, 5, 8], isNew: true,
    blurb: 'Short mysteries in the Bell style. Pick the conclusion the clues support best, then read why.' },
  { id: 'estimate', cat: 'judgment', name: 'Estimation range', icon: '↔', unit: '%', lower: false, target: 80, rounds: [5, 10, 15],
    blurb: 'Glimpse a crowd of dots and give a range you are 80% sure contains the count. Trains calibrated judgment.' },
];

registerDrills(DRILLS);

// Three drills from different categories, fixed for the day.
export function workoutFor(dateStr) {
  let h = 0;
  for (const c of dateStr) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const cats = CATS.map((c) => c[0]);
  const chosenCats = [];
  while (chosenCats.length < 3) { const c = cats[h % cats.length]; h = (h * 1103515245 + 12345) >>> 0; if (!chosenCats.includes(c)) chosenCats.push(c); }
  return chosenCats.map((c) => { const inCat = DRILLS.filter((d) => d.cat === c); const d = inCat[h % inCat.length]; h = (h * 1103515245 + 12345) >>> 0; return d.id; });
}


function saveScore(id, score, extra = {}) {
  update((s) => {
    s.gym = s.gym || {};
    s.gym[id] = s.gym[id] || [];
    s.gym[id].push({ t: new Date().toISOString(), score: Math.round(score * 10) / 10, ...extra });
    if (s.gym[id].length > 200) s.gym[id] = s.gym[id].slice(-200);
  });
}

export function drillStats(s, d) {
  const h = ((s.gym || {})[d.id] || []).map((x) => x.score);
  if (!h.length) return { n: 0 };
  const best = d.target ? h.reduce((a, b) => (Math.abs(b - d.target) < Math.abs(a - d.target) ? b : a)) : d.lower ? Math.min(...h) : Math.max(...h);
  return { n: h.length, best, last: h[h.length - 1], hist: h.slice(-12) };
}

export function Spark({ data, w = 90, h = 26, lower }) {
  if (!data || data.length < 2) return null;
  const mn = Math.min(...data), mx = Math.max(...data);
  const y = (v) => (mx === mn ? h / 2 : h - 3 - ((v - mn) / (mx - mn)) * (h - 6));
  const x = (i) => 2 + (i * (w - 4)) / (data.length - 1);
  const good = lower ? data[data.length - 1] <= data[0] : data[data.length - 1] >= data[0];
  return (
    <svg width={w} height={h} class="spark">
      <path d={data.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join(' ')} fill="none" stroke={good ? 'var(--green)' : 'var(--brass)'} stroke-width="1.8" />
      <circle cx={x(data.length - 1)} cy={y(data[data.length - 1])} r="2.6" fill={good ? 'var(--green)' : 'var(--brass)'} />
    </svg>
  );
}

// ---------------------------------------------------------------- hub
// 11.0: skill families (display only; d.cat still drives workouts and stars)
export const FAMILIES = [
  ['search', 'Visual search', ['schulte', 'odd', 'targets']],
  ['attention', 'Visual attention', ['stroop', 'gonogo', 'mirror']],
  ['speed', 'Perceptual speed', ['flash', 'peripheral', 'plate', 'shadow', 'clock', 'count']],
  ['working', 'Working memory', ['nback', 'corsi', 'sequence']],
  ['detail', 'Detail retention', ['kim', 'missing']],
  ['people', 'People & scenes', ['witness', 'change', 'faces', 'emotions']],
  ['reason', 'Deductive reasoning', ['cases', 'estimate']],
];
export const familyOf = (id) => (FAMILIES.find((f) => f[2].includes(id)) || FAMILIES[0]);
// typical session length in minutes (estimate shown with ~)
export const MINS = { schulte: 2, odd: 2, targets: 3, stroop: 2, flash: 2, peripheral: 2, plate: 2, kim: 3, missing: 3, corsi: 3, sequence: 3, witness: 3, change: 3, mirror: 2, gonogo: 2, shadow: 2, clock: 2, count: 2, nback: 3, faces: 4, emotions: 2, cases: 5, estimate: 3 };

export default function Gym({ drill, workout }) {
  const s = useStore();
  if (drill) {
    const d = DRILLS.find((x) => x.id === drill);
    if (d) return <DrillShell key={d.id} d={d} workout={workout === 'w'} />;
  }
  const today = new Date().toISOString().slice(0, 10);
  const played = (d) => ((s.gym || {})[d.id] || []).some((x) => x.t.slice(0, 10) === today);
  const doneToday = DRILLS.filter(played).length;
  const wo = workoutFor(today).map((id) => DRILLS.find((d) => d.id === id));
  const woDone = wo.filter(played).length;
  const nextWo = wo.find((d) => !played(d)) || wo[0];
  const allStars = bestStars(s);
  const ss = (k, d) => { try { return sessionStorage.getItem(k) || d; } catch (e) { return d; } };
  const [fam, setFamRaw] = useState(() => ss('sg-gym-fam', 'all'));
  const [status, setStatusRaw] = useState(() => { const f = ss('bell-gym-filter', 'all'); return ['unplayed', 'stars', 'today', 'all'].includes(f) ? f : 'all'; });
  const [lvl, setLvlRaw] = useState(() => +ss('sg-gym-lvl', '0'));
  const [view, setViewRaw] = useState(() => { try { return localStorage.getItem('sg-gym-view') || 'grid'; } catch (e) { return 'grid'; } });
  const keep = (k, v) => { try { sessionStorage.setItem(k, String(v)); } catch (e) {} };
  const setFam = (v) => { setFamRaw(v); keep('sg-gym-fam', v); };
  const setStatus = (v) => { setStatusRaw(v); keep('bell-gym-filter', v); };
  const setLvl = (v) => { setLvlRaw(v); keep('sg-gym-lvl', v); };
  const setView = (v) => { setViewRaw(v); try { localStorage.setItem('sg-gym-view', v); } catch (e) {} };
  const stars = (d) => allStars[d.id] || [0, 0, 0];
  const shown = DRILLS.filter((d) => {
    if (fam !== 'all' && familyOf(d.id)[0] !== fam) return false;
    const n = ((s.gym || {})[d.id] || []).length;
    if (status === 'unplayed' && n) return false;
    if (status === 'today' && !played(d)) return false;
    if (status === 'stars' && (lvl ? stars(d)[lvl - 1] >= 3 : stars(d).reduce((a, x) => a + x, 0) >= 9)) return false;
    return true;
  });
  const groups = FAMILIES.map((f) => [f, shown.filter((d) => familyOf(d.id)[0] === f[0])]).filter(([, l]) => l.length);
  const levelName = ['Easy', 'Medium', 'Hard'];
  const card = (d) => {
    const st = drillStats(s, d);
    const b = stars(d);
    return (
      <article class={`gm-card fam-${familyOf(d.id)[0]} ${played(d) ? 'played' : ''}`}>
        <button class="gm-open" onClick={() => go(`/gym/${d.id}`)}>
          <span class="gm-ic" aria-hidden="true">{d.icon}</span>
          <span class="gm-txt">
            <span class="gm-name">{d.name}{d.isNew && !st.n && <span class="sg-badge info">new</span>}</span>
            <span class="gm-blurb">{d.blurb}</span>
            <span class="gm-meta">
              <span>{familyOf(d.id)[1]}</span><span>~{MINS[d.id] || 3} min</span>
              <span>{st.n ? `best ${st.best}${d.unit}` : 'Not played yet'}</span>{st.n > 0 && <span>last {st.last}{d.unit}</span>}
            </span>
          </span>
        </button>
        <span class="gm-lv" aria-label="Stars per level">
          {levelName.map((l, i) => <span title={`${l}: ${b[i]} of 3 stars`}><small>{l}</small><span class="gm-st">{'★'.repeat(b[i])}<i>{'★'.repeat(3 - b[i])}</i></span></span>)}
        </span>
        <button class="btn sm gm-start" onClick={() => go(`/gym/${d.id}`)}>Start</button>
      </article>
    );
  };
  return (
    <div class="screen gm">
      <Header kicker={`Observation gym · ${DRILLS.length} games`} title="Gym"
        actions={<>
          <button class="icon-btn" title="Random game" aria-label="Random game" onClick={() => go(`/gym/${DRILLS[Math.floor(Math.random() * DRILLS.length)].id}`)}><Icon name="shuffle" size={18} /></button>
          <button class="icon-btn" title="Trophies" aria-label="Trophies" onClick={() => go('/trophies')}><Icon name="trophy" size={18} /></button>
        </>} />

      <section class="wo-card gm-wo">
        <div class="wo-head">
          <div>
            <h3>Today's workout</h3>
            <span class="muted small">3 games, about 10 minutes · {doneToday} played today</span>
          </div>
          <span class="wo-count num">{woDone}/3</span>
        </div>
        <div class="wo-steps">
          {wo.map((d) => (
            <button class={`wo-step ${played(d) ? 'done' : d === nextWo && woDone < 3 ? 'next' : ''}`} onClick={() => go(`/gym/${d.id}/w`)}>
              <span class="ws-ic">{played(d) ? '✓' : d.icon}</span>
              <span class="ws-n">{d.name}</span>
            </button>
          ))}
        </div>
        <button class="btn primary block" data-primary onClick={() => go(`/gym/${nextWo.id}/w`)}>
          {woDone === 0 ? 'Start workout' : woDone < 3 ? `Continue (${woDone}/3)` : 'Workout done — play again'}
        </button>
      </section>

      <div class="gm-tools">
        <div class="gm-filters">
          <label><span>Skill</span><select value={fam} onChange={(e) => setFam(e.currentTarget.value)}><option value="all">All skills</option>{FAMILIES.map(([k, l]) => <option value={k}>{l}</option>)}</select></label>
          <label><span>Status</span><select value={status} onChange={(e) => setStatus(e.currentTarget.value)}><option value="all">All games</option><option value="unplayed">Not played</option><option value="today">Played today</option><option value="stars">Stars to win</option></select></label>
          <label><span>Difficulty</span><select value={lvl} onChange={(e) => setLvl(+e.currentTarget.value)} disabled={status !== 'stars'} title="Used with “Stars to win”"><option value={0}>Any level</option><option value={1}>Easy</option><option value={2}>Medium</option><option value={3}>Hard</option></select></label>
        </div>
        <div class="seg" role="group" aria-label="View">
          <button aria-pressed={view === 'grid'} onClick={() => setView('grid')} title="Grid view"><Icon name="grid" size={16} /> Grid</button>
          <button aria-pressed={view === 'list'} onClick={() => setView('list')} title="List view"><Icon name="list" size={16} /> List</button>
        </div>
      </div>
      <button class="star-total linkish" onClick={() => go('/trophies')}>★ {totalStars(s)} of {DRILLS.length * 9} stars</button>

      {groups.map(([f, l]) => (
        <section class="gm-fam" aria-labelledby={`gm-${f[0]}`}>
          <h2 id={`gm-${f[0]}`}>{f[1]} <span class="muted">· {l.length}</span></h2>
          <div class={view === 'list' ? 'gm-list' : 'gm-grid'}>{l.map(card)}</div>
        </section>
      ))}
      {!shown.length && <div class="sg-state"><b>No game matches these filters</b><span>Every game here has all its stars, or the filter is too narrow.</span><div class="row"><button class="btn sm" onClick={() => { setFam('all'); setStatus('all'); setLvl(0); }}>Clear filters</button></div></div>}
    </div>
  );
}

const OPT_KEY = 'bell-gym-opts';
function loadOpts() { try { return JSON.parse(localStorage.getItem(OPT_KEY) || '{}'); } catch (e) { return {}; } }
function saveOpts(o) { try { localStorage.setItem(OPT_KEY, JSON.stringify(o)); } catch (e) {} }

function DrillShell({ d, workout: woFlag }) {
  const s = useStore();
  const opts0 = loadOpts()[d.id] || {};
  const [phase, setPhase] = useState('intro');
  const [level, setLevelRaw] = useState(opts0.level || (getState().settings || {}).difficulty || 1); // 11.0: default from Settings → Training
  const [rounds, setRoundsRaw] = useState(opts0.rounds || (d.rounds ? d.rounds[1] : undefined));
  const setLevel = (v) => { setLevelRaw(v); const o = loadOpts(); o[d.id] = { ...(o[d.id] || {}), level: v }; saveOpts(o); };
  const setRounds = (v) => { setRoundsRaw(v); const o = loadOpts(); o[d.id] = { ...(o[d.id] || {}), rounds: v }; saveOpts(o); };
  const [result, setResult] = useState(null);
  const [runKey, setRunKey] = useState(0);
  const st = drillStats(s, d);
  const finish = (score, extra, summary) => {
    saveScore(d.id, score, { level, rounds, ...extra });
    const stars = starsFor(d.id, score, level);
    const isPB = st.n > 0 && (d.target ? Math.abs(score - d.target) < Math.abs(st.best - d.target) : d.lower ? score < st.best : score > st.best);
    const newStar = stars > bs[level - 1];
    setResult({ score: Math.round(score * 10) / 10, summary, prevBest: st.best, n: st.n, stars, isPB, newStar, xp: 5 + 2 * stars });
    setPhase('result');
    sfx(stars === 3 || isPB ? 'fanfare' : stars ? 'win' : 'tap');
    if (stars === 3 || isPB) setTimeout(() => confetti(), 150);
  };
  const Game = { schulte: Schulte, flash: Flash, kim: Kim, change: Change, estimate: Estimate, missing: Missing, corsi: Corsi,
    peripheral: Peripheral, odd: OddOne, targets: Targets, stroop: Stroop, plate: Plate, sequence: Sequence, witness: Witness,
    cases: Cases, faces: FaceNames, emotions: Emotions, mirror: Mirror, shadow: Shadow, clock: Clock, nback: NBack, gonogo: GoNoGo, count: Count }[d.id];
  const bs = (bestStars(s)[d.id]) || [0, 0, 0];
  const today = new Date().toISOString().slice(0, 10);
  const wo = workoutFor(today);
  const workout = woFlag && wo.includes(d.id);
  const woNext = workout ? wo[wo.indexOf(d.id) + 1] : null;
  const levels = ['Easy', 'Medium', 'Hard'];
  return (
    <div class={`screen drill-screen phase-${phase}`}>
      <Header back kicker={phase === 'play' ? `${d.name} · ${levels[level - 1]}` : 'Gym'} title={phase === 'play' ? '' : d.name} />
      {phase === 'intro' && (
        <Card>
          <div class="gym-big-ic">{d.icon}</div>
          <p>{d.blurb}</p>
          <details class="howto"><summary>How to play</summary><p class="small muted">{HOWTO[d.id]}</p></details>
          <label class="lbl">Level</label>
          <div class="seg-group wide">
            {levels.map((l, i) => (
              <button class={`seg ${level === i + 1 ? 'yes' : ''}`} onClick={() => setLevel(i + 1)}>
                {l}<span class="lvl-stars">{'★'.repeat(bs[i])}<i>{'★'.repeat(3 - bs[i])}</i></span>
              </button>
            ))}
          </div>
          {d.rounds && (
            <>
              <label class="lbl">Rounds</label>
              <div class="seg-group wide">
                {d.rounds.map((r) => (
                  <button class={`seg ${rounds === r ? 'yes' : ''}`} onClick={() => setRounds(r)}>{r}</button>
                ))}
              </div>
            </>
          )}
          {workout && <p class="small" style={{ color: 'var(--teal)' }}>Workout: game {wo.indexOf(d.id) + 1} of 3</p>}
          {st.n > 0 && (
            <p class="small muted">Best so far: <b>{st.best}{d.unit}</b> · played {st.n}×</p>
          )}
          <div class="sticky-cta">
            <button class="btn primary block" data-primary onClick={() => { setPhase('play'); setRunKey(runKey + 1); }}>
              <Icon name="play" size={16} /> Start · {levels[level - 1]}{d.rounds ? ` · ${rounds} rounds` : ''}
            </button>
          </div>
        </Card>
      )}
      {phase === 'play' && (
        <ExerciseShell key={runKey} title={d.name} score={levels[level - 1]} hint={HOWTO[d.id]} onRestart={() => setRunKey((k) => k + 1)} onQuit={() => setPhase('intro')}
          pausable={false} note="Timed game: no pause, so your time stays honest. Use Restart (R) instead.">
          <Game key={runKey} level={level} rounds={rounds} onDone={finish} />
        </ExerciseShell>
      )}
      {phase === 'result' && result && (
        <Card class="gym-result">
          <div class="kicker brass">Result · {levels[level - 1]}</div>
          <div class="res-stars">{[0, 1, 2].map((k) => <span class={k < result.stars ? 'on' : ''} style={{ animationDelay: `${k * 0.18}s` }}>★</span>)}</div>
          <div class="big">{result.score}{d.unit}</div>
          <div class="res-tags">
            <span class="xp-pop">+{result.xp} XP</span>
            {result.isPB && <span class="pb-tag">New personal best</span>}
            {result.newStar && !result.isPB && <span class="pb-tag">New star record</span>}
          </div>
          {result.summary && <p class="small">{result.summary}</p>}
          {result.n > 0 && result.prevBest != null && !result.isPB && (
            <p class="small muted">Personal best: {result.prevBest}{d.unit}</p>
          )}
          {result.stars < 3 && <p class="small muted">{starHint(d, level, result.stars)}</p>}
          <CoachButton ctx={{
            module: 'observation-gym', title: `${d.name} · ${levels[level - 1]}`, only: ['simplify', 'example', 'level'],
            data: { game: d.name, about: d.blurb, level: levels[level - 1], score: result.score, unit: d.unit, lower_is_better: !!d.lower, stars: result.stars, summary: result.summary || null, personal_best: result.prevBest },
            records: { stars: result.stars, personal_best: result.prevBest, rounds_played: result.n },
            local: {
              simplify: { en: d.blurb, tr: d.blurb },
              level: { en: `${result.stars}/3 stars at ${levels[level - 1]}.${result.stars < 3 ? ' ' + starHint(d, level, result.stars) : ''}`, tr: `${levels[level - 1]} seviyesinde 3 yıldızdan ${result.stars}.${result.stars < 3 ? ' ' + starHint(d, level, result.stars) : ''}` },
            },
          }} />
          {woNext ? (
            <div class="btn-row">
              <button class="btn ghost" onClick={() => { setPhase('play'); setRunKey(runKey + 1); }}>Again</button>
              <button class="btn primary" data-primary onClick={() => go(`/gym/${woNext}/w`)}>
                Next: {DRILLS.find((x) => x.id === woNext).name} →
              </button>
            </div>
          ) : (
            <div class="btn-row">
              <button class="btn ghost" onClick={() => go('/gym')}>{workout ? 'Workout done ✓' : 'All drills'}</button>
              <button class="btn primary" data-primary onClick={() => { setPhase('play'); setRunKey(runKey + 1); }}>Play again</button>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

function starHint(d, level, have) {
  const t = starTargets(d.id, level);
  const next = t.vals[have];
  if (next == null) return '';
  if (t.kind === 'lower') return `Next star: ${next} ${d.unit} or faster.`;
  if (t.kind === 'near') return `Next star: within ±${next} of ${d.target}%.`;
  return `Next star: ${next}${d.unit} or more.`;
}

const HOWTO = {
  cases: 'Read the scene, then pick the conclusion the clues support best. After each answer you see the reasoning. Easy = simple cases, Hard = all cases. Cases you have not seen come first.',
  faces: 'Learn the names of a group, then each face appears alone — pick the right name. More people on harder levels.',
  emotions: 'Look at the + ; a face flashes with an expression and is hidden. Pick the emotion. Flashes get shorter on harder levels.',
  mirror: 'Left is the original. Is the right one the same shape turned around, or a mirror image? Answer fast.',
  shadow: 'Pick the object that matches the black silhouette. On Medium and Hard the shadow disappears quickly.',
  clock: 'Read the clock before it is hidden, then pick the time. Easy uses half hours, Medium 5 minutes, Hard exact minutes.',
  count: 'Count only the object shown in the top bar before the scene disappears, then type the number.',
  nback: 'Every 2.4 s a square lights. Press Match (or M) when it is in the same place as 1 step ago (Easy), 2 steps (Medium) or 3 steps (Hard).',
  gonogo: '40 signals. Tap the pad (or Space) for every round dot as fast as you can. Do NOT tap for squares (on Hard they are rounded with a red rim — look closely). Faster on harder levels.',
  odd: 'Each round shows a grid of one character with a single look-alike hidden in it. Tap it. Score = average seconds (wrong taps +3 s).',
  targets: 'Tap every T — they can be rotated. Ls are distractors. Tap "I found them all" when done. Score = targets found minus false taps.',
  stroop: '45 seconds. Ignore what the word says; tap the button matching the colour of the ink. Score = correct − wrong.',
  peripheral: 'Stare at the + in the middle. A shape flashes somewhere near the edge and is masked. Pick the shape you saw.',
  plate: 'A licence plate flashes for a moment. Type it exactly (spaces do not matter). Score = share of characters correct.',
  missing: 'Memorise the tray. It comes back shuffled with one object gone. Choose the missing one from four options.',
  corsi: 'Watch the squares light up, then tap the same squares in the same order. Each success adds one square; two misses in a row end the game. Score = longest sequence.',
  sequence: 'Objects appear one at a time. Then tap them in the order they appeared. Score = share of positions right.',
  witness: 'A person appears for a few seconds. Study clothes, colours, hands, what they carry. Then answer 6 questions. Left and right are from your point of view.',
  schulte: 'Keep your eyes on the centre of the grid and let your peripheral vision find the next number. Tap 1, 2, 3… in order. Wrong taps add 1 second.',
  flash: 'Dots flash once; type how many you saw. Score = share of rounds within ±10% (exact counts on Easy).',
  kim: 'Study the tray until the timer ends (or tap Done), then select every object you saw from the larger set. Wrong picks cost points.',
  change: 'The scene flickers between two versions; tap the shape that changes. Score = average seconds to find it (misses add 5 s).',
  estimate: 'Dots flash briefly; enter a low and high number you are 80% sure brackets the true count. A well-calibrated score is close to 80%.',
};

// ---------------------------------------------------------------- 1. Schulte
function Schulte({ level, onDone }) {
  const n = [4, 5, 6][level - 1];
  const nums = useMemo(() => shuffle([...Array(n * n)].map((_, i) => i + 1)), []);
  const [next, setNext] = useState(1);
  const [errors, setErrors] = useState(0);
  const [flash, setFlash] = useState(null);
  const t0 = useRef(performance.now());
  const [now, setNow] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setNow((performance.now() - t0.current) / 1000), 100);
    return () => clearInterval(t);
  }, []);
  const tap = (v) => {
    if (v === next) {
      buzz(8);
      if (v === n * n) {
        const secs = (performance.now() - t0.current) / 1000 + errors;
        onDone(secs, { errors }, `${n}×${n} in ${secs.toFixed(1)} s with ${errors} wrong tap${errors === 1 ? '' : 's'}.`);
      }
      setNext(v + 1);
    } else {
      setErrors(errors + 1);
      setFlash(v);
      setTimeout(() => setFlash(null), 250);
    }
  };
  return (
    <Card>
      <div class="gym-hud">
        <span>Find <b class="pct">{next}</b></span>
        <span class="muted">{now.toFixed(1)} s · {errors} ✕</span>
      </div>
      <div class="schulte" style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }}>
        {nums.map((v) => (
          <button class={`sc-cell ${v < next ? 'done' : ''} ${flash === v ? 'bad' : ''}`} onClick={() => tap(v)}>
            {v}
          </button>
        ))}
      </div>
    </Card>
  );
}

// ---------------------------------------------------------------- dots util
function makeDots(count, w = 320, h = 220, r = 5) {
  const pts = [];
  let guard = 0;
  while (pts.length < count && guard < 20000) {
    guard++;
    const x = rnd(r + 2, w - r - 2), y = rnd(r + 2, h - r - 2);
    if (pts.every((p) => (p[0] - x) ** 2 + (p[1] - y) ** 2 > (2.6 * r) ** 2)) pts.push([x, y]);
  }
  return pts;
}
function DotField({ pts, show, r = 5 }) {
  return (
    <svg viewBox="0 0 320 220" class="dotfield">
      <rect x="0" y="0" width="320" height="220" rx="12" fill="var(--bg2)" stroke="var(--line)" />
      {show && pts.map(([x, y]) => <circle cx={x} cy={y} r={r} fill="var(--brass)" />)}
      {!show && <text x="160" y="116" text-anchor="middle" class="ch-l" style={{ fontSize: '13px' }}>•</text>}
    </svg>
  );
}

// ---------------------------------------------------------------- 2. Flash count
function Flash({ level, rounds, onDone }) {
  const cfg = [{ lo: 4, hi: 12, ms: 700 }, { lo: 8, hi: 22, ms: 450 }, { lo: 12, hi: 35, ms: 250 }][level - 1];
  const ROUNDS = rounds || 10;
  const [round, setRound] = useState(0);
  const [pts, setPts] = useState([]);
  const [show, setShow] = useState(false);
  const [ans, setAns] = useState('');
  const [log, setLog] = useState([]);
  const [ready, setReady] = useState(false);
  const inp = useRef(null);
  const startRound = () => {
    const c = rnd(cfg.lo, cfg.hi);
    setPts(makeDots(c));
    setReady(false);
    setAns('');
    setTimeout(() => {
      setShow(true);
      setTimeout(() => { setShow(false); setReady(true); setTimeout(() => inp.current && inp.current.focus(), 30); }, cfg.ms);
    }, 600);
  };
  useEffect(() => { startRound(); }, []);
  const submit = () => {
    const v = parseInt(ans, 10);
    if (isNaN(v)) return;
    const truth = pts.length;
    const ok = level === 1 ? v === truth : Math.abs(v - truth) <= Math.max(1, Math.round(truth * 0.1));
    buzz(ok ? 10 : 40);
    const nl = [...log, { v, truth, ok }];
    setLog(nl);
    if (round + 1 >= ROUNDS) {
      const pct = (nl.filter((x) => x.ok).length / ROUNDS) * 100;
      const mae = nl.reduce((a, x) => a + Math.abs(x.v - x.truth), 0) / ROUNDS;
      onDone(pct, { mae: Math.round(mae * 10) / 10 }, `${nl.filter((x) => x.ok).length}/${ROUNDS} on target · average miss ${mae.toFixed(1)} dots.`);
    } else {
      setRound(round + 1);
      startRound();
    }
  };
  const last = log[log.length - 1];
  return (
    <Card>
      <div class="gym-hud">
        <span>Round <b class="pct">{round + 1}</b>/{ROUNDS}</span>
        {last && <span class={last.ok ? 'ok-t' : 'bad-t'}>last: {last.v} vs {last.truth}</span>}
      </div>
      <DotField pts={pts} show={show} />
      <div class="add-row" style={{ marginTop: '10px' }}>
        <input ref={inp} type="number" inputMode="numeric" placeholder={ready ? 'How many?' : 'Watch…'} disabled={!ready} value={ans}
          onInput={(e) => setAns(e.currentTarget.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} />
        <button class="btn primary sm" disabled={!ready} onClick={submit}>OK</button>
      </div>
    </Card>
  );
}

// ---------------------------------------------------------------- 3. Kim's Game
const OBJECTS = ['🔑','⌚','📎','✏️','🕯️','🧭','📷','🎲','🧲','🔦','📌','✂️','🧵','🪙','💍','🔔','📕','🧪','🪶','🍎','🍋','🍐','🥕','🌰','🍄','🌵','🌹','🍀','🐚','🪨','🧸','🎩','👓','🧤','🧣','👞','🎈','🪁','🎻','🥁','🎺','☕','🍷','🫖','🥄','🔨','🪛','🔧','⚙️','🧰','🪜','💡','🔋','📱','💾','🖋️','📐','📏','🧮','🗝️','⏳','🧯','🪣','🧹','🧺','🪞','🖼️','🪑','🛎️','📯'];
function Kim({ level, onDone }) {
  const k = [8, 12, 16][level - 1];
  const secs = [30, 45, 60][level - 1];
  const { shown, pool } = useMemo(() => {
    const all = shuffle(OBJECTS);
    const shown = all.slice(0, k);
    const pool = shuffle([...shown, ...all.slice(k, k * 2)]);
    return { shown, pool };
  }, []);
  const [stage, setStage] = useState('study');
  const [left, setLeft] = useState(secs);
  const [picked, setPicked] = useState([]);
  useEffect(() => {
    if (stage !== 'study') return;
    const t = setInterval(() => setLeft((l) => { if (l <= 1) { clearInterval(t); setStage('pause'); return 0; } return l - 1; }), 1000);
    return () => clearInterval(t);
  }, [stage]);
  useEffect(() => {
    if (stage === 'pause') { const t = setTimeout(() => setStage('recall'), 1200); return () => clearTimeout(t); }
  }, [stage]);
  const finish = () => {
    const hits = picked.filter((p) => shown.includes(p)).length;
    const fa = picked.length - hits;
    const score = Math.max(0, ((hits - fa) / k) * 100);
    onDone(score, { hits, fa }, `${hits}/${k} recalled · ${fa} false pick${fa === 1 ? '' : 's'}. Missed: ${shown.filter((s) => !picked.includes(s)).join(' ') || 'none'}`);
  };
  return (
    <Card>
      {stage === 'study' && (
        <>
          <div class="gym-hud"><span>Study the tray</span><span class="pct">{left}s</span></div>
          <div class="kim-tray">{shown.map((o) => <span class="kim-item">{o}</span>)}</div>
          <button class="btn ghost block" onClick={() => setStage('pause')}>Done studying</button>
        </>
      )}
      {stage === 'pause' && <div class="kim-cover">Tray covered…</div>}
      {stage === 'recall' && (
        <>
          <div class="gym-hud"><span>Pick what was on the tray</span><span class="muted">{picked.length}/{k}</span></div>
          <div class="kim-tray pool">
            {pool.map((o) => (
              <button class={`kim-item ${picked.includes(o) ? 'on' : ''}`} onClick={() => { buzz(6); setPicked(picked.includes(o) ? picked.filter((x) => x !== o) : [...picked, o]); }}>
                {o}
              </button>
            ))}
          </div>
          <button class="btn primary block" data-primary onClick={finish}>Check</button>
        </>
      )}
    </Card>
  );
}

// ---------------------------------------------------------------- 4. Spot the change
const COLORS = ['#d1a85e', '#5cc2b4', '#e27171', '#8f9cf0', '#6fcf8f', '#e0a3d8'];
const SHAPES = ['c', 's', 't'];
function makeScene(n) {
  const pts = makeDots(n, 320, 220, 14);
  return pts.map(([x, y], i) => ({ id: i, x, y, shape: SHAPES[rnd(0, 2)], color: COLORS[rnd(0, COLORS.length - 1)], rot: rnd(0, 3) * 15 }));
}
function alterScene(scene) {
  const i = rnd(0, scene.length - 1);
  const s2 = scene.map((o) => ({ ...o }));
  const kind = rnd(0, 2);
  if (kind === 0) s2[i].color = COLORS.filter((c) => c !== s2[i].color)[rnd(0, COLORS.length - 2)];
  else if (kind === 1) s2[i].shape = SHAPES.filter((c) => c !== s2[i].shape)[rnd(0, 1)];
  else s2[i].rot = (s2[i].rot + 45) % 180;
  return { s2, target: i, kind: ['colour', 'shape', 'rotation'][kind] };
}
function Shape({ o, onTap }) {
  const r = 12;
  const common = { fill: o.color, onClick: () => onTap(o.id), style: { cursor: 'pointer' }, transform: `rotate(${o.rot} ${o.x} ${o.y})` };
  if (o.shape === 'c') return <circle cx={o.x} cy={o.y} r={r} {...common} />;
  if (o.shape === 's') return <rect x={o.x - r} y={o.y - r} width={2 * r} height={2 * r} rx="2" {...common} />;
  return <polygon points={`${o.x},${o.y - r - 2} ${o.x + r + 1},${o.y + r - 2} ${o.x - r - 1},${o.y + r - 2}`} {...common} />;
}
function Change({ level, rounds, onDone }) {
  const n = [8, 14, 20][level - 1];
  const ROUNDS = rounds || 5;
  const [round, setRound] = useState(0);
  const [data, setData] = useState(() => { const a = makeScene(n); return { a, ...alterScene(a) }; });
  const [frame, setFrame] = useState(0); // 0 = A, 1 = blank, 2 = B, 3 = blank
  const [times, setTimes] = useState([]);
  const [msg, setMsg] = useState('');
  const t0 = useRef(performance.now());
  useEffect(() => {
    const dur = [700, 120, 700, 120];
    const t = setTimeout(() => setFrame((f) => (f + 1) % 4), dur[frame]);
    return () => clearTimeout(t);
  }, [frame]);
  const next = (secs, found) => {
    const nt = [...times, secs];
    setTimes(nt);
    setMsg(found ? `Found in ${secs.toFixed(1)} s — it was the ${data.kind}.` : `Missed — it was the ${data.kind}. (+5 s)`);
    if (round + 1 >= ROUNDS) {
      const avg = nt.reduce((a, b) => a + b, 0) / ROUNDS;
      onDone(avg, {}, `Average ${avg.toFixed(1)} s per change over ${ROUNDS} rounds.`);
    } else {
      setRound(round + 1);
      const a = makeScene(n);
      setData({ a, ...alterScene(a) });
      setFrame(0);
      t0.current = performance.now();
    }
  };
  const tap = (id) => {
    const secs = (performance.now() - t0.current) / 1000;
    if (id === data.target) { buzz(15); next(secs, true); }
    else { buzz(50); next(secs + 5, false); }
  };
  const scene = frame === 0 ? data.a : frame === 2 ? data.s2 : null;
  return (
    <Card>
      <div class="gym-hud"><span>Round <b class="pct">{round + 1}</b>/{ROUNDS}</span><span class="muted small">{msg}</span></div>
      <svg viewBox="0 0 320 220" class="dotfield">
        <rect x="0" y="0" width="320" height="220" rx="12" fill="var(--bg2)" stroke="var(--line)" />
        {scene && scene.map((o) => <Shape o={o} onTap={tap} />)}
      </svg>
      <button class="btn ghost block" onClick={() => next(((performance.now() - t0.current) / 1000) + 5, false)}>Give up this round</button>
    </Card>
  );
}

// ---------------------------------------------------------------- 5. Estimation range
function Estimate({ level, rounds, onDone }) {
  const cfg = [{ lo: 30, hi: 90, ms: 1500 }, { lo: 60, hi: 180, ms: 1200 }, { lo: 100, hi: 300, ms: 900 }][level - 1];
  const ROUNDS = rounds || 10;
  const [round, setRound] = useState(0);
  const [pts, setPts] = useState([]);
  const [show, setShow] = useState(false);
  const [ready, setReady] = useState(false);
  const [lo, setLo] = useState('');
  const [hi, setHi] = useState('');
  const [log, setLog] = useState([]);
  const loRef = useRef(null);
  const start = () => {
    const c = rnd(cfg.lo, cfg.hi);
    setPts(makeDots(c, 320, 220, 3));
    setReady(false); setLo(''); setHi('');
    setTimeout(() => { setShow(true); setTimeout(() => { setShow(false); setReady(true); setTimeout(() => loRef.current && loRef.current.focus(), 30); }, cfg.ms); }, 600);
  };
  useEffect(() => { start(); }, []);
  const submit = () => {
    const a = parseInt(lo, 10), b = parseInt(hi, 10);
    if (isNaN(a) || isNaN(b) || b < a) return toast('Enter a low and a high number');
    const truth = pts.length;
    const hit = truth >= a && truth <= b;
    buzz(hit ? 10 : 40);
    const nl = [...log, { a, b, truth, hit, width: (b - a) / truth }];
    setLog(nl);
    if (round + 1 >= ROUNDS) {
      const hits = nl.filter((x) => x.hit).length;
      const pct = (hits / ROUNDS) * 100;
      const w = (nl.reduce((s, x) => s + x.width, 0) / ROUNDS) * 100;
      const verdict = pct < 65 ? 'Your ranges were too narrow — you are overconfident. Widen them.'
        : pct > 92 ? 'Your ranges were very safe — you can afford to tighten them.'
        : 'Well calibrated — close to the 80% target.';
      onDone(pct, { width: Math.round(w) }, `${hits}/${ROUNDS} ranges contained the truth (target ${Math.round(ROUNDS * 0.8)}). Average range width ${Math.round(w)}% of the count. ${verdict}`);
    } else { setRound(round + 1); start(); }
  };
  const last = log[log.length - 1];
  return (
    <Card>
      <div class="gym-hud">
        <span>Round <b class="pct">{round + 1}</b>/{ROUNDS}</span>
        {last && <span class={last.hit ? 'ok-t' : 'bad-t'}>last: {last.truth} {last.hit ? 'inside' : 'outside'} [{last.a}–{last.b}]</span>}
      </div>
      <DotField pts={pts} show={show} r={3} />
      <div class="est-row">
        <input ref={loRef} type="number" inputMode="numeric" placeholder="low" disabled={!ready} value={lo} onInput={(e) => setLo(e.currentTarget.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} />
        <span class="muted">to</span>
        <input type="number" inputMode="numeric" placeholder="high" disabled={!ready} value={hi} onInput={(e) => setHi(e.currentTarget.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} />
        <button class="btn primary sm" disabled={!ready} onClick={submit}>OK</button>
      </div>
    </Card>
  );
}
