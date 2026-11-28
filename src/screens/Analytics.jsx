// 17 · Performance analytics terminal. Every chart is computed from stored records; empty data shows as empty.
import { useMemo, useState } from 'preact/hooks';
import { useStore, allReads } from '../store.js';
import { Header } from '../components/ui.jsx';
import { DRILLS } from './Gym.jsx';

const DAY = 86400000;
const iso = (t) => new Date(t).toISOString().slice(0, 10);

function allEvents(s) {
  const ev = [];
  Object.entries(s.gym || {}).forEach(([id, l]) => (l || []).forEach((e) => ev.push({ t: e.t, src: 'gym', id })));
  ((s.gaze || {}).log || []).forEach((e) => ev.push({ t: e.t, src: 'gaze', ok: e.ok, ex: e.ex }));
  ((s.lab || {}).log || []).forEach((e) => ev.push({ t: e.t, src: 'lab', ok: e.ok, ms: e.ms }));
  ((s.bayes || {}).log || []).forEach((e) => ev.push({ t: e.t, src: 'bayes', err: e.err, diag: e.diag, mode: e.mode }));
  (s.predictions || []).forEach((p) => p.made && ev.push({ t: p.made, src: 'predict' }));
  (s.field || []).forEach((f) => ev.push({ t: f.t, src: 'field' }));
  (s.studio || []).forEach((f) => ev.push({ t: f.t, src: 'studio', r: f.caught.length / Math.max(1, f.total) }));
  return ev.filter((e) => e.t);
}

function Heatmap({ ev, weeks = 12 }) {
  const today = new Date(); today.setHours(12, 0, 0, 0);
  const start = new Date(today.getTime() - (weeks * 7 - 1) * DAY);
  const counts = {}; ev.forEach((e) => { const k = String(e.t).slice(0, 10); counts[k] = (counts[k] || 0) + 1; });
  const mx = Math.max(1, ...Object.values(counts));
  const cells = [...Array(weeks * 7)].map((_, i) => { const d = iso(start.getTime() + i * DAY); return { d, n: counts[d] || 0 }; });
  const sz = 13, gap = 3;
  return (
    <svg viewBox={`0 0 ${weeks * (sz + gap)} ${7 * (sz + gap)}`} style={{ width: '100%', maxWidth: 520 }}>
      {cells.map((c, i) => <rect x={Math.floor(i / 7) * (sz + gap)} y={(i % 7) * (sz + gap)} width={sz} height={sz} rx="2" fill={c.n ? 'var(--brass)' : 'var(--line)'} opacity={c.n ? 0.25 + 0.75 * (c.n / mx) : 1}><title>{`${c.d}: ${c.n}`}</title></rect>)}
    </svg>
  );
}

function Line({ pts, lo = 0, hi = 1, fmt = (v) => `${Math.round(v * 100)}%`, invert }) {
  if (pts.length < 2) return <p class="small muted">Not enough data yet ({pts.length} point{pts.length === 1 ? '' : 's'}).</p>;
  const W = 300, H = 80;
  const x = (i) => 4 + (i * (W - 8)) / (pts.length - 1), y = (v) => H - 6 - ((v - lo) / Math.max(1e-9, hi - lo)) * (H - 14);
  const last = pts[pts.length - 1], first = pts[0];
  const better = invert ? last.v <= first.v : last.v >= first.v;
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 90 }} preserveAspectRatio="none">
        <path d={pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ')} fill="none" stroke={better ? 'var(--green)' : 'var(--brass)'} stroke-width="1.8" />
      </svg>
      <p class="small muted" style={{ margin: 0 }}>{pts[0].d} → {last.d} · <span>first</span> {fmt(first.v)} · <span>latest</span> {fmt(last.v)}</p>
    </div>
  );
}

// rolling series per day
function rolling(ev, f, win = 20) {
  const out = []; const buf = [];
  ev.slice().sort((a, b) => (a.t < b.t ? -1 : 1)).forEach((e) => { buf.push(f(e)); if (buf.length > win) buf.shift(); out.push({ d: String(e.t).slice(0, 10), v: buf.reduce((a, b) => a + b, 0) / buf.length }); });
  // one point per day (last of day)
  const m = new Map(); out.forEach((p) => m.set(p.d, p));
  return [...m.values()];
}

