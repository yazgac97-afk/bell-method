import test from 'node:test';
import assert from 'node:assert/strict';
import { migrate, census, listBackups, readBackup, SCHEMA } from '../src/migrate.js';

const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), key: (i) => [...m.keys()][i], get length() { return m.size; } }; };
const v1 = () => ({ version: 1, settings: { startDate: '2026-11-07', theme: 'light', lang: 'tr' }, days: { w1d1: { core: { painting: true } } },
  paintings: [{ id: 'a' }], people: [{ id: 'p', hypotheses: [{ p: 70, result: true }] }], predictions: [{ id: 'x', p: 80, outcome: 1, text: 't' }, { id: 'y', p: 30, outcome: null, text: 'u' }],
  reviews: { '2026-11-08': 'r' }, gym: { schulte: [{ t: '2026-11-09T10:00', score: 5 }] }, gaze: { log: [{ ex: 'ilgi', ok: true }] }, okuma: { srs: { a: 1 } }, custom: { keep: 1 } });

test('v1 -> v2 keeps every record and unknown keys', () => {
  const st = mem();
  const r = migrate(v1(), { storage: st });
  assert.equal(r.migrated, true);
  assert.equal(r.state.schema, SCHEMA);
  assert.deepEqual(census(r.state), census(v1()));
  assert.deepEqual(r.state.custom, { keep: 1 });
  assert.deepEqual(r.state.okuma, { srs: { a: 1 } });
  assert.equal(r.state.predictions[0].p, 80);
  assert.equal(r.state.predictions[0].kind, 'binary');
  assert.equal(r.state.settings.tone, 'light');
  assert.equal(r.state.settings.lang, 'tr');
});
test('snapshot is written once and can be read back (rollback)', () => {
  const st = mem();
  migrate(v1(), { storage: st });
  const b = listBackups(st);
  assert.equal(b.length, 1);
  assert.deepEqual(readBackup(st, b[0].key), v1());
  migrate(v1(), { storage: st });
  assert.equal(listBackups(st).length, 1);
});
test('idempotent on current schema', () => {
  const a = migrate(v1(), {}).state;
  const b = migrate(a, {});
  assert.equal(b.migrated, false);
  assert.deepEqual(b.state, a);
});
test('refuses to migrate corrupt state', () => {
  const bad = v1(); bad.predictions = 'oops';
  const r = migrate(bad, {});
  assert.equal(r.migrated, false);
  assert.ok(r.error);
});
