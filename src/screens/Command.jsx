// 01 Command Center — what to do today, what needs review, which skills need work. Widgets can be
// hidden, collapsed and reordered (stored in settings.dash). Every number comes from stored records.
import { useMemo, useState } from 'preact/hooks';
import { useStore, update, getState, allReads, brier, dayRec, todayISO } from '../store.js';
import { Header, go, Icon } from '../components/ui.jsx';
import { navState, labelOf } from '../nav10.js';
import { dueCards } from '../okuma.js';
import { CARDS } from '../okuma_data.js';
import { dueClips, CASES, caseRec } from '../lab.js';
import { dueIds } from '../qa/engine.js';
import { nextUp } from '../components/Palette.jsx';
import { CORE } from '../modules/index.js';
import { currentPosition } from './Home.jsx';
import { DRILLS, workoutFor } from './Gym.jsx';
import { SECTIONS } from '../nav9.js';
import { skillDomains, activitySeries, personalRecords, fmtPct } from '../metrics.js';
import { duePredictions, openPredictions } from '../calib.js';

// ---------- daily training engine ----------
const TASKS = [
  { id: 'obs', why: 'Separate what a camera would see from what you conclude.', kind: 'core', area: 'Observation', title: 'Painting observation', min: 8 },
  { id: 'mem', why: 'Hold exact details for longer.', kind: 'core', area: 'Visual memory', title: 'Memory game', min: 4 },
  { id: 'reason', why: 'Update a probability correctly from one clue.', kind: 'core', area: 'Reasoning', title: 'Bayes practice', min: 5 },
  { id: 'calib', why: 'Close the loop: check what you predicted.', kind: 'core', area: 'Calibration', title: 'Resolve or make a prediction', min: 3 },
  { id: 'att', why: 'Faster, steadier visual search.', kind: 'opt', area: 'Attention', title: 'Attention game', min: 3 },
  { id: 'gaze', why: 'Read gaze cues with their research limits.', kind: 'opt', area: 'Gaze', title: 'Gaze exam (15 clips)', min: 6 },
  { id: 'case', why: 'Weigh a cluster of evidence, not a single cue.', kind: 'opt', area: 'Case study', title: 'Sherlock case file', min: 10 },
  { id: 'people', why: 'Recall what the books actually claim.', kind: 'opt', area: 'Body language', title: 'People-reading test', min: 5 },
  { id: 'field', why: 'Practise objective description in real life.', kind: 'opt', area: 'Field', title: 'Field assignment: 15 objective details', min: 5 },
  { id: 'seq', why: 'Update step by step without double counting.', kind: 'opt', area: 'Probability', title: 'Sequential updating case', min: 6 },
  { id: 'video', why: 'Recognise movements on real people.', kind: 'opt', area: 'Video analysis', title: 'Clip test', min: 5 },
  { id: 'studio', why: 'Deep observation with memory and verification.', kind: 'opt', area: 'Art observation', title: 'Art Observation Studio (7 phases)', min: 15 },
  { id: 'review', why: 'Resolve readings and name one miss.', kind: 'opt', area: 'Review', title: 'Evening review', min: 4 },
];
const T = Object.fromEntries(TASKS.map((t) => [t.id, t]));

function leastRecent(s, cat) {
  const ds = DRILLS.filter((d) => d.cat === cat);
  const last = (d) => { const l = (s.gym || {})[d.id] || []; return l.length ? l[l.length - 1].t : ''; };
  return ds.sort((a, b) => (last(a) < last(b) ? -1 : 1))[0];
}

export function taskRoute(s, id) {
  const pos = currentPosition(s);
  return {
    obs: `/drill/painting/${pos.week}/${pos.n}`, mem: `/gym/${leastRecent(s, 'memory').id}`, reason: '/bayes/practice',
    calib: duePredictions(s).length ? '/calib' : '/calib/new', att: `/gym/${leastRecent(s, 'attention').id}`, gaze: '/bakis/sinav',
    case: '/lab/cases', people: '/okuma/test/all/all', field: '/field/new', seq: '/bayes/sequence', video: '/videos', studio: '/studio', review: `/drill/review/${pos.week}/${pos.n}`,
  }[id];
}

