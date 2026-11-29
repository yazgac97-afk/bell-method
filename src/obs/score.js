// Transparent scoring rules for every answer type.
export const parseNum = (v) => { if (v == null || v === '') return NaN; return Number(String(v).trim().replace(/\s/g, '').replace(',', '.').replace(/[^0-9.+-]/g, '')); };
const normTime = (s) => String(s || '').trim().replace('.', ':').replace(/^0(\d:)/, '$1');

// returns { ok, score (0..1), detail }
export function check(q, a) {
  if (a == null || (Array.isArray(a) && !a.length && q.type !== 'tap' && q.type !== 'cells')) return { ok: false, score: 0, blank: true };
  if (q.type === 'mc') return { ok: a === q.answer, score: a === q.answer ? 1 : 0 };
  if (q.type === 'num') { const v = parseNum(a); const ok = Number.isFinite(v) && Math.abs(v - q.answer) <= (q.tol || 0) + 1e-9; return { ok, score: ok ? 1 : 0 }; }
  if (q.type === 'text') { const ok = normTime(a).toLowerCase() === normTime(q.answer).toLowerCase(); return { ok, score: ok ? 1 : 0 }; }
  if (q.type === 'order') {
    const right = q.answer.filter((k, i) => a[i] === k).length;
    return { ok: right === q.answer.length, score: right / q.answer.length, detail: { right, of: q.answer.length } };
  }
  if (q.type === 'tap' || q.type === 'cells') {
    const want = new Set(q.answer), got = new Set(a || []);
    const hits = [...got].filter((x) => want.has(x)).length, wrong = got.size - hits;
    // one point per change found, minus one per false alarm, never below zero
    const score = Math.max(0, (hits - wrong) / want.size);
    return { ok: hits === want.size && wrong === 0, score, detail: { hits, wrong, of: want.size } };
  }
  return { ok: false, score: 0 };
}
