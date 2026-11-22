import test from 'node:test';
import assert from 'node:assert/strict';
import { posterior, updateOdds, lr, scenario, frequencies, diagnose, seqCase, caseCount } from '../src/bayes.js';
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} vs ${b}`);

test('posterior matches the textbook example (1%, 90%, 5%)', () => {
  near(posterior(0.01, 0.9, 0.05), 0.009 / (0.009 + 0.0495));
  assert.ok(Math.abs(posterior(0.01, 0.9, 0.05) - 0.1538) < 1e-3);
});
test('odds form equals Bayes rule', () => {
  for (const [p, a, b] of [[0.2, 0.8, 0.1], [0.5, 0.3, 0.6], [0.03, 0.7, 0.02]]) near(updateOdds(p, lr(a, b)), posterior(p, a, b), 1e-12);
});
test('LR 1 leaves the prior unchanged', () => { near(posterior(0.37, 0.4, 0.4), 0.37); });
test('scenarios are deterministic and in range', () => {
  for (let i = 1; i < 300; i++) {
    const a = scenario(i), b = scenario(i);
    assert.deepEqual(a, b);
    assert.ok(a.prior > 0 && a.prior < 1 && a.sens > 0 && a.sens < 1 && a.fpr > 0 && a.fpr < 1);
    near(a.post, posterior(a.prior, a.sens, a.fpr));
  }
});
test('natural frequencies add up', () => {
  const f = frequencies({ prior: 0.1, sens: 0.8, fpr: 0.1 }, 1000);
  assert.equal(f.withH, 100); assert.equal(f.tp, 80); assert.equal(f.fn, 20); assert.equal(f.fp, 90); assert.equal(f.clue, 170);
});
test('diagnose spots base-rate neglect', () => {
  const sc = { prior: 0.02, sens: 0.9, fpr: 0.05, post: posterior(0.02, 0.9, 0.05) };
  assert.equal(diagnose(sc, 90), 'base-rate-neglect');
  assert.equal(diagnose(sc, Math.round(sc.post * 100)), 'close');
  assert.equal(diagnose(sc, 2), 'ignored-evidence');
});
test('sequential cases do not double-count duplicated clues', () => {
  for (let i = 0; i < caseCount(); i++) {
    const c = seqCase(i);
    c.steps.forEach((s, k) => { if (!s.indep) { near(s.after, c.steps[k - 1].after); assert.ok(s.naiveAfter > s.after); } });
  }
});

import { verify, scenario as scen10 } from '../src/bayes.js';
test('10.0: every generated scenario verifies three independent ways', () => {
  for (let s = 1; s <= 3000; s++) {
    const sc = scen10(s * 7919);
    const v = verify(sc);
    assert.ok(v.ok, 'seed ' + s);
  }
});
test('10.0: verify rejects a wrong posterior', () => {
  const sc = scen10(42);
  assert.equal(verify({ ...sc, post: sc.post + 0.01 }).ok, false);
});
