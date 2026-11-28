// 11.0 unit tests: new Bayes visual maths and prediction helpers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { posterior, frequencies, odds, prob, lr, updateOdds, seqCase, caseCount, scenario, verify } from '../src/bayes.js';
import { vagueness, brierTrend, predictionsCSV, brierBinary } from '../src/calib.js';
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} vs ${b}`);

test('probability tree leaves partition the population', () => {
  for (let s = 1; s < 400; s++) {
    const sc = scenario(s * 7919);
    const f = frequencies(sc);
    assert.equal(f.tp + f.fn + f.fp + f.tn, f.N);
    assert.equal(f.tp + f.fn, f.withH);
    assert.equal(f.clue, f.tp + f.fp);
    assert.ok(f.tn >= 0 && f.fn >= 0);
  }
});
test('tree estimate approximates the exact posterior', () => {
  for (let s = 1; s < 200; s++) {
    const sc = scenario(s * 104729);
    const f = frequencies(sc, 1e6);
    if (f.clue > 50) near(f.tp / f.clue, sc.post, 0.01);
  }
});
test('odds form equals Bayes formula; textbook example', () => {
  near(posterior(0.01, 0.9, 0.05), 0.009 / (0.009 + 0.0495));
  near(updateOdds(0.2, 6), 0.6);
  near(prob(odds(0.37)), 0.37);
  near(lr(0.8, 0.2), 4);
});
test('sequential cases: repeated-source clues never move the posterior', () => {
  for (let i = 0; i < caseCount(); i++) {
    const c = seqCase(i);
    let prev = c.prior;
    c.steps.forEach((st) => {
      if (!st.indep) near(st.after, prev);
      else near(st.after, posterior(prev, st.pEH, st.pEnH));
      prev = st.after;
    });
  }
});
test('correlated witnesses: n independent LRs multiply odds', () => {
  const p0 = 0.1, n = 3;
  const indep = [...Array(n)].reduce((p) => posterior(p, 0.8, 0.2), p0);
  near(odds(indep), odds(p0) * 4 ** n, 1e-9);
});
test('verify() accepts generated scenarios', () => { for (let s = 1; s < 100; s++) assert.ok(verify(scenario(s)).ok); });

test('vagueness flags fuzzy words and unmeasurable outcomes', () => {
  const a = vagueness({ text: 'Will the meeting go well soon?', outcomeDef: 'People are happy' });
  assert.ok(a.vague); assert.ok(a.words.includes('soon')); assert.equal(a.measurable, false);
  const b = vagueness({ text: 'Will the Thursday meeting start on time?', outcomeDef: 'Everyone seated by 10:05 on my phone clock' });
  assert.equal(b.vague, false); assert.equal(b.measurable, true);
  const c = vagueness({ text: 'Toplantı yakında başlar mı?', outcomeDef: 'Saat 10:05 itibarıyla herkes masada' });
  assert.ok(c.words.includes('yakında')); assert.equal(c.measurable, true);
  assert.equal(vagueness({ text: 'Is it good?', outcomeDef: '' }).measurable, null);
  // no false hit inside a longer word
  assert.ok(!vagueness({ text: 'Goodwin arrives', outcomeDef: 'by 9' }).words.includes('good'));
});
test('brierTrend: cumulative and rolling windows', () => {
  const preds = [70, 60, 90, 20].map((p, i) => ({ p, outcome: i % 2 ? 0 : 1, resolvedAt: `2026-0${i + 1}-01` }));
  preds.push({ p: 50, outcome: null }, { p: 40, void: true, outcome: 1 }, { kind: 'multi', probs: [1], outcomeIdx: 0 });
  const t = brierTrend(preds, 2);
  assert.equal(t.length, 4);
  const b = [brierBinary(0.7, 1), brierBinary(0.6, 0), brierBinary(0.9, 1), brierBinary(0.2, 0)];
  near(t[3].cumulative, b.reduce((x, y) => x + y) / 4);
  near(t[3].rolling, (b[2] + b[3]) / 2);
  assert.equal(t[0].full, false); assert.equal(t[1].full, true);
});
test('predictionsCSV quotes commas, quotes and newlines', () => {
  const csv = predictionsCSV([{ id: 'a', text: 'Will "X", happen?\nyes', outcomeDef: 'd', p: 60, outcome: 1, made: 'm', resolveBy: 'r' },
    { id: 'b', kind: 'multi', text: 'q', options: [{ label: 'A' }, { label: 'B' }], probs: [0.7, 0.3], outcomeIdx: 1 }]);
  const lines = csv.split('\n');
  assert.ok(lines[0].startsWith('id,kind,question'));
  assert.ok(csv.includes('"Will ""X"", happen?\nyes"'));
  assert.ok(csv.includes('A=70% | B=30%'));
  assert.ok(csv.includes(',0.1600,')); // binary brier (0.6-1)^2
});
