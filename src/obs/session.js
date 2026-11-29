// Observation engine — settings, exercise choice, session state and result recording.
// The running session lives in memory and sessionStorage (not in the URL), so folding / unfolding the
// phone, resizing the window or switching language never restarts an exercise or its timer.
import { getState, update } from '../store.js';
import { rng, levelParams } from './core.js';
import { makeScene, SCENE_KINDS } from './scene.js';
import { makeTable, TABLE_KINDS } from './tables.js';
import { check } from './score.js';

export const SCENE_MODES = ['recall', 'direct', 'compare'];
export const TABLE_MODES = ['recall', 'direct', 'missing', 'change', 'reconstruct'];
export const OBS_TIMES = [5, 10, 15, 30, 45, 60, 90, 120, 180, 0]; // 0 = unlimited
export const DEF = {
  level: 3, adaptive: true, observe: -1 /* -1 = level default */, recall: 0, feedback: 'end', exam: false,
  cont: 'auto' /* auto · manual · batch */, autoDelay: 8, lang: 'ui', distract: 'auto',
  scenes: [...SCENE_KINDS], tables: [...TABLE_KINDS], sceneModes: [...SCENE_MODES], tableModes: [...TABLE_MODES], mix: 'both',
};
export const settingsOf = (s) => ({ ...DEF, ...((s.obs && s.obs.settings) || {}) });
export function setSettings(patch) {
  update((st) => { st.obs = st.obs || {}; st.obs.settings = { ...settingsOf(st), ...patch }; });
}
export const exId = (ex) => `${ex.fam}:${ex.kind}:${ex.mode}:${ex.level}:${ex.seed}`;
export const parseId = (id) => { const [fam, kind, mode, level, seed] = id.split(':'); return { fam, kind, mode, level: +level, seed: +seed }; };

const cache = new Map();
export function build(ex) {
  const id = exId(ex);
  if (cache.has(id)) return cache.get(id);
  const m = ex.fam === 'scene' ? makeScene(ex.kind, ex.seed, ex.level, ex.mode) : makeTable(ex.kind, ex.seed, ex.level, ex.mode);
  if (cache.size > 30) cache.delete(cache.keys().next().value);
  cache.set(id, m);
  return m;
}

// next unseen exercise: seeds come from a counter that only ever goes up
export function nextExercise(cfg = {}) {
  const s = getState();
  const st = settingsOf(s);
  let seed = 0;
  update((x) => { x.obs = x.obs || {}; x.obs.seed = (x.obs.seed || 1000) + 1; seed = x.obs.seed; });
  const r = rng(seed * 7919);
  const fam = cfg.fam || (st.mix === 'scenes' ? 'scene' : st.mix === 'tables' ? 'table' : r.chance(0.5) ? 'scene' : 'table');
  const kinds = fam === 'scene' ? (st.scenes.length ? st.scenes : SCENE_KINDS) : (st.tables.length ? st.tables : TABLE_KINDS);
  const modes = fam === 'scene' ? (st.sceneModes.length ? st.sceneModes : ['recall']) : (st.tableModes.length ? st.tableModes : ['recall']);
  const kind = cfg.kind || r.pick(kinds);
  const mode = cfg.mode || r.pick(modes);
  return { fam, kind, mode, level: cfg.level || st.level, seed };
}

// ---- session (memory + sessionStorage) ----
let S = null;
const KEY = 'obs-session-v1';
export function getSession() {
  if (S) return S;
  try { S = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) { S = null; }
  return S;
}
export function saveSession(next) {
  S = next;
  try { next ? sessionStorage.setItem(KEY, JSON.stringify(next)) : sessionStorage.removeItem(KEY); } catch (e) {}
  window.dispatchEvent(new Event('obs-session'));
}
export function startSession(cfg = {}) {
  const queue = cfg.review ? [...cfg.review] : null;
  const ex = queue ? parseId(queue.shift()) : nextExercise(cfg);
  saveSession({ cfg, queue, ex, phase: 'start', answers: {}, checked: {}, times: {}, log: [], n: 1, started: Date.now() });
}
export function observeSeconds(ex) {
  const st = settingsOf(getState());
  if (ex.mode === 'direct') return 0;
  if (st.observe === -1) return levelParams(ex.level).observe;
  return st.observe; // 0 = unlimited
}

const CAT = { count: 'count', color: 'color', position: 'position', relative: 'position', orientation: 'orientation', sequence: 'sequence', numeric: 'number', cell: 'number', calc: 'calc', max: 'number', min: 'number', row: 'number', missing: 'missed', identify: 'missed', background: 'missed', change: 'change', reconstruct: 'number' };
export const CATS = {
  count: ['Incorrect count', 'Yanlış sayım'], color: ['Incorrect colour', 'Yanlış renk'], position: ['Incorrect position', 'Yanlış konum'], orientation: ['Incorrect orientation', 'Yanlış yön'],
  sequence: ['Incorrect sequence', 'Yanlış sıra'], number: ['Numerical recall error', 'Sayı hatırlama hatası'], calc: ['Calculation error', 'Hesap hatası'], missed: ['Missed or confused object', 'Gözden kaçan / karıştırılan nesne'], change: ['Missed change', 'Kaçırılan değişiklik'],
};

// score an exercise, store the result and the mistakes; returns the result
export function recordResult(sess, model) {
  const ex = sess.ex;
  const id = exId(ex);
  const per = model.questions.map((q) => {
    const c = check(q, sess.answers[q.id]);
    return { qid: q.id, fam: q.fam, type: q.type, ok: c.ok, score: c.score, ms: sess.times[q.id] || 0, detail: c.detail || null, blank: !!c.blank };
  });
  const score = per.reduce((a, b) => a + b.score, 0) / Math.max(1, per.length);
  const s0 = getState();
  const first = !((s0.obs && s0.obs.seen) || {})[id];
  const rec = { t: Date.now(), d: new Date().toISOString().slice(0, 10), id, fam: ex.fam, kind: ex.kind, mode: ex.mode, level: ex.level, score, n: per.length, ok: per.filter((x) => x.ok).length, per, first, obsSec: sess.obsUsed || 0, review: !!(sess.cfg && sess.cfg.review) };
  const st = settingsOf(s0);
  update((x) => {
    x.obs = x.obs || {};
    const o = x.obs;
    o.history = [...(o.history || []), rec].slice(-2000);
    o.seen = o.seen || {};
    o.seen[id] = (o.seen[id] || 0) + 1;
    const wrong = per.filter((p) => !p.ok).map((p) => ({ t: rec.t, id, qid: p.qid, fam: p.fam, cat: CAT[p.fam] || 'missed', answer: sess.answers[p.qid] ?? null, level: ex.level, ms: p.ms, obsSec: rec.obsSec, prev: (o.mistakes || []).filter((m) => m.id === id && m.qid === p.qid).length }));
    o.mistakes = [...(o.mistakes || []), ...wrong].slice(-1000);
    if (st.adaptive && !rec.review) {
      const lv = (o.settings && o.settings.level) || st.level;
      const nl = score >= 0.85 ? Math.min(20, lv + 1) : score < 0.5 ? Math.max(1, lv - 1) : lv;
      o.settings = { ...settingsOf(x), level: nl };
    }
  });
  return rec;
}
