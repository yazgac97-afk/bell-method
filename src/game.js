// Game layer: stars per play, daily quests, badges. Everything derives from saved data,
// plus s.quests (date -> completed quest ids) and s.badges (id -> date) for unlock moments.
import { update, dayRec, dayKey, allReads, streak } from './store.js';
import { extrasDoneCount, customExtras } from './extras.js';

const today = () => new Date().toISOString().slice(0, 10);

// ---------- stars ----------
// higher-is-better thresholds, or per-level arrays for lower-is-better (seconds)
const STAR = {
  schulte: { lower: [[30, 20, 14], [50, 35, 25], [80, 55, 40]] },
  odd: { lower: [[4, 2.5, 1.5], [5, 3, 2], [6, 4, 2.5]] },
  change: { lower: [[15, 8, 4], [20, 12, 6], [25, 15, 8]] },
  stroop: { higher: [15, 25, 35] },
  corsi: { higher: [4, 5, 7] },
  estimate: { near: [30, 20, 8], target: 80 },
  mirror: { higher: [60, 80, 95] },
  nback: { higher: [60, 75, 90] },
  gonogo: { higher: [70, 85, 95] },
};
export function starsFor(id, score, level = 1) {
  if (score == null) return 0;
  const t = STAR[id] || { higher: [50, 75, 90] };
  if (t.lower) { const th = t.lower[(level || 1) - 1]; return th.filter((x) => score <= x).length; }
  if (t.near) return t.near.filter((x) => Math.abs(score - t.target) <= x).length;
  return t.higher.filter((x) => score >= x).length;
}
export function starTargets(id, level = 1) {
  const t = STAR[id] || { higher: [50, 75, 90] };
  if (t.lower) return { kind: 'lower', vals: t.lower[level - 1] };
  if (t.near) return { kind: 'near', vals: t.near };
  return { kind: 'higher', vals: t.higher };
}
// best stars per drill per level: {drillId: [s1,s2,s3]}
export function bestStars(s) {
  const out = {};
  Object.entries(s.gym || {}).forEach(([id, list]) => {
    const b = [0, 0, 0];
    list.forEach((r) => { const l = (r.level || 1) - 1; b[l] = Math.max(b[l], starsFor(id, r.score, r.level)); });
    out[id] = b;
  });
  return out;
}
export function totalStars(s) {
  return Object.values(bestStars(s)).reduce((a, b) => a + b[0] + b[1] + b[2], 0);
}
export function playXP(s) {
  let xp = 0;
  Object.entries(s.gym || {}).forEach(([id, list]) => list.forEach((r) => { xp += 5 + 2 * starsFor(id, r.score, r.level); }));
  return xp;
}

// ---------- quests ----------
function playsOn(s, date) {
  const out = [];
  Object.entries(s.gym || {}).forEach(([id, list]) => list.forEach((r) => { if (r.t.slice(0, 10) === date) out.push({ id, ...r }); }));
  return out;
}
const CAT_OF = {}; // filled by registerDrills
export function registerDrills(drills) { drills.forEach((d) => { CAT_OF[d.id] = d.cat; }); }

export const QUESTS = [
  { id: 'play3', text: 'Play 3 gym games', xp: 20, f: (c) => [c.plays.length, 3] },
  { id: 'play6', text: 'Play 6 gym games', xp: 35, f: (c) => [c.plays.length, 6] },
  { id: 'star3', text: 'Earn ★★★ in any game', xp: 30, f: (c) => [c.plays.some((p) => starsFor(p.id, p.score, p.level) === 3) ? 1 : 0, 1] },
  { id: 'stars6', text: 'Collect 6 stars today', xp: 25, f: (c) => [Math.min(6, c.plays.reduce((a, p) => a + starsFor(p.id, p.score, p.level), 0)), 6] },
  { id: 'cats3', text: 'Play games from 3 different skills', xp: 25, f: (c) => [new Set(c.plays.map((p) => CAT_OF[p.id])).size, 3] },
  { id: 'extras2', text: 'Do 2 optional extras', xp: 25, f: (c) => [c.extras, 2] },
  { id: 'extras1', text: 'Do 1 optional extra and write a note', xp: 20, f: (c) => [c.extraNotes, 1] },
  { id: 'core4', text: 'Finish all 4 core drills', xp: 30, f: (c) => [c.core, 4] },
  { id: 'cases3', text: 'Solve 3 case files', xp: 30, f: (c) => [Math.min(3, c.plays.filter((p) => p.id === 'cases').reduce((a, p) => a + (p.solved || 0), 0)), 3] },
  { id: 'memory2', text: 'Play 2 memory games', xp: 20, f: (c) => [c.plays.filter((p) => CAT_OF[p.id] === 'memory').length, 2] },
  { id: 'people2', text: 'Play 2 people & scenes games', xp: 20, f: (c) => [c.plays.filter((p) => CAT_OF[p.id] === 'people').length, 2] },
  { id: 'hard', text: 'Play any game on Hard', xp: 25, f: (c) => [c.plays.some((p) => p.level === 3) ? 1 : 0, 1] },
  { id: 'pb', text: 'Beat one of your personal bests', xp: 35, f: (c) => [c.pb ? 1 : 0, 1] },
  { id: 'workout', text: "Finish today's 3-game workout", xp: 30, f: (c) => [c.workout, 3] },
];
export const CHEST_XP = 50;

