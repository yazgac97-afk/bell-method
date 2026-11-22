// Versioned data migrations for the local store (localStorage key 'bell-method-v1' — the key itself never changes).
// Rules: never delete or rename a user field; only add fields with safe defaults; snapshot before migrating;
// every step is idempotent and validated. Old records stay readable by old screens.

export const SCHEMA = 2;
export const BACKUP_PREFIX = 'bell-method-backup-';

const STEPS = {
  // 1 -> 2: Ultimate Edition (9.0). Adds containers for the new labs and per-record optional fields.
  2(s) {
    s.settings = s.settings || {};
    if (!s.settings.tone) s.settings.tone = s.settings.theme === 'light' ? 'light' : 'midnight';
    s.settings.keymap = s.settings.keymap || {};
    s.settings.dash = s.settings.dash || { hidden: [], collapsed: [], order: [] };
    s.settings.train = s.settings.train || { minutes: 20 };
    s.settings.gamify = s.settings.gamify || { confetti: true, sound: s.settings.sound !== false };
    s.bayes = s.bayes || { log: [] };
    s.field = s.field || [];
    s.journal = s.journal || [];
    s.sessions = s.sessions || [];
    // predictions: keep every original field; add optional structure used by the calibration lab
    (s.predictions || []).forEach((p) => {
      if (p.kind == null) p.kind = 'binary';
      if (p.outcomeDef == null) p.outcomeDef = '';
      if (p.void == null) p.void = false;
    });
  },
};

export function validate(s) {
  const errs = [];
  if (!s || typeof s !== 'object') return ['state is not an object'];
  ['days', 'reviews'].forEach((k) => { if (s[k] && typeof s[k] !== 'object') errs.push(`${k} not an object`); });
  ['paintings', 'people', 'predictions', 'tests', 'baselines', 'spaces'].forEach((k) => { if (s[k] && !Array.isArray(s[k])) errs.push(`${k} not an array`); });
  (Array.isArray(s.predictions) ? s.predictions : []).forEach((p, i) => { if (typeof p.p !== 'number' && !p.probs) errs.push(`prediction ${i} has no probability`); });
  return errs;
}

// count the user's records so a migration can prove nothing was lost
export function census(s) {
  const n = (x) => (Array.isArray(x) ? x.length : x && typeof x === 'object' ? Object.keys(x).length : 0);
  const gym = Object.values(s.gym || {}).reduce((a, l) => a + (Array.isArray(l) ? l.length : 0), 0);
  return {
    days: n(s.days), paintings: n(s.paintings), people: n(s.people), predictions: n(s.predictions), reviews: n(s.reviews),
    tests: n(s.tests), baselines: n(s.baselines), spaces: n(s.spaces), gym, gaze: ((s.gaze || {}).log || []).length,
  };
}

export function migrate(raw, { storage, now = new Date() } = {}) {
  const s = JSON.parse(JSON.stringify(raw));
  const from = s.schema || 1;
  if (from >= SCHEMA) return { state: s, from, to: from, migrated: false };
  const before = census(s);
  // snapshot first (only once per source version)
  if (storage) {
    const key = `${BACKUP_PREFIX}v${from}`;
    try { if (!storage.getItem(key)) storage.setItem(key, JSON.stringify({ at: now.toISOString(), schema: from, data: raw })); } catch (e) { /* storage full: continue, user can export manually */ }
  }
  const pre = validate(s);
  if (pre.length) return { state: raw, from, to: from, migrated: false, error: pre.join('; ') };
  try { for (let v = from + 1; v <= SCHEMA; v++) STEPS[v](s); } catch (e) { return { state: raw, from, to: from, migrated: false, error: String(e) }; }
  s.schema = SCHEMA;
  const after = census(s);
  const lost = Object.keys(before).filter((k) => after[k] < before[k]);
  const errs = validate(s);
  if (lost.length || errs.length) return { state: raw, from, to: from, migrated: false, error: [...lost.map((k) => `lost ${k}`), ...errs].join('; ') };
  return { state: s, from, to: SCHEMA, migrated: true, census: after };
}

export function listBackups(storage) {
  const out = [];
  try {
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (k && k.startsWith(BACKUP_PREFIX)) { const o = JSON.parse(storage.getItem(k)); out.push({ key: k, at: o.at, schema: o.schema, census: census(o.data) }); }
    }
  } catch (e) { /* ignore */ }
  return out.sort((a, b) => (a.at < b.at ? 1 : -1));
}

export function readBackup(storage, key) {
  try { return JSON.parse(storage.getItem(key)).data; } catch (e) { return null; }
}
