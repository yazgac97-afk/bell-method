// 11.3: every Bell Method week is complete — 7 days, a painting, sourced museum notes, a weekly test on day 7.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MODULES, TAGS } from '../src/modules/index.js';

test('five weeks of seven days, numbered in order', () => {
  assert.deepEqual(MODULES.map((m) => m.week), [1, 2, 3, 4, 5]);
  for (const m of MODULES) assert.deepEqual(m.days.map((d) => d.n), [1, 2, 3, 4, 5, 6, 7]);
});

test('every day has a Commons file, a known focus tag and sourced notes', () => {
  const files = new Set();
  for (const m of MODULES) for (const d of m.days) {
    assert.ok(d.painting.file && /\.(jpe?g|png)$/i.test(d.painting.file), `${m.id} d${d.n} file`);
    assert.ok(!files.has(d.painting.file), `duplicate painting ${d.painting.file}`);
    files.add(d.painting.file);
    assert.ok(TAGS.includes(d.focus), `${m.id} d${d.n} focus ${d.focus}`);
    assert.ok(d.notes && d.notes.points.length >= 4, `${m.id} d${d.n} notes`);
    assert.ok(d.notes.sources.length >= 1 && d.notes.sources.every(([l, u]) => l && /^https:\/\//.test(u)), `${m.id} d${d.n} sources`);
  }
  assert.equal(files.size, 35);
});

test('day 7 of each week is that week’s test', () => {
  const kinds = MODULES.map((m) => m.days[6].special.kind);
  assert.deepEqual(kinds, ['post', 'post2', 'post3', 'post4', 'post5']);
});
