// Transparent scoring rules for every answer type.
import { parseNum } from './numfmt.js';
export { parseNum };
const normTime = (s) => String(s || '').trim().replace('.', ':').replace(/^0(\d:)/, '$1');

// answer state for the record: answered · blank · invalid (not a number) — 'unknown', 'skipped' and 'timeout' come from the session flags
export function answerState(q, a, flag) {
  if (flag) return flag;
  if (a == null || a === '' || (Array.isArray(a) && !a.length && q.type !== 'tap' && q.type !== 'cells')) return 'blank';
  if (q.type === 'num' && !Number.isFinite(parseNum(a))) return 'invalid';
  return 'answered';
}

// returns { ok, score (0..1), detail }
export function check(q, a) {
  if (a == null || a === '' || (Array.isArray(a) && !a.length && q.type !== 'tap' && q.type !== 'cells')) return { ok: false, score: 0, blank: true };
  // ties: every choice whose value equals the best one is accepted (q.accept is filled when the model is built)
  if (q.type === 'mc') { const ok = a === q.answer || (q.accept || []).includes(a); return { ok, score: ok ? 1 : 0 }; }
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