function seed(str) { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; }
export function questsFor(date) {
  let h = seed('q' + date);
  const pool = QUESTS.slice(), out = [];
  while (out.length < 3) { h = (Math.imul(h, 1103515245) + 12345) >>> 0; out.push(pool.splice(h % pool.length, 1)[0]); }
  return out;
}
export function questCtx(s, pos, workoutIds) {
  const d = today();
  const plays = playsOn(s, d);
  const rec = dayRec(s, pos.week, pos.n);
  const ex = (s.extras || {})[dayKey(pos.week, pos.n)] || {};
  const doneIds = Object.keys(ex.done || {});
  // personal best today: a play today better than every play before it
  let pb = false;
  Object.entries(s.gym || {}).forEach(([id, list]) => {
    list.forEach((r, i) => {
      if (r.t.slice(0, 10) !== d || i === 0) return;
      const prev = list.slice(0, i).map((x) => x.score);
      const lower = ['schulte', 'odd', 'change'].includes(id);
      if (id === 'estimate') return;
      if (lower ? r.score < Math.min(...prev) : r.score > Math.max(...prev)) pb = true;
    });
  });
  return {
    plays, pb,
    extras: doneIds.length,
    extraNotes: doneIds.filter((k) => ((ex.notes || {})[k] || '').trim().length > 2).length,
    core: ['painting', 'people', 'predict', 'review'].filter((k) => rec.core[k]).length,
    workout: (workoutIds || []).filter((id) => plays.some((p) => p.id === id)).length,
  };
}
export function questStatus(s, pos, workoutIds) {
  const c = questCtx(s, pos, workoutIds);
  return questsFor(today()).map((q) => { const [have, need] = q.f(c); return { ...q, have: Math.min(have, need), need, done: have >= need }; });
}
export function questXP(s) {
  let xp = 0;
  Object.values(s.quests || {}).forEach((ids) => {
    ids.forEach((id) => { if (id === 'chest') xp += CHEST_XP; else { const q = QUESTS.find((x) => x.id === id); if (q) xp += q.xp; } });
  });
  return xp;
}

