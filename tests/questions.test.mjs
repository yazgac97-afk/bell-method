// Guards the rewritten question bank: what the app shows (book item + every rewrite layer) must stay well-formed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { QUIZ, SCEN } from '../src/okuma_data.js';
import { fromBook } from '../src/qa/engine.js';

const items = [...QUIZ, ...SCEN].map(fromBook);
const norm = (s) => s.toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim();

test('every question has 4 distinct options and exactly one correct answer', () => {
  for (const q of items) {
    assert.equal(q.options.length, 4, q.id);
    assert.equal(new Set(q.options.map((o) => norm(o.t))).size, 4, q.id + ' duplicate option');
    assert.equal(q.options.filter((o) => o.ok).length, 1, q.id);
  }
});

test('the correct option is never a length giveaway (> 1.8x the longest wrong option)', () => {
  const bad = items.filter((q) => {
    const ok = q.options.find((o) => o.ok).t.length;
    const other = Math.max(...q.options.filter((o) => !o.ok).map((o) => o.t.length));
    return ok > 1.8 * other;
  }).map((q) => q.id);
  assert.deepEqual(bad, []);
});

test('no "all/none of the above" style options', () => {
  const re = /^(hepsi|hiçbiri|hiçbirine|hiçbirini|ikisi de|yukarıdakiler)([\s;:,.]|$)/i;
  const bad = items.filter((q) => q.options.some((o) => re.test(o.t.trim()))).map((q) => q.id);
  assert.deepEqual(bad, []);
});

test('a wrong-option reason is never attached to the correct option', () => {
  const bad = items.filter((q) => q.options.some((o) => o.ok && o.why)).map((q) => q.id);
  assert.deepEqual(bad, []);
});

test('rewritten items explain every wrong option', () => {
  const bad = items.filter((q) => q.rewritten && q.options.some((o) => !o.ok && !o.why)).map((q) => q.id);
  assert.deepEqual(bad, []);
});

test('every one of the 5 difficulty levels has questions', () => {
  const c = {};
  for (const q of items) c[q.difficulty] = (c[q.difficulty] || 0) + 1;
  for (const n of [1, 2, 3, 4, 5]) assert.ok(c[n] > 10, `level ${n}: ${c[n] || 0}`);
});
