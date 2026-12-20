import { useEffect, useState } from 'preact/hooks';
import { migrate, SCHEMA } from './migrate.js';
import { streakOf } from './programme.js';

const KEY = 'bell-method-v1';

const empty = () => ({
  version: 1,
  schema: SCHEMA,
  settings: { startDate: '2026-11-07', theme: 'dark', tone: 'spreader', themeV113: true, keymap: {}, dash: { hidden: [], collapsed: [], order: [] }, train: { minutes: 20 }, gamify: { confetti: true, sound: true } },
  days: {}, // 'w1d1' -> { core: {painting,people,predict,review}, special: {...}, lessons }
  paintings: [],
  people: [],
  predictions: [],
  reviews: {}, // date -> text
  tests: [],
  baselines: [],
  spaces: [],
  gym: {},
  bayes: { log: [] },
  field: [],
  journal: [],
  sessions: [],
});

export let lastMigration = null;
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty();
    const r = migrate(JSON.parse(raw), { storage: localStorage });
    if (r.error) console.warn('migration skipped:', r.error);
    const o = r.state;
    if (r.migrated) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
    lastMigration = r;
    // 11.3: switch once to the Spreader (TT Autospreader) theme; any later theme choice is kept
    if (o.settings && !o.settings.themeV113) { o.settings.tone = 'spreader'; o.settings.theme = 'dark'; o.settings.themeV113 = true; try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
    return { ...empty(), ...o, settings: { ...empty().settings, ...(o.settings || {}) } };
  } catch (e) {
    return empty();
  }
}

let state = load();
const subs = new Set();

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    /* storage full or unavailable */
  }
}

export function getState() {
  return state;
}

export function update(fn) {
  const next = JSON.parse(JSON.stringify(state));
  fn(next);
  state = next;
  save();
  subs.forEach((s) => s(state));
}

export function replaceAll(obj) {
  const r = migrate(obj, {});
  state = { ...empty(), ...r.state };
  save();
  subs.forEach((s) => s(state));
}

export function resetAll() {
  replaceAll(empty());
}

export function useStore() {
  const [s, setS] = useState(state);
  useEffect(() => {
    subs.add(setS);
    return () => subs.delete(setS);
  }, []);
  return s;
}

// ---------- helpers ----------
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export function todayISO(d = new Date()) {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return z.toISOString().slice(0, 10);
}

export function addDays(iso, n) {
  const d = new Date(iso + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return todayISO(d);
}

export function dayNumber(startISO, iso = todayISO()) {
  const a = new Date(startISO + 'T12:00:00');
  const b = new Date(iso + 'T12:00:00');
  return Math.round((b - a) / 86400000) + 1; // 1-based
}

export function fmtDate(iso) {
  const d = new Date(iso + 'T12:00:00');
  const tr = state && state.settings && state.settings.lang === 'tr';
  return d.toLocaleDateString(tr ? 'tr-TR' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

// a calendar date with its year, in the app language: "26 Ara 2026 Cmt" / "Sat 26 Dec 2026"
export function fmtDateLong(iso) {
  if (!iso) return '—';
  const d = new Date(String(iso).slice(0, 10) + 'T12:00:00');
  if (isNaN(d)) return String(iso);
  const tr = state && state.settings && state.settings.lang === 'tr';
  return d.toLocaleDateString(tr ? 'tr-TR' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}
export const uiLocale = () => (state && state.settings && state.settings.lang === 'tr' ? 'tr-TR' : 'en-GB');

export function dayKey(week, n) {
  return `w${week}d${n}`;
}

export function dateForDay(startISO, week, n) {
  return addDays(startISO, (week - 1) * 7 + (n - 1));
}

// The date that a programme day's entries are filed under: the date the day was first worked on.
// Older records (made before 11.1, calendar-paced) keep their calendar date; an untouched day uses today.
export function workDate(s, week, n) {
  const r = s.days[dayKey(week, n)];
  if (r && r.at) return r.at;
  if (r && r.core && Object.values(r.core).some(Boolean)) return dateForDay(s.settings.startDate, week, n);
  return todayISO();
}

export function dayRec(s, week, n) {
  return s.days[dayKey(week, n)] || { core: {}, special: {} };
}

export function setCore(week, n, key, val = true) {
  update((s) => {
    const k = dayKey(week, n);
    s.days[k] = s.days[k] || { core: {}, special: {} };
    s.days[k].core[key] = val;
    // additive stamps: first activity date and the date all four drills were done.
    // The programme position and the streak read these (older records fall back to the calendar date).
    if (val && !s.days[k].at) s.days[k].at = todayISO();
    const c = s.days[k].core;
    if (['painting', 'people', 'predict', 'review'].every((x) => c[x])) s.days[k].doneOn = s.days[k].doneOn || todayISO();
  });
}

export function setSpecial(week, n, patch) {
  update((s) => {
    const k = dayKey(week, n);
    s.days[k] = s.days[k] || { core: {}, special: {} };
    s.days[k].special = { ...s.days[k].special, ...patch };
  });
}

// ---------- scoring ----------
export function allReads(s) {
  const reads = [];
  s.predictions.forEach((p) => {
    if (p.outcome === 0 || p.outcome === 1) reads.push({ p: p.p / 100, o: p.outcome, kind: 'prediction', label: p.text, id: p.id });
  });
  s.people.forEach((pe) =>
    (pe.hypotheses || []).forEach((h) => {
      if (h.result === true || h.result === false) reads.push({ p: h.p / 100, o: h.result ? 1 : 0, kind: 'hypothesis', label: h.text });
    })
  );
  s.spaces.forEach((sp) =>
    (sp.inferences || []).forEach((h) => {
      if (h.result === true || h.result === false) reads.push({ p: h.p / 100, o: h.result ? 1 : 0, kind: 'hypothesis', label: h.text });
    })
  );
  return reads;
}

export function brier(reads) {
  if (!reads.length) return null;
  return reads.reduce((a, r) => a + (r.p - r.o) ** 2, 0) / reads.length;
}

export function hitRate(reads) {
  // a read is "right" when you leaned the correct way (p>0.5 & happened, or p<0.5 & didn't)
  const leaned = reads.filter((r) => r.p !== 0.5);
  if (!leaned.length) return null;
  const hits = leaned.filter((r) => (r.p > 0.5 ? r.o === 1 : r.o === 0)).length;
  return hits / leaned.length;
}

export function calibration(reads) {
  const buckets = [
    [0, 0.2],
    [0.2, 0.4],
    [0.4, 0.6],
    [0.6, 0.8],
    [0.8, 1.01],
  ];
  return buckets.map(([lo, hi]) => {
    const rs = reads.filter((r) => r.p >= lo && r.p < hi);
    return {
      label: `${Math.round(lo * 100)}–${Math.min(100, Math.round(hi * 100))}%`,
      n: rs.length,
      said: rs.length ? rs.reduce((a, r) => a + r.p, 0) / rs.length : null,
      happened: rs.length ? rs.reduce((a, r) => a + r.o, 0) / rs.length : null,
    };
  });
}

export function streak(s) {
  // consecutive dates on which a whole programme day was finished — see src/programme.js
  return streakOf(s, todayISO());
}