export default function Analytics() {
  const s = useStore();
  const evAll = useMemo(() => allEvents(s), [s]);
  const [range, setRangeV] = useState(() => { try { return +(localStorage.getItem('sg-an-range') || 0) || 0; } catch (e) { return 0; } });
  const setRange = (r) => { setRangeV(r); try { localStorage.setItem('sg-an-range', String(r)); } catch (e) {} };
  const since = range ? Date.now() - range * DAY : 0;
  const ev = range ? evAll.filter((e) => new Date(e.t).getTime() >= since) : evAll;
  const gaze = ev.filter((e) => e.src === 'gaze');
  const lab = ev.filter((e) => e.src === 'lab');
  const bayes = ev.filter((e) => e.src === 'bayes' && e.err != null);
  const studio = ev.filter((e) => e.src === 'studio');
  const reads = allReads(s);
  const diag = bayes.reduce((a, e) => { if (e.diag) a[e.diag] = (a[e.diag] || 0) + 1; return a; }, {});
  const gazeEx = gaze.reduce((a, e) => { const k = e.ex || '?'; a[k] = a[k] || { n: 0, ok: 0 }; a[k].n++; if (e.ok) a[k].ok++; return a; }, {});
  const ms = lab.filter((e) => e.ms);
  const last30 = ev.filter((e) => Date.now() - new Date(e.t) < 30 * DAY);
  const activeDays = new Set(last30.map((e) => String(e.t).slice(0, 10))).size;
  const gymBy = DRILLS.map((d) => ({ d, n: ((s.gym || {})[d.id] || []).filter((e) => !range || new Date(e.t).getTime() >= since).length })).filter((x) => x.n).sort((a, b) => b.n - a.n);
  return (
    <div class="screen">
      <Header back title="Performance analytics" kicker="17 · Analytics terminal" />
      <div class="an-range" role="group" aria-label="Time range">
        <span class="small muted">Time range</span>
        {[[7, '7 days'], [30, '30 days'], [90, '90 days'], [0, 'All time']].map(([k, l]) => <button class={`chip ${range === k ? 'on' : ''}`} aria-pressed={range === k} onClick={() => setRange(k)}>{l}</button>)}
        <span class="small muted">{range ? `${ev.length} of ${evAll.length} records` : `${evAll.length} records`}</span>
      </div>
      <div class="cc-grid">
        <section class="widget w-wide">
          <div class="widget-h"><h3>Practice volume · 12 weeks</h3></div>
          <Heatmap ev={evAll} />
          <div class="metric-row" style={{ marginTop: 8 }}>
            <div><span class="big-num">{evAll.length}</span><small>records total</small></div>
            <div><span class="big-num">{last30.length}</span><small>last 30 days</small></div>
            <div><span class="big-num">{activeDays}/30</span><small>active days</small></div>
          </div>
        </section>
        <section class="widget"><div class="widget-h"><h3>Gaze reading accuracy (rolling 20)</h3></div><Line pts={rolling(gaze, (e) => (e.ok ? 1 : 0))} /></section>
        <section class="widget"><div class="widget-h"><h3>Live reading accuracy (rolling 20)</h3></div><Line pts={rolling(lab, (e) => (e.ok ? 1 : 0))} /></section>
        <section class="widget"><div class="widget-h"><h3>Bayes error (rolling 20, lower is better)</h3></div><Line pts={rolling(bayes, (e) => Math.abs(e.err))} invert fmt={(v) => `±${Math.round(v * 100)} pts`} /></section>
        <section class="widget"><div class="widget-h"><h3>Calibration · Brier (rolling 20, lower is better)</h3></div><p class="small muted" style={{ margin: '0 0 4px' }}>All resolved reads (not filtered by range).</p><Line pts={rolling(reads.map((r, i) => ({ t: String(i).padStart(6, '0'), r })), (e) => (e.r.p - e.r.o) ** 2).map((p, i) => ({ d: `#${i + 1}`, v: p.v }))} hi={0.5} invert fmt={(v) => v.toFixed(3)} /></section>
        <section class="widget"><div class="widget-h"><h3>Art studio · museum points caught</h3></div><Line pts={rolling(studio, (e) => e.r, 5)} /></section>
        <section class="widget"><div class="widget-h"><h3>Response time · live reading</h3></div>{ms.length ? <Line pts={rolling(ms, (e) => e.ms / 1000)} lo={0} hi={Math.max(...ms.map((e) => e.ms / 1000))} invert fmt={(v) => `${v.toFixed(1)} s`} /> : <p class="small muted">No timed answers yet.</p>}</section>
        <section class="widget">
          <div class="widget-h"><h3>Error taxonomy · Bayes</h3></div>
          {Object.keys(diag).length ? <ul class="obj-list">{Object.entries(diag).sort((a, b) => b[1] - a[1]).map(([k, n]) => <li><span>{{ close: 'Within 5 points', 'base-rate-neglect': 'Base-rate neglect', 'ignored-evidence': 'Ignored the evidence', 'too-high': 'Too high', 'too-low': 'Too low' }[k] || k}</span><small>{n}</small></li>)}</ul> : <p class="small muted">No Bayes practice yet.</p>}
        </section>
        <section class="widget">
          <div class="widget-h"><h3>Gaze lab by exercise</h3></div>
          {Object.keys(gazeEx).length ? <ul class="obj-list">{Object.entries(gazeEx).sort((a, b) => b[1].n - a[1].n).map(([k, v]) => <li><span>{k}</span><small>{Math.round((v.ok / v.n) * 100)}% · {v.n}</small></li>)}</ul> : <p class="small muted">No gaze exercises yet.</p>}
        </section>
        <section class="widget w-wide">
          <div class="widget-h"><h3>Observation Gym · sessions per game</h3></div>
          {gymBy.length ? <ul class="obj-list">{gymBy.map((x) => <li><span>{x.d.name}</span><small>{x.n}×</small></li>)}</ul> : <p class="small muted">No gym sessions yet.</p>}
        </section>
      </div>
      <p class="small muted" style={{ marginTop: 10 }}>No IQ scores, percentiles or rankings: only your own records, computed on this device.</p>
    </div>
  );
}