export function taskDone(s, id, date = todayISO()) {
  const pos = currentPosition(s);
  const rec = dayRec(s, pos.week, pos.n);
  const gymToday = (cat) => DRILLS.filter((d) => d.cat === cat).some((d) => ((s.gym || {})[d.id] || []).some((e) => e.t.slice(0, 10) === date));
  const today = (l) => (l || []).some((e) => (e.t || e.made || '').slice(0, 10) === date);
  return {
    obs: !!rec.core.painting, mem: gymToday('memory'), att: gymToday('attention') || gymToday('speed'),
    reason: ((s.bayes || {}).log || []).some((e) => e.t.slice(0, 10) === date && e.mode === 'practice'),
    seq: ((s.bayes || {}).log || []).some((e) => e.t.slice(0, 10) === date && e.mode === 'sequence'),
    calib: (s.predictions || []).some((p) => (p.made || '').slice(0, 10) === date || (p.resolvedAt || '').slice(0, 10) === date),
    gaze: ((s.gaze || {}).log || []).filter((e) => e.ex === 'sinav' && e.t.slice(0, 10) === date).length >= 10,
    case: ((s.lab || {}).log || []).some((e) => e.mode === 'case' && e.t.slice(0, 10) === date),
    people: today((s.okuma || {}).log), field: today(s.field), video: false, studio: today(s.studio), review: !!rec.core.review,
  }[id] || false;
}

export function buildPlan(minutes, s, date = todayISO()) {
  const core = TASKS.filter((t) => t.kind === 'core').map((t) => t.id);
  let used = core.reduce((a, id) => a + T[id].min, 0);
  // rotate optional tasks by date so the plan varies, weakest-first would need history: keep deterministic
  let h = 0; for (const c of date) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const opts = TASKS.filter((t) => t.kind === 'opt');
  const rot = opts.map((_, i) => opts[(i + h) % opts.length]);
  const items = minutes <= 5 ? ['obs', 'calib'] : [...core];
  if (minutes <= 5) used = T.obs.min + T.calib.min;
  for (const t of rot) { if (used + t.min > minutes) continue; items.push(t.id); used += t.min; }
  return { minutes, items: items.map((id) => ({ id, st: 'todo' })), custom: [] };
}

function planFor(s, date) {
  const tr = (s.train || {})[date];
  return tr || buildPlan((s.settings.train || {}).minutes || 20, s, date);
}
function savePlan(date, fn) {
  update((st) => {
    st.train = st.train || {};
    const p = st.train[date] || buildPlan((st.settings.train || {}).minutes || 20, st, date);
    fn(p, st);
    st.train[date] = p;
  });
}

