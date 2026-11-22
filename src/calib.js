// Prediction & calibration maths (pure; unit-tested in tests/calib.test.mjs).
// Binary Brier = (p - o)^2 in [0, 1]. Multiclass Brier = Σ_k (p_k - o_k)^2 in [0, 2].
// Unresolved and void predictions are never scored.

export const todayStr = () => new Date().toISOString().slice(0, 10);

export function openPredictions(s) {
  return (s.predictions || []).filter((p) => !p.void && (p.kind === 'multi' ? p.outcomeIdx == null : p.outcome !== 0 && p.outcome !== 1));
}
export function duePredictions(s, today = todayStr()) {
  return openPredictions(s).filter((p) => p.resolveBy && p.resolveBy <= today);
}

export function brierBinary(p, o) { return (p - o) ** 2; }
export function brierMulti(probs, idx) { return probs.reduce((a, q, k) => a + (q - (k === idx ? 1 : 0)) ** 2, 0); }

// reads: [{p: 0..1, o: 0|1}]
export function decompose(reads, bins = 10) {
  const N = reads.length;
  if (!N) return null;
  const obar = reads.reduce((a, r) => a + r.o, 0) / N;
  const groups = [...Array(bins)].map(() => []);
  reads.forEach((r) => groups[Math.min(bins - 1, Math.floor(r.p * bins))].push(r));
  let rel = 0, res = 0;
  const table = groups.map((g, k) => {
    if (!g.length) return { k, n: 0, f: null, o: null };
    const f = g.reduce((a, r) => a + r.p, 0) / g.length, o = g.reduce((a, r) => a + r.o, 0) / g.length;
    rel += g.length * (f - o) ** 2; res += g.length * (o - obar) ** 2;
    return { k, n: g.length, f, o };
  });
  const bs = reads.reduce((a, r) => a + (r.p - r.o) ** 2, 0) / N;
  return { n: N, brier: bs, reliability: rel / N, resolution: res / N, uncertainty: obar * (1 - obar), base: obar, table };
}

// confidence vs accuracy on the side the forecaster leaned to (p != 0.5)
export function confidenceGap(reads) {
  const lean = reads.filter((r) => r.p !== 0.5).map((r) => (r.p > 0.5 ? { c: r.p, hit: r.o } : { c: 1 - r.p, hit: 1 - r.o }));
  if (lean.length < 10) return { n: lean.length, gap: null, verdict: 'not enough resolved predictions yet (need 10)' };
  const conf = lean.reduce((a, x) => a + x.c, 0) / lean.length, acc = lean.reduce((a, x) => a + x.hit, 0) / lean.length;
  const gap = conf - acc;
  const verdict = gap > 0.05 ? 'overconfident: your stated confidence is higher than your hit rate — pull extreme numbers toward 50%'
    : gap < -0.05 ? 'underconfident: you are right more often than you claim — commit to stronger numbers when the evidence is good'
      : 'well calibrated on average';
  return { n: lean.length, conf, acc, gap, verdict };
}

export function multiReads(s) {
  return (s.predictions || []).filter((p) => p.kind === 'multi' && !p.void && p.outcomeIdx != null && Array.isArray(p.probs))
    .map((p) => ({ probs: p.probs, idx: p.outcomeIdx, score: brierMulti(p.probs, p.outcomeIdx) }));
}

// a prediction must be checkable: outcome definition + a date + probabilities that make sense
export function validatePrediction(d) {
  const errs = [];
  if (!d.text || d.text.trim().length < 8) errs.push('Write the question (at least a short sentence).');
  if (!d.outcomeDef || d.outcomeDef.trim().length < 8) errs.push('Define exactly what counts as YES (who/what, by when, measured how).');
  if (!d.resolveBy) errs.push('Pick a resolution date.');
  if (d.kind === 'multi') {
    const opts = (d.options || []).filter((o) => o.label.trim());
    if (opts.length < 2) errs.push('Give at least two outcomes.');
    const sum = (d.options || []).reduce((a, o) => a + (+o.p || 0), 0);
    if (Math.abs(sum - 100) > 0.5) errs.push(`Probabilities must add up to 100% (now ${Math.round(sum)}%).`);
  } else if (!(d.p > 0 && d.p < 100)) errs.push('Probability must be between 1% and 99%.');
  return errs;
}
