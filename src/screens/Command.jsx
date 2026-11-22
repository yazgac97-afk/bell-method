// 01 Command Center — what to do today, what needs review, which skills need work. Widgets can be
// hidden, collapsed and reordered (stored in settings.dash). Every number comes from stored records.
import { useMemo, useState } from 'preact/hooks';
import { useStore, update, getState, allReads, brier, dayRec, todayISO } from '../store.js';
import { Header, go } from '../components/ui.jsx';
import { nextUp } from '../components/Palette.jsx';
import { CORE } from '../modules/index.js';
import { currentPosition } from './Home.jsx';
import { DRILLS, workoutFor } from './Gym.jsx';
import { SECTIONS } from '../nav9.js';
import { skillDomains, activitySeries, personalRecords, fmtPct } from '../metrics.js';
import { duePredictions, openPredictions } from '../calib.js';

// ---------- daily training engine ----------
const TASKS = [
  { id: 'obs', kind: 'core', area: 'Observation', title: 'Painting observation', min: 8 },
  { id: 'mem', kind: 'core', area: 'Visual memory', title: 'Memory game', min: 4 },
  { id: 'reason', kind: 'core', area: 'Reasoning', title: 'Bayes practice', min: 5 },
  { id: 'calib', kind: 'core', area: 'Calibration', title: 'Resolve or make a prediction', min: 3 },
  { id: 'att', kind: 'opt', area: 'Attention', title: 'Attention game', min: 3 },
  { id: 'gaze', kind: 'opt', area: 'Gaze', title: 'Gaze exam (15 clips)', min: 6 },
  { id: 'case', kind: 'opt', area: 'Case study', title: 'Sherlock case file', min: 10 },
  { id: 'people', kind: 'opt', area: 'Body language', title: 'People-reading test', min: 5 },
  { id: 'field', kind: 'opt', area: 'Field', title: 'Field assignment: 15 objective details', min: 5 },
  { id: 'seq', kind: 'opt', area: 'Probability', title: 'Sequential updating case', min: 6 },
  { id: 'video', kind: 'opt', area: 'Video analysis', title: 'Clip test', min: 5 },
  { id: 'studio', kind: 'opt', area: 'Art observation', title: 'Art Observation Studio (7 phases)', min: 15 },
  { id: 'review', kind: 'opt', area: 'Review', title: 'Evening review', min: 4 },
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
              <button class="link-btn" style={{ textAlign: 'left', background: 'none', border: 0, color: 'inherit', padding: 0, cursor: 'pointer' }} onClick={() => go(taskRoute(s, it.id))}><b>{t.title}</b><br /><span class="tag">{t.area} · {t.min} min{t.kind === 'core' ? ' · core' : ''}</span></button>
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
  { id: 'objectives', title: "Today's objectives", wide: true },
  { id: 'next', title: 'Next recommended' },
  { id: 'calib', title: 'Prediction calibration' },
  { id: 'skills', title: 'Skill evidence', wide: true },
  { id: 'trend', title: 'Last 14 days' },
  { id: 'records', title: 'Personal records' },
  { id: 'field', title: 'Recent field notes' },
  { id: 'sections', title: 'All sections', wide: true },
];

function Widget({ w, dash, children }) {
  const hidden = dash.hidden.includes(w.id), coll = dash.collapsed.includes(w.id);
  if (hidden) return null;
  const tog = (key) => update((st) => { const d = st.settings.dash; d[key] = d[key].includes(w.id) ? d[key].filter((x) => x !== w.id) : [...d[key], w.id]; });
  const mv = (dir) => update((st) => {
    const d = st.settings.dash; const ord = orderOf(d);
    const i = ord.indexOf(w.id), j = i + dir; if (j < 0 || j >= ord.length) return;
    [ord[i], ord[j]] = [ord[j], ord[i]]; d.order = ord;
  });
  return (
    <section class={`widget ${w.wide ? 'w-wide' : ''} ${coll ? 'collapsed' : ''}`}>
      <div class="widget-h"><h3>{w.title}</h3>
        <span class="w-tools"><button title="Move up" onClick={() => mv(-1)}>↑</button><button title="Move down" onClick={() => mv(1)}>↓</button><button title={coll ? 'Expand' : 'Collapse'} onClick={() => tog('collapsed')}>{coll ? '▸' : '▾'}</button><button title="Hide" onClick={() => tog('hidden')}>✕</button></span>
      </div>
      {children}
    </section>
  );
}
const orderOf = (d) => { const o = (d.order || []).filter((x) => WIDGETS.some((w) => w.id === x)); WIDGETS.forEach((w) => { if (!o.includes(w.id)) o.push(w.id); }); return o; };