export function TrainingPlan({ compact }) {
  const s = useStore();
  const date = todayISO();
  const plan = planFor(s, date);
  const [adding, setAdding] = useState('');
  const mins = plan.items.reduce((a, it) => a + (it.st === 'skip' ? 0 : (T[it.id] || { min: 0 }).min), 0) + (plan.custom || []).length * 5;
  const nDone = plan.items.filter((it) => it.st === 'done' || taskDone(s, it.id, date)).length;
  const setMinutes = (m) => update((st) => { st.settings.train = { ...(st.settings.train || {}), minutes: m }; st.train = st.train || {}; st.train[date] = buildPlan(m, st, date); });
  const swap = (i) => savePlan(date, (p) => {
    const cur = p.items[i];
    const kind = T[cur.id].kind;
    const pool = TASKS.filter((t) => t.kind === kind && !p.items.some((x) => x.id === t.id));
    if (pool.length) p.items[i] = { id: pool[Math.floor(Math.random() * pool.length)].id, st: 'todo' };
  });
  const move = (i, d) => savePlan(date, (p) => { const j = i + d; if (j < 0 || j >= p.items.length) return; [p.items[i], p.items[j]] = [p.items[j], p.items[i]]; });
  const mark = (i, st) => savePlan(date, (p) => { p.items[i].st = p.items[i].st === st ? 'todo' : st; });
  const next = plan.items.find((it) => it.st !== 'skip' && it.st !== 'done' && !taskDone(s, it.id, date));
  return (
    <div>
      {!compact && (
        <div class="dur-chips" style={{ marginBottom: 10 }}>
          {[5, 10, 20, 30, 45, 60].map((m) => <button class={`chip ${plan.minutes === m ? 'on' : ''}`} onClick={() => setMinutes(m)}>{m} min</button>)}
          <span class="small muted" style={{ marginLeft: 'auto' }}>{nDone}/{plan.items.length} done · ~{mins} min</span>
        </div>
      )}
      {next && <button class="btn primary block" data-primary style={{ marginBottom: 10 }} onClick={() => go(taskRoute(s, next.id))}>Start next: {T[next.id].title}</button>}
      <div style={{ display: 'grid', gap: 6 }}>
        {plan.items.map((it, i) => {
          const t = T[it.id]; if (!t) return null;
          const done = it.st === 'done' || taskDone(s, it.id, date);
          return (
            <div class={`plan-row ${it.st === 'skip' ? 'skipped' : done ? 'done' : ''}`}>
              <span class="tick" style={{ width: 18, textAlign: 'center' }}>{done ? '✓' : t.kind === 'core' ? '●' : '○'}</span>
              <button class="link-btn plan-main" onClick={() => go(taskRoute(s, it.id))}><b>{t.title}</b><span class="plan-why">{t.why}</span><span class="tag">{t.area} · {t.min} min{t.kind === 'core' ? ' · core' : ' · optional'}{done ? ' · done' : it.st === 'skip' ? ' · skipped' : ''}</span></button>
              {!done && it.st !== 'skip' && <button class="btn sm ghost plan-go" onClick={() => go(taskRoute(s, it.id))} aria-label={`Start: ${t.title}`}>Start</button>}
              {!compact && (
                <span class="acts">
                  <button title="Move up" onClick={() => move(i, -1)}>↑</button>
                  <button title="Move down" onClick={() => move(i, 1)}>↓</button>
                  <button title="Substitute" onClick={() => swap(i)}>⇄</button>
                  <button title="Mark done" onClick={() => mark(i, 'done')}>✓</button>
                  <button title="Skip today" onClick={() => mark(i, 'skip')}>✕</button>
                </span>
              )}
            </div>
          );
        })}
        {(plan.custom || []).map((c, i) => (
          <div class={`plan-row ${c.done ? 'done' : ''}`}>
            <span class="tick" style={{ width: 18, textAlign: 'center' }}>{c.done ? '✓' : '○'}</span>
            <b>{c.title}</b><span class="tag" style={{ marginLeft: 6 }}>custom</span>
            {!compact && <span class="acts"><button title="Mark done" onClick={() => savePlan(date, (p) => { p.custom[i].done = !p.custom[i].done; })}>✓</button><button title="Remove" onClick={() => savePlan(date, (p) => { p.custom.splice(i, 1); })}>✕</button></span>}
          </div>
        ))}
      </div>
      {!compact && (
        <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
          <input value={adding} placeholder="Add a custom task…" onInput={(e) => setAdding(e.currentTarget.value)} onKeyDown={(e) => { if (e.key === 'Enter' && adding.trim()) { savePlan(date, (p) => { p.custom = [...(p.custom || []), { title: adding.trim(), done: false }]; }); setAdding(''); } }} style={{ flex: 1 }} />
          <button class="btn ghost" onClick={() => { if (adding.trim()) { savePlan(date, (p) => { p.custom = [...(p.custom || []), { title: adding.trim(), done: false }]; }); setAdding(''); } }}>Add</button>
        </div>
      )}
    </div>
  );
}

