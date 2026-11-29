import test from 'node:test';
import assert from 'node:assert/strict';
import { positionOf, streakOf } from '../src/programme.js';

const base = (days = {}) => ({ settings: { startDate: '2026-11-01' }, days });
const all = { painting: true, people: true, predict: true, review: true };

test('a new user starts at Week 1 · Day 1 even if the start date is weeks ago', () => {
  const p = positionOf(base(), 3, '2026-11-20');
  assert.deepEqual([p.week, p.n, p.after], [1, 1, false]);
  assert.ok(p.behind > 0);
});
test('before the start date', () => {
  assert.equal(positionOf(base(), 3, '2026-10-30').before, true);
});
test('a day started today stays today; tomorrow moves on by one', () => {
  const s = base({ w1d3: { core: { painting: true }, special: {}, at: '2026-11-20' } });
  assert.deepEqual([positionOf(s, 3, '2026-11-20').week, positionOf(s, 3, '2026-11-20').n], [1, 3]);
  assert.deepEqual([positionOf(s, 3, '2026-11-21').week, positionOf(s, 3, '2026-11-21').n], [1, 4]);
});
test('finishing Week 1 (old records, no stamp) leads to Week 2 · Day 1', () => {
  const days = {}; for (let n = 1; n <= 7; n++) days[`w1d${n}`] = { core: { ...all }, special: {} };
  const p = positionOf(base(days), 3, '2026-11-29');
  assert.deepEqual([p.week, p.n, p.after], [2, 1, false]);
});
test('after the last day of the last week', () => {
  const p = positionOf(base({ w3d7: { core: { painting: true }, special: {}, at: '2026-11-01' } }), 3, '2026-12-30');
  assert.deepEqual([p.week, p.n, p.after], [3, 7, true]);
});
test('streak counts the dates days were actually finished, today optional', () => {
  const s = base({ w2d1: { core: all, special: {}, doneOn: '2026-11-27' }, w2d2: { core: all, special: {}, doneOn: '2026-11-28' } });
  assert.equal(streakOf(s, '2026-11-29'), 2);
  assert.equal(streakOf(s, '2026-11-28'), 2);
  assert.equal(streakOf(s, '2026-11-30'), 0);
});
test('streak falls back to calendar dates for older records', () => {
  const s = base({ w1d1: { core: all, special: {} }, w1d2: { core: all, special: {} } });
  assert.equal(streakOf(s, '2026-11-02'), 2);
});
