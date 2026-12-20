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
    if (!g.length) return { k, n: 0, f: null, o: null, items: [] };
    const f = g.reduce((a, r) => a + r.p, 0) / g.length, o = g.reduce((a, r) => a + r.o, 0) / g.length;
    rel += g.length * (f - o) ** 2; res += g.length * (o - obar) ** 2;
    return { k, n: g.length, f, o, items: g };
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

// 11.0: vagueness check (non-blocking). Flags words that make an outcome hard to judge
// later and an outcome definition with nothing measurable (no number, time or count).
const VAGUE_EN = ['soon', 'maybe', 'probably', 'possibly', 'some', 'several', 'a lot', 'lots', 'good', 'bad', 'better', 'worse', 'significant', 'significantly', 'likely', 'kind of', 'sort of', 'things', 'stuff', 'eventually', 'often', 'many', 'few', 'nice', 'happy', 'successful', 'big', 'large', 'small', 'mostly', 'fairly', 'quite', 'improve', 'improves'];
const VAGUE_TR = ['yakında', 'belki', 'muhtemelen', 'biraz', 'bazı', 'birkaç', 'çok', 'iyi', 'kötü', 'daha iyi', 'önemli', 'galiba', 'sanırım', 'bir şeyler', 'genelde', 'sık sık', 'büyük', 'küçük', 'başarılı', 'epey', 'oldukça', 'gibi'];
export function vagueness(d) {
  const txt = `${d.text || ''} ${d.outcomeDef || ''}`.toLocaleLowerCase('tr');
  const words = [];
  for (const w of [...VAGUE_EN, ...VAGUE_TR]) {
    const re = new RegExp(`(^|[^\\p{L}])${w.replace(/ /g, '\\s+')}(?=$|[^\\p{L}])`, 'u');
    if (re.test(txt) && !words.includes(w)) words.push(w);
  }
  const def = (d.outcomeDef || '').trim();
  const measurable = /\d/.test(def) || /\b(by|before|after|at least|at most|more than|less than|exactly|until)\b/i.test(def) || /(en az|en fazla|daha fazla|daha az|tam olarak|önce|sonra|kadar|saat|gün|hafta)/i.test(def);
  return { words, measurable: def.length === 0 ? null : measurable, vague: words.length > 0 || (def.length > 0 && !measurable) };
}

// 11.0: calibration over time — resolved binary predictions in resolution order with a
// rolling-window Brier (default 10) and the cumulative Brier up to each point.
export function brierTrend(preds, win = 10) {
  const rs = (preds || []).filter((p) => !p.void && p.kind !== 'multi' && (p.outcome === 0 || p.outcome === 1) && p.p > 0 && p.p < 100)
    .map((p) => ({ t: p.resolvedAt || p.resolveBy || p.made || '', b: brierBinary(p.p / 100, p.outcome) }))
    .sort((a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : 0));
  let sum = 0;
  return rs.map((r, i) => {
    sum += r.b;
    const w = rs.slice(Math.max(0, i - win + 1), i + 1);
    return { i: i + 1, t: String(r.t).slice(0, 10), b: r.b, cumulative: sum / (i + 1), rolling: w.reduce((a, x) => a + x.b, 0) / w.length, full: w.length === win };
  });
}

// 11.0: CSV export of predictions (one row per prediction; multi-outcome probabilities joined).
export function predictionsCSV(preds) {
  const q = (v) => { const s = v == null ? '' : String(v); return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const head = ['id', 'kind', 'question', 'outcome_definition', 'probability', 'options', 'made', 'resolve_by', 'resolved_at', 'outcome', 'void', 'brier', 'resolution_note', 'evidence', 'alternatives', 'source'];
  const rows = (preds || []).map((p) => {
    const multi = p.kind === 'multi';
    const out = p.void ? '' : multi ? (p.outcomeIdx != null ? (p.options[p.outcomeIdx] || {}).label : '') : p.outcome === 1 ? 'YES' : p.outcome === 0 ? 'NO' : '';
    const br = p.void ? '' : multi ? (p.outcomeIdx != null ? brierMulti(p.probs, p.outcomeIdx).toFixed(4) : '') : (p.outcome === 0 || p.outcome === 1) ? brierBinary(p.p / 100, p.outcome).toFixed(4) : '';
    return [p.id, multi ? 'multi' : 'binary', p.text, p.outcomeDef, multi ? '' : p.p, multi ? (p.options || []).map((o, k) => `${o.label}=${Math.round((p.probs[k] || 0) * 100)}%`).join(' | ') : '', p.made, p.resolveBy, p.resolvedAt, out, p.void ? 'yes' : '', br, p.resolution, p.evidence, p.alts, p.source].map(q).join(',');
  });
  return [head.join(','), ...rows].join('\n');
}