// ---------- badges ----------
const plays = (s) => Object.values(s.gym || {}).reduce((a, l) => a + l.length, 0);
const best = (s, id) => Math.max(-Infinity, ...((s.gym || {})[id] || []).map((r) => r.score));
const daysWithWorkout = (s) => Object.keys(s.quests || {}).filter((d) => (s.quests[d] || []).includes('chest')).length;
export const BADGES = [
  { id: 'first', icon: '🎯', name: 'First shot', hint: 'Play any gym game', ok: (s) => plays(s) >= 1 },
  { id: 'g25', icon: '🏋️', name: 'Regular', hint: 'Play 25 gym games', ok: (s) => plays(s) >= 25 },
  { id: 'g100', icon: '💪', name: 'Gym rat', hint: 'Play 100 gym games', ok: (s) => plays(s) >= 100 },
  { id: 'g500', icon: '🦾', name: 'Machine', hint: 'Play 500 gym games', ok: (s) => plays(s) >= 500 },
  { id: 'allgames', icon: '🗺️', name: 'Explorer', hint: 'Try every game at least once', ok: (s, ctx) => ctx.drills.every((d) => ((s.gym || {})[d.id] || []).length) },
  { id: 's10', icon: '⭐', name: 'Rising star', hint: 'Collect 10 stars', ok: (s) => totalStars(s) >= 10 },
  { id: 's40', icon: '🌟', name: 'Constellation', hint: 'Collect 40 stars', ok: (s) => totalStars(s) >= 40 },
  { id: 's100', icon: '✨', name: 'Galaxy', hint: 'Collect 100 stars', ok: (s) => totalStars(s) >= 100 },
  { id: 'hard3', icon: '🔥', name: 'Hard boiled', hint: 'Get ★★★ on Hard in any game', ok: (s) => Object.values(bestStars(s)).some((b) => b[2] === 3) },
  { id: 'cases10', icon: '🔎', name: 'Case solver', hint: 'Solve 10 case files', ok: (s) => ((s.gym || {}).cases || []).reduce((a, r) => a + (r.solved || 0), 0) >= 10 },
  { id: 'casesall', icon: '🗂️', name: 'Closed files', hint: 'Solve 24 case files', ok: (s) => ((s.gym || {}).cases || []).reduce((a, r) => a + (r.solved || 0), 0) >= 24 },
  { id: 'caseperfect', icon: '🎩', name: 'Elementary', hint: 'Solve 5+ cases in one run without a miss', ok: (s) => ((s.gym || {}).cases || []).some((r) => r.score === 100 && (r.rounds || 0) >= 5) },
  { id: 'corsi7', icon: '🧠', name: 'Memory palace', hint: 'Remember a 7-square sequence', ok: (s) => best(s, 'corsi') >= 7 },
  { id: 'nb3', icon: '🌀', name: 'Three steps back', hint: 'Score 80%+ on 3-back (Hard)', ok: (s) => ((s.gym || {}).nback || []).some((r) => r.level === 3 && r.score >= 80) },
  { id: 'gng', icon: '🛑', name: 'Iron brakes', hint: 'Go / No-go with zero taps on STOP (Hard)', ok: (s) => ((s.gym || {}).gonogo || []).some((r) => r.level === 3 && r.fa === 0) },
  { id: 'emo', icon: '🎭', name: 'Face reader', hint: 'Emotion flash 90%+ on Hard', ok: (s) => ((s.gym || {}).emotions || []).some((r) => r.level === 3 && r.score >= 90) },
  { id: 'wit', icon: '👁️', name: 'Star witness', hint: 'Witness 100%', ok: (s) => best(s, 'witness') >= 100 },
  { id: 'q1', icon: '📜', name: 'Quest taker', hint: 'Complete a daily quest', ok: (s) => Object.values(s.quests || {}).some((l) => l.length) },
  { id: 'chest', icon: '🧰', name: 'Treasure', hint: 'Complete all 3 daily quests in a day', ok: (s) => daysWithWorkout(s) >= 1 },
  { id: 'chest7', icon: '👑', name: 'Week of gold', hint: 'Open the daily chest on 7 days', ok: (s) => daysWithWorkout(s) >= 7 },
  { id: 'ex1', icon: '🌱', name: 'Field work', hint: 'Do your first optional extra', ok: (s) => extrasDoneCount(s) >= 1 },
  { id: 'ex25', icon: '🌳', name: 'Field agent', hint: 'Do 25 optional extras', ok: (s) => extrasDoneCount(s) >= 25 },
  { id: 'ex100', icon: '🌲', name: 'Field marshal', hint: 'Do 100 optional extras', ok: (s) => extrasDoneCount(s) >= 100 },
  { id: 'own', icon: '✍️', name: 'House rules', hint: 'Create your own habit', ok: (s) => customExtras(s).length >= 1 },
  { id: 'st3', icon: '📅', name: 'Three in a row', hint: '3-day streak of core drills', ok: (s) => streak(s) >= 3 },
  { id: 'st7', icon: '🗓️', name: 'Full week', hint: '7-day streak of core drills', ok: (s) => streak(s) >= 7 },
  { id: 'paint5', icon: '🖼️', name: 'Gallery eye', hint: 'Log 5 paintings', ok: (s) => (s.paintings || []).length >= 5 },
  { id: 'reads20', icon: '⚖️', name: 'Calibrated', hint: 'Resolve 20 predictions or hypotheses', ok: (s) => allReads(s).length >= 20 },
  { id: 'owl', icon: '🦉', name: 'Night owl', hint: 'Play a game after 23:00', ok: (s) => Object.values(s.gym || {}).some((l) => l.some((r) => new Date(r.t).getHours() >= 23)) },
  { id: 'lark', icon: '🐦', name: 'Early bird', hint: 'Play a game before 07:00', ok: (s) => Object.values(s.gym || {}).some((l) => l.some((r) => new Date(r.t).getHours() < 7)) },
];
export const BADGE_XP = 25;
export function badgeXP(s) { return Object.keys(s.badges || {}).length * BADGE_XP; }

// Called after every state change (from App). Records newly completed quests and badges;
// returns messages to celebrate.
export function syncProgress(s, pos, workoutIds, drills) {
  const msgs = [];
  const d = today();
  const qs = questStatus(s, pos, workoutIds);
  const have = (s.quests || {})[d] || [];
  const newQ = qs.filter((q) => q.done && !have.includes(q.id));
  const chest = qs.every((q) => q.done) && !have.includes('chest');
  const newB = BADGES.filter((b) => !(s.badges || {})[b.id] && safe(() => b.ok(s, { drills })));
  if (!newQ.length && !chest && !newB.length) return msgs;
  update((st) => {
    st.quests = st.quests || {};
    st.quests[d] = [...(st.quests[d] || []), ...newQ.map((q) => q.id), ...(chest ? ['chest'] : [])];
    st.badges = st.badges || {};
    newB.forEach((b) => { st.badges[b.id] = new Date().toISOString(); });
  });
  newQ.forEach((q) => msgs.push(`Quest done: ${q.text} · +${q.xp} XP`));
  if (chest) msgs.push(`🧰 Daily chest opened · +${CHEST_XP} XP`);
  newB.forEach((b) => msgs.push(`${b.icon} Badge: ${b.name} · +${BADGE_XP} XP`));
  return msgs;
}
function safe(f) { try { return f(); } catch (e) { return false; } }
