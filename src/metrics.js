// Evidence-based metrics for the Command Center and analytics. Every number comes from stored records;
// a domain with no records reports null, never a made-up value.
import { allReads, brier } from './store.js';
import { DRILLS } from './screens/Gym.jsx';

const DAY = 86400000;
const iso = (d) => new Date(d).toISOString().slice(0, 10);

function gymEntries(s, cats) {
  const out = [];
  DRILLS.filter((d) => !cats || cats.includes(d.cat)).forEach((d) => ((s.gym || {})[d.id] || []).forEach((e) => out.push({ ...e, d })));
  return out.sort((a, b) => (a.t < b.t ? -1 : 1));
}

// improvement of a drill: last 5 vs first 5 sessions, signed so that positive = better
function drillTrend(list, d) {
  if (list.length < 6) return null;
  const avg = (a) => a.reduce((x, y) => x + y.score, 0) / a.length;
  const a = avg(list.slice(0, 5)), b = avg(list.slice(-5));
  if (!a) return null;
  const ch = (b - a) / Math.abs(a);
  return d.lower ? -ch : ch;
}

function gymDomain(s, cats, now) {
  const all = gymEntries(s, cats);
  const recent = all.filter((e) => now - new Date(e.t) < 14 * DAY).length;
  const trends = DRILLS.filter((d) => cats.includes(d.cat)).map((d) => drillTrend((s.gym || {})[d.id] || [], d)).filter((x) => x != null);
  const trend = trends.length ? trends.reduce((a, b) => a + b, 0) / trends.length : null;
  return { n: all.length, recent, trend, unit: 'sessions' };
}

function accuracy(log, now, days = 30) {
  const l = log.filter((r) => !r.t || now - new Date(r.t) < days * DAY);
  if (!l.length) return null;
  return l.filter((r) => r.ok).length / l.length;
}

export function skillDomains(s, now = Date.now()) {
  const gazeLog = (s.gaze || {}).log || [];
  const labLog = (s.lab || {}).log || [];
  const bl = (s.bayes || {}).log || [];
  const reads = allReads(s);
  const bErr = bl.length ? bl.slice(-30).reduce((a, r) => a + Math.abs(r.err || 0), 0) / Math.min(30, bl.length) : null;
  const cases = Object.values((s.lab || {}).cases || {});
  return [
    (() => { const st = s.studio || []; const acc = st.length ? st.slice(-10).reduce((a, h) => a + h.caught.length / Math.max(1, h.total), 0) / Math.min(10, st.length) : null; return { id: 'observation', name: 'Observation', n: (s.paintings || []).length + (s.spaces || []).length + st.length, acc, path: '/studio' }; })(),
    { id: 'attention', name: 'Attention', ...gymDomain(s, ['attention', 'speed'], now), path: '/gym' },
    { id: 'memory', name: 'Visual memory', ...gymDomain(s, ['memory'], now), path: '/gym' },
    { id: 'inference', name: 'Inference', n: labLog.length, acc: accuracy(labLog, now), path: '/lab/test' },
    { id: 'bayes', name: 'Bayesian reasoning', n: bl.length, err: bErr, path: '/bayes/practice' },
    { id: 'calibration', name: 'Calibration', n: reads.length, brier: brier(reads), path: '/calib/stats' },
    { id: 'behaviour', name: 'Human behaviour', n: gazeLog.length + (s.people || []).length, acc: accuracy(gazeLog, now), path: '/bakis' },
    { id: 'investigation', name: 'Investigation', n: cases.length, stars: cases.length ? cases.reduce((a, c) => a + (c.stars || 0), 0) / cases.length : null, path: '/lab/cases' },
    { id: 'awareness', name: 'Situational awareness', n: (s.field || []).length, path: '/field' },
  ];
}

// activity per day for the last `days` days (every stored, timestamped training record counts once)
export function activitySeries(s, days = 14, now = Date.now()) {
  const keys = [...Array(days)].map((_, i) => iso(now - (days - 1 - i) * DAY));
  const c = Object.fromEntries(keys.map((k) => [k, 0]));
  const add = (t) => { if (!t) return; const k = String(t).slice(0, 10); if (k in c) c[k]++; };
  Object.values(s.gym || {}).forEach((l) => (l || []).forEach((e) => add(e.t)));
  ((s.gaze || {}).log || []).forEach((e) => add(e.t));
  ((s.lab || {}).log || []).forEach((e) => add(e.t));
  ((s.bayes || {}).log || []).forEach((e) => add(e.t));
  (s.predictions || []).forEach((p) => add(p.made));
  (s.field || []).forEach((f) => add(f.t));
  (s.studio || []).forEach((f) => add(f.t));
  return keys.map((k) => ({ d: k, n: c[k] }));
}

export function personalRecords(s, limit = 4) {
  const out = [];
  DRILLS.forEach((d) => {
    const h = ((s.gym || {})[d.id] || []).map((x) => x.score);
    if (h.length < 3) return;
    const best = d.lower ? Math.min(...h) : Math.max(...h);
    out.push({ name: d.name, best, unit: d.unit, n: h.length, last: h[h.length - 1], isNew: h[h.length - 1] === best });
  });
  return out.sort((a, b) => b.n - a.n).slice(0, limit);
}

export const fmtPct = (x) => (x == null ? '—' : `${Math.round(x * 100)}%`);
