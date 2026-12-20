// Observation engine — settings, exercise choice, session state and result recording.
// The running session lives in memory and sessionStorage (not in the URL), so folding / unfolding the
// phone, resizing the window or switching language never restarts an exercise or its timer.
import { getState, update } from '../store.js';
import { rng, levelParams } from './core.js';
import { makeScene, SCENE_KINDS } from './scene.js';
import { makeTable, TABLE_KINDS } from './tables.js';
import { check, answerState } from './score.js';
import { decimalsOf } from './numfmt.js';
import { missOf } from './explain.js';

// generator version: bump when a generator change would rebuild a seed differently (old records then keep their snapshot)
export const GEN_VERSION = 2;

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
// an exercise id rebuilds the exercise exactly; an optional sixth part keeps only one question template (skill drills)
export const exId = (ex) => `${ex.fam}:${ex.kind}:${ex.mode}:${ex.level}:${ex.seed}${ex.only ? `:${ex.only}` : ''}`;
export const parseId = (id) => { const [fam, kind, mode, level, seed, only] = id.split(':'); const ex = { fam, kind, mode, level: +level, seed: +seed }; if (only) ex.only = only; return ex; };
export const baseId = (id) => id.split(':').slice(0, 5).join(':');

// question template: the skill a question trains, independent of the numbers and names in it
export function tplOf(m, q) {
  if (m.mode && ['change', 'missing', 'reconstruct', 'compare'].includes(m.mode)) return `${m.kind}.${m.mode}`;
  if (!m.rows) return `${m.kind}.${q.fam}.${q.type}`;
  const cols = [...new Set((q.cells || []).map((c) => String(c[1]).replace(/^q\d$/, 'q')))].sort();
  return `${m.kind}.${q.fam}.${q.type}.${cols.join('+')}`;
}
function annotate(m) {
  m.questions.forEach((q) => {
    q.tpl = q.tpl || tplOf(m, q);
    if (q.type === 'num' && q.dp == null) {
      let dp = decimalsOf(q.answer);
      if (m.rows) for (const [ri, key] of q.cells || []) {
        if (m.rows[ri] && m.rows[ri][key] === q.answer) { const c = m.cols.find((x) => x.key === key); dp = m.rowDp && ['bid', 'ask'].includes(key) ? m.rows[ri].dp : (c && c.dp) || 0; break; }
      }
      if (q.tol) dp = Math.max(dp, Math.max(0, Math.round(-Math.log10(q.tol * 2))));
      q.dp = dp;
    }
    // ties in "highest / lowest" questions: accept every choice with the same value
    if (q.type === 'mc' && m.rows && (q.fam === 'max' || q.fam === 'min') && (q.cells || []).length === 1) {
      const [ri, key] = q.cells[0];
      const v = m.rows[ri][key];
      if (/^q\d$/.test(key)) q.accept = q.choices.map((c) => c.key).filter((k) => k !== q.answer && m.rows[ri][k] === v);
      else {
        const anchor = m.cols.find((c) => c.type === 'text' && m.rows.some((r) => r[c.key] === q.answer));
        if (anchor) q.accept = q.choices.map((c) => c.key).filter((k) => k !== q.answer && m.rows.some((r) => r[anchor.key] === k && r[key] === v));
      }
    }
  });
  return m;
}

const cache = new Map();
export function build(ex) {
  const id = exId(ex);
  if (cache.has(id)) return cache.get(id);
  const base = ex.only ? build({ ...ex, only: undefined }) : null;
  const m = base ? { ...base, questions: base.questions.filter((q) => q.tpl === ex.only) }
    : annotate(ex.fam === 'scene' ? makeScene(ex.kind, ex.seed, ex.level, ex.mode) : makeTable(ex.kind, ex.seed, ex.level, ex.mode));
  if (m.kind == null) m.kind = ex.kind;
  if (cache.size > 40) cache.delete(cache.keys().next().value);
  cache.set(id, m);
  return m;
}

const bumpSeed = () => { let seed = 0; update((x) => { x.obs = x.obs || {}; x.obs.seed = (x.obs.seed || 1000) + 1; seed = x.obs.seed; }); return seed; };
// a new exercise (new seed, same kind / mode / level) that contains the given question template
export function drillExercise(from, tpl) {
  for (let i = 0; i < 60; i++) {
    const ex = { fam: from.fam, kind: from.kind, mode: from.mode, level: from.level, seed: bumpSeed() };
    if (build(ex).questions.some((q) => q.tpl === tpl)) return { ...ex, only: tpl };
  }
  return null;
}

