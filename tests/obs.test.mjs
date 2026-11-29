import test from 'node:test';
import assert from 'node:assert/strict';
import { makeScene, SCENE_KINDS, rectsOf } from '../src/obs/scene.js';
import { makeTable, TABLE_KINDS } from '../src/obs/tables.js';
import { check } from '../src/obs/score.js';
import { levelParams } from '../src/obs/core.js';

const LV = [1, 4, 8, 12, 16, 20];
test('scenes are reproducible from their seed', () => {
  for (const k of SCENE_KINDS) for (const lv of LV) assert.deepEqual(JSON.stringify(makeScene(k, 77, lv)), JSON.stringify(makeScene(k, 77, lv)));
});
test('different seeds give different scenes', () => {
  for (const k of SCENE_KINDS) { const a = new Set(); for (let s = 1; s <= 40; s++) a.add(JSON.stringify(makeScene(k, s, 8).objects)); assert.equal(a.size, 40); }
});
test('every scene question is answerable from the manifest and lists visible evidence', () => {
  for (const k of SCENE_KINDS) for (const lv of LV) for (let s = 1; s <= 60; s++) {
    const sc = makeScene(k, s * 31 + lv, lv);
    assert.ok(sc.questions.length >= 3, `${k} L${lv} s${s} has ${sc.questions.length} questions`);
    for (const q of sc.questions) {
      assert.ok(q.q.en && q.q.tr && q.explain.en && q.explain.tr, 'bilingual');
      if (q.type === 'mc') { const keys = q.choices.map((c) => c.key); assert.ok(keys.includes(q.answer), `${k} ${q.fam} answer in choices`); assert.equal(new Set(keys).size, keys.length, `${k} ${q.fam} unique choices`); }
      if (q.type === 'num') assert.ok(Number.isFinite(q.answer));
      for (const id of q.evidence || []) { const o = sc.objects.find((x) => x.id === id); assert.ok(o, 'evidence object exists'); assert.ok(!o.hidden, 'evidence visible'); }
      assert.ok(check(q, q.answer).ok, `${k} ${q.fam} key scores as correct`);
    }
  }
});
test('shelf objects never overlap and stay inside the case', () => {
  for (const lv of LV) for (let s = 1; s <= 80; s++) {
    const sc = makeScene('shelf', s, lv);
    const items = sc.objects.filter((o) => o.shelf != null);
    for (const o of items) assert.ok(o.x - o.w / 2 >= 120 && o.x + o.w / 2 <= 1490);
    for (let s2 = 0; s2 < 3; s2++) { const row = items.filter((o) => o.shelf === s2).sort((a, b) => a.x - b.x); for (let i = 1; i < row.length; i++) assert.ok(row[i].x - row[i].w / 2 >= row[i - 1].x + row[i - 1].w / 2); }
  }
});
test('comparison scenes list each change with an object that exists', () => {
  for (const k of SCENE_KINDS) for (const lv of LV) for (let s = 1; s <= 30; s++) {
    const sc = makeScene(k, s, lv, 'compare');
    assert.ok(sc.changes.length >= 1, `${k} L${lv} s${s} has changes`);
    const q = sc.questions[0];
    for (const id of q.answer) assert.ok(sc.B.objects.find((o) => o.id === id));
    assert.equal(rectsOf(sc.B, q.answer).length, q.answer.length);
    assert.ok(check(q, q.answer).ok);
    assert.notEqual(JSON.stringify(sc.objects), JSON.stringify(sc.B.objects));
  }
});
test('tables: answers recomputed independently from the rows', () => {
  for (const k of TABLE_KINDS) for (const lv of LV) for (let s = 1; s <= 40; s++) {
    const t = makeTable(k, s, lv);
    assert.ok(t.questions.length >= 3, `${k} L${lv}`);
    for (const q of t.questions) {
      assert.ok(q.cells.length, 'evidence cells');
      for (const [ri, key] of q.cells) assert.ok(t.rows[ri] && key in t.rows[ri], `${k} cell ${ri}:${key}`);
      if (q.type === 'mc') assert.ok(q.choices.map((c) => c.key).includes(q.answer));
      assert.ok(check(q, q.answer).ok);
    }
    if (k === 'statement') for (const qk of t.qk) { const g = (id) => t.rows.find((x) => x.id === id)[qk]; assert.equal(g('gp'), g('rev') - g('cogs')); assert.equal(g('net'), g('ebit') - g('int') - g('tax')); }
    if (k === 'orderbook') for (const x of t.rows) assert.ok(x.ask > x.bid);
    if (k === 'fx') for (const x of t.rows) assert.ok(x.ask > x.bid, `${x.pair} ask>bid`);
  }
});
test('table change and missing modes', () => {
  for (const k of TABLE_KINDS) for (const lv of LV) for (let s = 1; s <= 20; s++) {
    const c = makeTable(k, s, lv, 'change');
    for (const ch of c.changes) assert.notEqual(c.rows[ch.cell[0]][ch.cell[1]], c.B.rows[ch.cell[0]][ch.cell[1]]);
    const m = makeTable(k, s, lv, 'missing');
    for (const q of m.questions) assert.ok(check(q, q.answer).ok);
  }
});
test('difficulty changes the task itself', () => {
  assert.ok(levelParams(20).objects > levelParams(1).objects);
  assert.ok(makeScene('shelf', 5, 20).objects.length > makeScene('shelf', 5, 1).objects.length);
  assert.ok(makeTable('timetable', 5, 20).rows.length > makeTable('timetable', 5, 1).rows.length);
});
test('scoring rules', () => {
  assert.equal(check({ type: 'num', answer: 1.0835, tol: 0.00005 }, '1,0835').ok, true);
  assert.equal(check({ type: 'tap', answer: ['a', 'b'] }, ['a', 'c']).score, 0);
  assert.equal(check({ type: 'tap', answer: ['a', 'b'] }, ['a']).score, 0.5);
  assert.equal(check({ type: 'order', answer: ['x', 'y', 'z'] }, ['x', 'z', 'y']).score, 1 / 3);
});
