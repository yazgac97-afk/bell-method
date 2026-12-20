// 11.5 reference numbers from the development brief (Bayes, Brier) and the order-book explanation.
import test from 'node:test';
import assert from 'node:assert/strict';
import { combineLR, updateOdds } from '../src/bayes.js';
import { brierBinary } from '../src/calib.js';
import { fmtN, parseNum } from '../src/obs/numfmt.js';
import { makeTable } from '../src/obs/tables.js';
import { missOf } from '../src/obs/explain.js';
import { answerState, check } from '../src/obs/score.js';

const r2 = (x) => Math.round(x * 10000) / 100; // → percent with 2 decimals

test('Bayes: prior 10 %, LR 4, one observation → 30,77 %', () => {
  assert.equal(r2(updateOdds(0.1, 4)), 30.77);
  assert.equal(fmtN(r2(updateOdds(0.1, 4)), 2, 'tr'), '30,77');
});
test('Bayes: the same evidence relayed three times is still 30,77 %', () => {
  assert.equal(r2(combineLR(0.1, 4, 3, true)), 30.77);
});
test('Bayes: three conditionally independent observations → 87,67 %', () => {
  assert.equal(r2(combineLR(0.1, 4, 3, false)), 87.67);
});
test('Brier: forecast 80 % → 0,04 if it happens, 0,64 if not', () => {
  assert.equal(Math.round(brierBinary(0.8, 1) * 100) / 100, 0.04);
  assert.equal(Math.round(brierBinary(0.8, 0) * 100) / 100, 0.64);
});
test('numbers: Turkish and English formats parse and print both ways', () => {
  assert.equal(parseNum('1.200'), 1200); assert.equal(parseNum('1,200'), 1200);
  assert.equal(parseNum('98,30'), 98.3); assert.equal(parseNum('0.125'), 0.125);
  assert.equal(parseNum('1.200,50'), 1200.5); assert.ok(Number.isNaN(parseNum('abc')));
  assert.equal(fmtN(1200, 0, 'tr'), '1.200'); assert.equal(fmtN(98.3, 2, 'tr'), '98,30'); assert.equal(fmtN(1200, 0, 'en'), '1,200');
});
test('order book seed 1002: wrong answer 1.200 is explained from the table itself', () => {
  const t = makeTable('orderbook', 1002, 3, 'recall');
  const q = t.questions[0];
  assert.equal(q.q.tr, '98,30 fiyatında kaç lot satışta bekliyordu?');
  assert.equal(q.answer, 600);
  assert.equal(check(q, '1.200').ok, false);
  assert.equal(check(q, '600').ok, true);
  const m = missOf(t, q, '1.200');
  assert.equal(m.text.tr, 'Doğru cevap 600 lot. 1.200 lot bir üst satırdaki 98,25 fiyatına aitti.');
  assert.deepEqual(m.near, [[2, 'ask'], [2, 'asz']]);
  assert.equal(m.conf, 'adjacent-row');
});
test('answer states are kept apart: blank, invalid, answered, and flags win', () => {
  const q = { type: 'num', answer: 600 };
  assert.equal(answerState(q, ''), 'blank');
  assert.equal(answerState(q, null), 'blank');
  assert.equal(answerState(q, '6x0'), 'invalid');
  assert.equal(answerState(q, '600'), 'answered');
  for (const f of ['skipped', 'unknown', 'timeout']) assert.equal(answerState(q, '', f), f);
});
test('explanations never invent: an answer that is nowhere in the table says exactly that', () => {
  const t = makeTable('orderbook', 1002, 3, 'recall');
  assert.equal(missOf(t, t.questions[0], '777').text.tr, 'Doğru cevap 600 lot. 777 lot tabloda hiçbir hücrede yoktu.');
});