// next unseen exercise: seeds come from a counter that only ever goes up
export function nextExercise(cfg = {}) {
  const s = getState();
  const st = settingsOf(s);
  const seed = bumpSeed();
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
// cfg: { fam, kind, mode, level } · review: [ids] · replay: id (the same exercise again) ·
//      drill: { from: id, tpl, n } (n new exercises with that question template) · minutes: time budget
export function startSession(cfg = {}) {
  let queue = cfg.review ? [...cfg.review] : cfg.replay ? [cfg.replay] : null;
  let ex;
  if (cfg.drill) { ex = drillExercise(parseId(cfg.drill.from), cfg.drill.tpl); if (!ex) return false; }
  else ex = queue ? parseId(queue.shift()) : nextExercise(cfg);
  saveSession({ cfg, queue, ex, phase: 'start', answers: {}, flags: {}, checked: {}, times: {}, log: [], results: [], n: 1, started: Date.now(), drillLeft: cfg.drill ? (cfg.drill.n || 3) - 1 : null });
  return true;
}
// what comes after an exercise: another one, or the session summary
export function nextAfter(cur) {
  const c = cur.cfg || {};
  if (c.minutes && Date.now() - cur.started >= c.minutes * 60000) return null;
  if (c.drill) { if (!(cur.drillLeft > 0)) return null; return drillExercise(parseId(c.drill.from), c.drill.tpl); }
  if (cur.queue) return cur.queue.length ? parseId(cur.queue[0]) : null;
  return nextExercise(c);
}
export const attemptOf = (sess, seenBefore) => (sess.cfg && sess.cfg.drill ? 'transfer' : sess.cfg && sess.cfg.replay ? 'replay' : sess.cfg && sess.cfg.review ? 'review' : seenBefore ? 'replay' : 'first');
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
  const flags = sess.flags || {};
  const per = model.questions.map((q) => {
    const c = check(q, sess.answers[q.id]);
    const state = answerState(q, sess.answers[q.id], flags[q.id]);
    const miss = !c.ok && state === 'answered' ? missOf(model, q, sess.answers[q.id]) : null;
    return { qid: q.id, fam: q.fam, type: q.type, tpl: q.tpl, ok: c.ok, score: c.score, ms: sess.times[q.id] || 0, detail: c.detail || null, blank: !!c.blank, state, conf: miss ? miss.conf : null };
  });
  const score = per.reduce((a, b) => a + b.score, 0) / Math.max(1, per.length);
  const s0 = getState();
  const first = !((s0.obs && s0.obs.seen) || {})[baseId(id)];
  const att = attemptOf(sess, !first);
  const rec = { t: Date.now(), d: new Date().toISOString().slice(0, 10), id, fam: ex.fam, kind: ex.kind, mode: ex.mode, level: ex.level, score, n: per.length, ok: per.filter((x) => x.ok).length, per, first, att, gv: GEN_VERSION, obsSec: sess.obsUsed || 0, review: att !== 'first' };
  const st = settingsOf(s0);
  update((x) => {
    x.obs = x.obs || {};
    const o = x.obs;
    o.history = [...(o.history || []), rec].slice(-2000);
    o.seen = o.seen || {};
    o.seen[baseId(id)] = (o.seen[baseId(id)] || 0) + 1;
    const wrong = per.filter((p) => !p.ok).map((p) => ({ t: rec.t, id, qid: p.qid, fam: p.fam, tpl: p.tpl, cat: CAT[p.fam] || 'missed', answer: sess.answers[p.qid] ?? null, state: p.state, conf: p.conf, att, level: ex.level, ms: p.ms, obsSec: rec.obsSec, prev: (o.mistakes || []).filter((m) => m.id === id && m.qid === p.qid).length }));
    o.mistakes = [...(o.mistakes || []), ...wrong].slice(-1000);
    if (st.adaptive && !rec.review) {
      const lv = (o.settings && o.settings.level) || st.level;
      const nl = score >= 0.85 ? Math.min(20, lv + 1) : score < 0.5 ? Math.max(1, lv - 1) : lv;
      o.settings = { ...settingsOf(x), level: nl };
    }
  });
  return rec;
}