export function TrainPage() {
  return (
    <div class="screen">
      <Header back title="Today's training" kicker="02 · Daily training engine" />
      <p class="small muted">Core: observation, visual memory, reasoning, calibration. Optional tasks fill the time you choose. Reorder, substitute or skip freely — nothing here asks you to repeat trivial exercises for a streak.</p>
      <TrainingPlan />
      <button class="row-link" onClick={() => go('/today')}><span>Classic daily program</span><small>Bell Method week & day</small></button>
    </div>
  );
}

// ---------- widgets ----------
function Spark({ data }) {
  const w = 300, h = 56, mx = Math.max(1, ...data.map((d) => d.n));
  const x = (i) => (i * w) / Math.max(1, data.length - 1), y = (v) => h - 4 - (v / mx) * (h - 10);
  const line = data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.n).toFixed(1)}`).join(' ');
  return (
    <svg class="spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
      <path class="area" d={`${line} L${w},${h} L0,${h} Z`} />
      <path d={line} />
    </svg>
  );
}

const WIDGETS = [
  { id: 'calib', title: 'Prediction calibration' },
  { id: 'skills', title: 'Skill evidence', wide: true },
  { id: 'trend', title: 'Last 14 days' },
  { id: 'records', title: 'Personal records' },
  { id: 'preds', title: 'Pending predictions' },
  { id: 'cases', title: 'Recent case files' },
  { id: 'library', title: 'Recent library activity' },
  { id: 'field', title: 'Recent field notes' },
  { id: 'sections', title: 'All sections', wide: true },
];
// 10.x widget ids that moved into the fixed "Today" area (kept so saved layouts stay valid)
const LEGACY = ['objectives', 'next'];

function Widget({ w, dash, children }) {
  const hidden = dash.hidden.includes(w.id), coll = dash.collapsed.includes(w.id);
  if (hidden) return null;
  const size = (dash.size || {})[w.id] || (w.wide ? 'wide' : 'normal');
  const tog = (key) => update((st) => { const d = st.settings.dash; d[key] = d[key].includes(w.id) ? d[key].filter((x) => x !== w.id) : [...d[key], w.id]; });
  const mv = (dir) => update((st) => {
    const d = st.settings.dash; const ord = orderOf(d);
    const i = ord.indexOf(w.id), j = i + dir; if (j < 0 || j >= ord.length) return;
    [ord[i], ord[j]] = [ord[j], ord[i]]; d.order = [...LEGACY.filter((x) => (d.order || []).includes(x)), ...ord];
  });
  const resize = () => update((st) => { const d = st.settings.dash; d.size = { ...(d.size || {}), [w.id]: size === 'wide' ? 'normal' : 'wide' }; });
  return (
    <section class={`widget ${size === 'wide' ? 'w-wide' : ''} ${coll ? 'collapsed' : ''}`} aria-label={w.title}>
      <div class="widget-h"><h3>{w.title}</h3>
        <span class="w-tools">
          <button title="Move up" aria-label={`Move ${w.title} up`} onClick={() => mv(-1)}><Icon name="left" size={15} /></button>
          <button title="Move down" aria-label={`Move ${w.title} down`} onClick={() => mv(1)}><Icon name="chevron" size={15} /></button>
          <button title={size === 'wide' ? 'Make narrow' : 'Make wide'} aria-label={size === 'wide' ? `Make ${w.title} narrow` : `Make ${w.title} wide`} onClick={resize}><Icon name="expand" size={14} /></button>
          <button title={coll ? 'Expand' : 'Collapse'} aria-expanded={!coll} aria-label={coll ? `Expand ${w.title}` : `Collapse ${w.title}`} onClick={() => tog('collapsed')}><Icon name={coll ? 'chevron' : 'down'} size={15} /></button>
          <button title="Hide" aria-label={`Hide ${w.title}`} onClick={() => tog('hidden')}><Icon name="x" size={15} /></button>
        </span>
      </div>
      {!coll && children}
    </section>
  );
}
const orderOf = (d) => { const o = (d.order || []).filter((x) => WIDGETS.some((w) => w.id === x)); WIDGETS.forEach((w) => { if (!o.includes(w.id)) o.push(w.id); }); return o; };

function lastSession(path0) {
  const rec = (navState().recent || []).filter((p) => p && p !== 'today' && p !== path0 && labelOf(p));
  return rec[0] || null;
}
function Explain({ children }) { return <p class="cc-explain">{children}</p>; }

export default function CommandCenter() {
  const s = useStore();
  const dash = { hidden: [], collapsed: [], order: [], ...(s.settings.dash || {}) };
  const pos = currentPosition(s);
  const nu = nextUp();
  const reads = allReads(s);
  const b = brier(reads);
  const due = duePredictions(s), open = openPredictions(s);
  const domains = useMemo(() => skillDomains(s), [s]);
  const series = useMemo(() => activitySeries(s), [s]);
  const recs = useMemo(() => personalRecords(s), [s]);
  const date = todayISO();
  const plan = (s.train || {})[date] || buildPlan((s.settings.train || {}).minutes || 20, s, date);
  const core = plan.items.filter((it) => (T[it.id] || {}).kind === 'core');
  const coreDone = core.filter((it) => it.st === 'done' || taskDone(s, it.id, date)).length;
  const left = plan.items.filter((it) => it.st !== 'skip' && it.st !== 'done' && !taskDone(s, it.id, date)).reduce((a, it) => a + ((T[it.id] || {}).min || 0), 0);
  const dueCardsN = useMemo(() => dueCards(s, CARDS).length, [s]);
  const dueClipsN = useMemo(() => dueClips(s).length, [s]);
  const dueQs = useMemo(() => dueIds(s).length, [s]);
  const reviews = [
    { n: dueCardsN, label: 'Book cards due', sub: 'Spaced repetition', path: '/okuma/study/all/all' },
    { n: dueClipsN, label: 'Video clips due', sub: 'Smart review', path: '/lab/review' },
    { n: dueQs, label: 'Questions to retry', sub: 'Mistake review', path: '/review' },
    { n: due.length, label: 'Predictions to resolve', sub: 'Past their date', path: '/calib' },
  ];
  const rv = reviews.filter((r) => r.n > 0);
  const scored = domains.filter((d) => d.n > 0 && (d.acc != null || d.trend != null));
  const rank = (d) => d.acc ?? (0.5 + (d.trend || 0));
  const weakest = [...scored].sort((a, b2) => rank(a) - rank(b2))[0];
  const strongest = scored.length > 1 ? [...scored].sort((a, b2) => rank(b2) - rank(a))[0] : null;
  const unused = domains.filter((d) => !d.n);
  const resume = lastSession('');
  const casesDone = CASES.map((c) => ({ c, r: caseRec(s, c.id) })).filter((x) => x.r);
  const tests = ((s.okuma || {}).tests || []).slice(-3).reverse();
  const metric = (d) => (!d.n ? 'no data yet' : d.acc != null ? `${fmtPct(d.acc)} accuracy · ${d.n}` : d.brier != null ? `Brier ${d.brier.toFixed(3)} · ${d.n}` : d.err != null ? `±${Math.round(d.err * 100)} pts error · ${d.n}` : d.trend != null ? `${d.trend >= 0 ? '+' : ''}${Math.round(d.trend * 100)}% vs first sessions` : d.stars != null ? `${d.stars.toFixed(1)}★ avg · ${d.n} cases` : `${d.n} records`);
  const body = {
    calib: (
      <div>
        <div class="metric-row">
          <div><span class="big-num num">{b == null ? '—' : b.toFixed(3)}</span><small>Brier score ({reads.length} resolved)</small></div>
          <div><span class="big-num num">{due.length}</span><small>due to resolve</small></div>
          <div><span class="big-num num">{open.length}</span><small>open</small></div>
        </div>
        <Explain><span>Brier = average squared gap between your probabilities and what happened. 0 is perfect, 0.25 equals guessing 50%.</span> {reads.length < 10 && <span>{`Only ${reads.length} resolved — too few to judge; aim for 10+.`}</span>}</Explain>
        <div class="cc-actions">
          <button class="btn sm ghost" onClick={() => go('/calib')}>Queue</button>
          <button class="btn sm ghost" onClick={() => go('/calib/new')}>New <kbd class="k">Ctrl P</kbd></button>
          <button class="btn sm ghost" onClick={() => go('/calib/stats')}>Calibration</button>
        </div>
      </div>
    ),
    skills: (
      <div>
        <div class="cc-skillcols">
          <div><h4>Strongest</h4>{strongest ? <a class="cc-skill" href={'#' + strongest.path}><b>{strongest.name}</b><span>{metric(strongest)}</span></a> : <p class="small muted">Needs data in at least two skills.</p>}</div>
          <div><h4>Needs attention</h4>{weakest ? <a class="cc-skill" href={'#' + weakest.path}><b>{weakest.name}</b><span>{metric(weakest)}</span></a> : <p class="small muted">No measured skill yet.</p>}</div>
        </div>
        <div class="cc-skilllist">
          {domains.map((d) => <a class={`cc-skill ${d.n ? '' : 'none'}`} href={'#' + d.path}><b>{d.name}</b><span>{metric(d)}</span></a>)}
        </div>
        <Explain>Each skill shows the measure it is based on (accuracy, Brier, error or change since your first sessions) and how many records it uses.</Explain>
      </div>
    ),
    trend: (
      <div>
        <Spark data={series} />
        <p class="small muted">{series.reduce((a, d) => a + d.n, 0)} training records · {series.filter((d) => d.n).length}/14 active days</p>
      </div>
    ),
    records: recs.length ? (
      <ul class="obj-list">{recs.map((r) => <li><span>{r.name}</span><small class="num">{r.best}{r.unit} <span>best</span>{r.isNew ? <> · <span class="sg-badge ok">new</span></> : ''} · {r.n}×</small></li>)}</ul>
    ) : <p class="small muted">Play a game at least three times to set a record.</p>,
    preds: open.length ? (
      <ul class="obj-list">{[...open].sort((x, y) => (x.resolveBy || '').localeCompare(y.resolveBy || '')).slice(0, 4).map((p) => <li><span>{p.text}</span><small class="num">{Math.round((p.p || 0) * (p.p > 1 ? 1 : 100))}% · {p.resolveBy || '—'}</small></li>)}</ul>
    ) : <div><p class="small muted">No open predictions.</p><button class="btn sm ghost" onClick={() => go('/calib/new')}>New prediction</button></div>,
    cases: casesDone.length ? (
      <ul class="obj-list">{casesDone.slice(-3).reverse().map(({ c, r }) => <li><span>#{String(CASES.indexOf(c) + 1).padStart(2, '0')} {c.title}</span><small>{'★'.repeat(r.stars || 0)}{'☆'.repeat(3 - (r.stars || 0))}</small></li>)}</ul>
    ) : <div><p class="small muted">No case file solved yet.</p><button class="btn sm ghost" onClick={() => go('/lab/cases')}>Open case files</button></div>,
    library: tests.length ? (
      <ul class="obj-list">{tests.map((t) => <li><span>{t.scope} · {t.mode}</span><small class="num">{t.right}/{t.n} · {t.t.slice(0, 10)}</small></li>)}</ul>
    ) : <div><p class="small muted">No book tests taken yet.</p><button class="btn sm ghost" onClick={() => go('/pease')}>Open the library</button></div>,
    field: (
      <div>
        {(s.field || []).slice(-3).reverse().map((f) => <p class="small" style={{ margin: '4px 0' }}><span class="num muted">{f.t.slice(5, 16).replace('T', ' ')}</span> · {f.text.slice(0, 90)}</p>)}
        {!(s.field || []).length && <p class="small muted">No field notes yet.</p>}
        <button class="btn sm ghost" onClick={() => window.dispatchEvent(new CustomEvent('bm:quick', { detail: 'field' }))}>Quick observation <kbd class="k">Ctrl N</kbd></button>
      </div>
    ),
    sections: (
      <div style={{ display: 'grid', gap: 6, gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))' }}>
        {SECTIONS.slice(1).map((x) => <button class="plan-row" style={{ border: 0, textAlign: 'left', cursor: 'pointer', color: 'inherit' }} onClick={() => go(x.path)}><span class="tag" style={{ width: 22 }}>{x.n}</span><b>{x.name}</b></button>)}
      </div>
    ),
  };
  const hiddenN = dash.hidden.filter((x) => WIDGETS.some((w) => w.id === x)).length;
  const pct = core.length ? Math.round((coreDone / core.length) * 100) : 0;
  return (
    <div class="screen cc cc11">
      <header class="cc-head">
        <div class="sg-eyebrow">Week {pos.week} · Day {pos.n}</div>
        <h1>Command Center</h1>
        <div class="cc-prog" role="group" aria-label="Daily progress">
          <div class="cc-bar" role="progressbar" aria-valuemin="0" aria-valuemax={core.length} aria-valuenow={coreDone} aria-label="Core tasks done"><i style={{ width: pct + '%' }} /></div>
          <span>{coreDone}/{core.length} core tasks done{left ? ` · ~${left} min left` : ''}</span>
        </div>
      </header>
      <div class="cc-top">
        <section class="cc-today" aria-labelledby="cc-today-h">
          <div class="cc-sec-h"><h2 id="cc-today-h">Today’s training</h2><button class="btn sm ghost" onClick={() => go('/train')}>Edit plan</button></div>
          <TrainingPlan compact />
        </section>
        <div class="cc-side">
          {resume && (
            <section class="cc-box" aria-labelledby="cc-res-h">
              <h2 id="cc-res-h">Resume</h2>
              <button class="cc-row" onClick={() => go('/' + resume)}><Icon name="history" size={18} /><span><b>{labelOf(resume)}</b><small>Last opened</small></span><Icon name="chevron" size={16} /></button>
            </section>
          )}
          <section class="cc-box" aria-labelledby="cc-next-h">
            <h2 id="cc-next-h">Recommended next</h2>
            <button class="cc-row" onClick={() => go(nu.path)}><Icon name="target" size={18} /><span><b>{nu.label}</b><small>{weakest ? `Weakest measured area: ${weakest.name}` : 'First unfinished task'}</small></span><kbd class="k">N</kbd></button>
            {unused.length > 0 && <p class="cc-explain"><span>No data yet:</span> {unused.map((d, i) => <><span>{d.name}</span>{i < unused.length - 1 ? ', ' : '.'}</>)}</p>}
          </section>
          <section class="cc-box" aria-labelledby="cc-rev-h">
            <h2 id="cc-rev-h">Pending reviews</h2>
            {rv.length ? rv.map((r) => (
              <button class="cc-row" onClick={() => go(r.path)}><span class="cc-count num">{r.n}</span><span><b>{r.label}</b><small>{r.sub}</small></span><Icon name="chevron" size={16} /></button>
            )) : <p class="small muted" style={{ margin: 0 }}>Nothing is due right now.</p>}
          </section>
        </div>
      </div>
      <div class="cc-sec-h cc-over"><h2>Overview</h2>
        <span class="cc-actions">
          {hiddenN > 0 && <button class="btn sm ghost" onClick={() => update((st) => { st.settings.dash.hidden = []; })}>Show {hiddenN} hidden</button>}
          <button class="btn sm ghost" onClick={() => update((st) => { st.settings.dash = { hidden: [], collapsed: [], order: [], size: {} }; })}>Restore default layout</button>
        </span>
      </div>
      <div class="cc-grid">
        {orderOf(dash).map((id) => { const w = WIDGETS.find((x) => x.id === id); return <Widget w={w} dash={dash}>{body[id]}</Widget>; })}
      </div>
    </div>
  );
}
