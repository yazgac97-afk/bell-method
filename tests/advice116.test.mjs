// 11.6 skill suggestion: only first attempts count, and a suggestion appears only when the records support it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { skillAdvice } from '../src/obs/advice.js';

const rec = (i, per, att = 'first') => ({ id: `table:orderbook:recall:3:${2000 + i}`, t: 1e12 + i, kind: 'orderbook', level: 3, att, per });
const q = (ok, extra = {}) => ({ qid: 'q0', ok, tpl: 'orderbook.cell.num.ask+asz', state: ok ? 'answered' : 'answered', ...extra });

test('fewer than 8 new questions → a starter round, no claim', () => {
  const a = skillAdvice({ history: [rec(1, [q(true), q(false)])] });
  assert.equal(a.kind, 'start'); assert.equal(a.n, 2);
});
test('"5 mistakes in the last 20, 3 of them the neighbouring row" is reported exactly', () => {
  const h = [];
  for (let i = 0; i < 6; i++) h.push(rec(i, [q(true), q(true), q(true), q(true)])); // older, right
  const per = [q(false, { conf: 'adjacent-row' }), q(false, { conf: 'adjacent-row' }), q(false, { conf: 'adjacent-row' }), q(false, { conf: 'same-row', tpl: 'orderbook.cell.num.bid' }), q(false, { state: 'unknown', conf: null })];
  h.push(rec(10, per)); // newest: 5 mistakes; together with the 15 newest right answers before it = last 20
  h.push(rec(99, [q(false, { conf: 'adjacent-row' })], 'replay')); // replays never count
  const a = skillAdvice({ history: h });
  assert.equal(a.n, 20);
  assert.equal(a.wrong.length, 5);
  assert.equal(a.kind, 'conf'); assert.equal(a.conf, 'adjacent-row'); assert.equal(a.hits.length, 3);
  assert.equal(a.info.what.tr, 'komşu satırdaki değeri yazdın');
  assert.equal(a.tpl, 'orderbook.cell.num.ask+asz');
});
test('no dominant confusion and no repeated question type → no specific claim', () => {
  const per = [q(false, { conf: 'absent', tpl: 'a' }), q(false, { conf: 'same-row', tpl: 'b' }), q(false, { conf: 'adjacent-row', tpl: 'c' }), q(false, { conf: 'elsewhere', tpl: 'd' }), q(false, { tpl: 'e' }), ...Array(5).fill(0).map(() => q(true))];
  assert.equal(skillAdvice({ history: [rec(1, per)] }).kind, 'spread');
});
test('all right → clean', () => { assert.equal(skillAdvice({ history: [rec(1, Array(10).fill(0).map(() => q(true)))] }).kind, 'clean'); });
test('old records without att count as new unless they were reviews', () => {
  const old = { id: 'table:fx:recall:3:5', t: 1, kind: 'fx', level: 3, first: true, review: false, per: Array(8).fill(0).map(() => q(true)) };
  const rev = { ...old, review: true, per: Array(8).fill(0).map(() => q(false, { conf: 'same-row' })) };
  assert.equal(skillAdvice({ history: [old, rev] }).kind, 'clean');
});