export default function CommandCenter() {
  const s = useStore();
  const dash = s.settings.dash || { hidden: [], collapsed: [], order: [] };
  const pos = currentPosition(s);
  const nu = nextUp();
  const reads = allReads(s);
  const b = brier(reads);
  const due = duePredictions(s), open = openPredictions(s);
  const domains = useMemo(() => skillDomains(s), [s]);
  const series = useMemo(() => activitySeries(s), [s]);
  const recs = useMemo(() => personalRecords(s), [s]);
  const weakest = domains.filter((d) => d.n > 0 && (d.acc != null || d.trend != null)).sort((a, b2) => (a.acc ?? (0.5 + (a.trend || 0))) - (b2.acc ?? (0.5 + (b2.trend || 0))))[0];
  const unused = domains.filter((d) => !d.n);
  const body = {
    objectives: <TrainingPlan compact />,
    next: (
      <div>
        <p style={{ margin: '0 0 8px' }}><b>{nu.label}</b></p>
        <button class="btn primary block" onClick={() => go(nu.path)}>Go <kbd class="k">N</kbd></button>
        {weakest && <p class="small muted" style={{ marginTop: 10 }}>Weakest measured area: <a href={'#' + weakest.path}>{weakest.name}</a>{weakest.acc != null ? ` · ${fmtPct(weakest.acc)} recent accuracy` : ''}</p>}
        {unused.length > 0 && <p class="small muted"><span>No data yet:</span> {unused.map((d, i) => <><span>{d.name}</span>{i < unused.length - 1 ? ', ' : '.'}</>)}</p>}
      </div>
    ),
    calib: (
      <div>
        <div class="metric-row">
          <div><span class="big-num">{b == null ? '—' : b.toFixed(3)}</span><small>Brier ({reads.length} resolved)</small></div>
          <div><span class="big-num">{due.length}</span><small>due to resolve</small></div>
          <div><span class="big-num">{open.length}</span><small>open</small></div>
        </div>
        <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
          <button class="btn ghost" onClick={() => go('/calib')}>Queue</button>
          <button class="btn ghost" onClick={() => go('/calib/new')}>New <kbd class="k">Ctrl P</kbd></button>
          <button class="btn ghost" onClick={() => go('/calib/stats')}>Calibration</button>
        </div>
      </div>
    ),
    skills: (
      <div style={{ display: 'grid', gap: 6, gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))' }}>
        {domains.map((d) => (
          <a class="plan-row" href={'#' + d.path} style={{ textDecoration: 'none', color: 'inherit' }}>
            <span><b>{d.name}</b><br /><span class="tag">
              {!d.n ? 'no data yet' : d.acc != null ? `${fmtPct(d.acc)} accuracy · ${d.n}` : d.brier != null ? `Brier ${d.brier.toFixed(3)} · ${d.n}` : d.err != null ? `±${Math.round(d.err * 100)} pts error · ${d.n}` : d.trend != null ? `${d.trend >= 0 ? '+' : ''}${Math.round(d.trend * 100)}% vs first sessions` : d.stars != null ? `${d.stars.toFixed(1)}★ avg · ${d.n} cases` : `${d.n} records`}
            </span></span>
          </a>
        ))}
      </div>
    ),
    trend: (
      <div>
        <Spark data={series} />
        <p class="small muted">{series.reduce((a, d) => a + d.n, 0)} training records · {series.filter((d) => d.n).length}/14 active days</p>
      </div>
    ),
    records: recs.length ? (
      <ul class="obj-list">{recs.map((r) => <li><span>{r.name}</span><small>{r.best}{r.unit} best{r.isNew ? ' · new!' : ''} · {r.n}×</small></li>)}</ul>
    ) : <p class="small muted">Play a game at least three times to set a record.</p>,
    field: (
      <div>
        {(s.field || []).slice(-3).reverse().map((f) => <p class="small" style={{ margin: '4px 0' }}><span class="mono muted">{f.t.slice(5, 16).replace('T', ' ')}</span> · {f.text.slice(0, 90)}</p>)}
        {!(s.field || []).length && <p class="small muted">No field notes yet.</p>}
        <button class="btn ghost" onClick={() => window.dispatchEvent(new CustomEvent('bm:quick', { detail: 'field' }))}>Quick observation <kbd class="k">Ctrl N</kbd></button>
      </div>
    ),
    sections: (
      <div style={{ display: 'grid', gap: 6, gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))' }}>
        {SECTIONS.slice(1).map((x) => <button class="plan-row" style={{ border: 0, textAlign: 'left', cursor: 'pointer', color: 'inherit' }} onClick={() => go(x.path)}><span class="tag" style={{ width: 22 }}>{x.n}</span><b>{x.name}</b></button>)}
      </div>
    ),
  };
  const hiddenN = dash.hidden.length;
  return (
    <div class="screen cc">
      <Header title="Command Center" kicker={`01 · Week ${pos.week} · Day ${pos.n}`} />
      <div class="cc-grid">
        {orderOf(dash).map((id) => { const w = WIDGETS.find((x) => x.id === id); return <Widget w={w} dash={dash}>{body[id]}</Widget>; })}
      </div>
      {hiddenN > 0 && <button class="btn ghost" style={{ marginTop: 10 }} onClick={() => update((st) => { st.settings.dash.hidden = []; })}>Show {hiddenN} hidden widget{hiddenN > 1 ? 's' : ''}</button>}
    </div>
  );
}
