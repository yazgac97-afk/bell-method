import test from 'node:test';
import assert from 'node:assert/strict';
import { brierBinary, brierMulti, decompose, confidenceGap, openPredictions, duePredictions, validatePrediction } from '../src/calib.js';
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} vs ${b}`);

test('Brier scores', () => {
  near(brierBinary(0.8, 1), 0.04); near(brierBinary(0.8, 0), 0.64);
  near(brierMulti([0.5, 0.3, 0.2], 0), 0.25 + 0.09 + 0.04);
  near(brierMulti([1, 0, 0], 0), 0); near(brierMulti([0, 1, 0], 0), 2);
});
test('Murphy decomposition is exact when every forecast in a bin is identical', () => {
  const reads = [{ p: 0.75, o: 1 }, { p: 0.75, o: 1 }, { p: 0.75, o: 0 }, { p: 0.25, o: 0 }, { p: 0.25, o: 1 }, { p: 0.25, o: 0 }, { p: 0.95, o: 1 }];
  const d = decompose(reads);
  near(d.brier, d.reliability - d.resolution + d.uncertainty, 1e-12);
});
test('unresolved and void predictions are not scored, due list works', () => {
  const s = { predictions: [{ p: 60, outcome: null, resolveBy: '2026-11-01' }, { p: 60, outcome: 1 }, { p: 40, outcome: null, void: true }, { kind: 'multi', probs: [0.5, 0.5], outcomeIdx: null, resolveBy: '2026-12-01' }] };
  assert.equal(openPredictions(s).length, 2);
  assert.equal(duePredictions(s, '2026-11-21').length, 1);
});
test('confidence gap needs 10 reads and detects overconfidence', () => {
  assert.equal(confidenceGap([{ p: 0.9, o: 1 }]).gap, null);
  const reads = [...Array(20)].map((_, i) => ({ p: 0.9, o: i % 2 }));
  const g = confidenceGap(reads);
  assert.ok(g.gap > 0.3); assert.match(g.verdict, /overconfident/);
});
test('predictions must be checkable', () => {
  assert.ok(validatePrediction({ text: 'x', outcomeDef: '', p: 50 }).length >= 2);
  assert.equal(validatePrediction({ text: 'Will it rain tomorrow?', outcomeDef: 'Rain gauge at Etiler > 1mm by midnight', resolveBy: '2026-11-22', p: 40 }).length, 0);
  assert.ok(validatePrediction({ kind: 'multi', text: 'Which car wins?', outcomeDef: 'Official race result on the site', resolveBy: '2026-11-22', options: [{ label: 'A', p: 50 }, { label: 'B', p: 40 }] }).some((e) => /100%/.test(e)));
});
