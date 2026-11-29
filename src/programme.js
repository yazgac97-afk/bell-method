// Programme position and streak — pure functions (no store, no DOM) so they can be unit-tested.
// The programme moves one day at a time with the user: today's programme day is the day after the
// last one worked on, or that same day if it was started today. Nothing is skipped when a day is missed.

const CORE_KEYS = ['painting', 'people', 'predict', 'review'];
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); };
const dayNum = (start, today) => Math.round((new Date(today + 'T12:00:00') - new Date(start + 'T12:00:00')) / 86400000) + 1;
const key = (w, n) => `w${w}d${n}`;

export function positionOf(s, weeks, today) {
  const total = weeks * 7;
  const d = dayNum(s.settings.startDate, today);
  if (d < 1) return { week: 1, n: 1, before: true, after: false, behind: 0 };
  let last = -1;
  let lastAt = null;
  for (let i = total - 1; i >= 0; i--) {
    const r = (s.days || {})[key(Math.floor(i / 7) + 1, (i % 7) + 1)];
    if (r && r.core && Object.values(r.core).some(Boolean)) { last = i; lastAt = r.at || null; break; }
  }
  let idx;
  let after = false;
  if (last < 0) idx = 0;
  else if (lastAt === today) idx = last;
  else if (last >= total - 1) { idx = total - 1; after = true; }
  else idx = last + 1;
  const cal = Math.min(d, total) - 1;
  return { week: Math.floor(idx / 7) + 1, n: (idx % 7) + 1, before: false, after, behind: Math.max(0, cal - idx), calWeek: Math.floor(cal / 7) + 1, calN: (cal % 7) + 1 };
}

export function streakOf(s, today) {
  const dates = new Set();
  for (const [k, r] of Object.entries(s.days || {})) {
    const m = /^w(\d+)d(\d+)$/.exec(k);
    if (!m || !r || !r.core || !CORE_KEYS.every((x) => r.core[x])) continue;
    dates.add(r.doneOn || addDays(s.settings.startDate, (+m[1] - 1) * 7 + (+m[2] - 1)));
  }
  let count = 0;
  let x = dates.has(today) ? today : addDays(today, -1);
  while (dates.has(x)) { count++; x = addDays(x, -1); }
  return count;
}
