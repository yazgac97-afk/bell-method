// 11.0: Bayesian lab visuals — probability tree with natural frequencies, sequential
// update chart and paired slider + numeric input. Pure SVG, theme tokens only.
import { useState, useEffect } from 'preact/hooks';

const pct = (x, d = 0) => `${(x * 100).toFixed(d)}%`;

// Slider with a typed numeric field (percent). Both stay in sync; values are clamped.
export function ProbInput({ label, v, set, min = 0.01, max = 0.99, step = 0.01, id }) {
  const [txt, setTxt] = useState(String(+(v * 100).toFixed(1)));
  useEffect(() => { setTxt(String(+(v * 100).toFixed(1))); }, [v]);
  const commit = (raw) => {
    const n = parseFloat(String(raw).replace(',', '.'));
    if (Number.isNaN(n)) { setTxt(String(+(v * 100).toFixed(1))); return; }
    set(Math.min(max, Math.max(min, n / 100)));
  };
  const fid = id || 'pi-' + label.replace(/\W+/g, '');
  return (
    <div class="bx-row bx11">
      <label class="small" for={fid}>{label}</label>
      <input type="range" aria-label={label} min={min} max={max} step={step} value={v} onInput={(e) => set(+e.currentTarget.value)} />
      <span class="bx-num"><input id={fid} inputMode="decimal" value={txt} onInput={(e) => setTxt(e.currentTarget.value)} onBlur={(e) => commit(e.currentTarget.value)} onKeyDown={(e) => { if (e.key === 'Enter') commit(e.currentTarget.value); }} aria-label={`${label} (%)`} /><span>%</span></span>
    </div>
  );
}

// Natural-frequency probability tree: N → H / not H → clue / no clue.
export function ProbTree({ f, labels = {} }) {
  const L = { pop: 'people', h: 'H', nh: 'not H', e: 'clue', ne: 'no clue', ...labels };
  const W = 560, H = 230;
  const root = { x: 70, y: 115 };
  const mid = [{ x: 250, y: 60 }, { x: 250, y: 170 }];
  const leaf = [{ x: 450, y: 28, n: f.tp, k: 'tp', t: `${L.h} + ${L.e}` }, { x: 450, y: 92, n: f.fn, k: 'fn', t: `${L.h}, ${L.ne}` }, { x: 450, y: 138, n: f.fp, k: 'fp', t: `${L.nh} + ${L.e}` }, { x: 450, y: 202, n: f.tn, k: 'tn', t: `${L.nh}, ${L.ne}` }];
  const edge = (a, b, w) => <path d={`M${a.x + 30},${a.y} C${(a.x + b.x) / 2},${a.y} ${(a.x + b.x) / 2},${b.y} ${b.x - 34},${b.y}`} class="pt-edge" style={{ strokeWidth: 1 + w * 7 }} />;
  const N = f.N || 1;
  return (
    <figure class="ptree" role="img" aria-label={`Probability tree: of ${N} ${L.pop}, ${f.withH} ${L.h}; ${f.tp} of them show the ${L.e}; ${f.fp} of ${N - f.withH} without H also show it.`}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        {edge(root, mid[0], f.withH / N)}{edge(root, mid[1], (N - f.withH) / N)}
        {edge(mid[0], leaf[0], f.tp / N)}{edge(mid[0], leaf[1], f.fn / N)}{edge(mid[1], leaf[2], f.fp / N)}{edge(mid[1], leaf[3], f.tn / N)}
        <g class="pt-node"><rect x={root.x - 34} y={root.y - 20} width="68" height="40" rx="8" /><text x={root.x} y={root.y - 2}>{N}</text><text x={root.x} y={root.y + 13} class="pt-sub">{L.pop}</text></g>
        {[[mid[0], f.withH, L.h, 'h'], [mid[1], N - f.withH, L.nh, 'nh']].map(([p, n, t, k]) => (
          <g class={`pt-node ${k}`}><rect x={p.x - 34} y={p.y - 20} width="68" height="40" rx="8" /><text x={p.x} y={p.y - 2}>{n}</text><text x={p.x} y={p.y + 13} class="pt-sub">{t}</text></g>
        ))}
        {leaf.map((p) => (
          <g class={`pt-leaf ${p.k}`}><rect x={p.x - 34} y={p.y - 15} width="68" height="30" rx="7" /><text x={p.x} y={p.y + 5}>{p.n}</text><text x={p.x + 42} y={p.y + 4} class="pt-lab">{p.t}</text></g>
        ))}
      </svg>
      <figcaption class="small">{`${f.tp} / (${f.tp} + ${f.fp}) = ${pct(f.clue ? f.tp / f.clue : 0, 1)}`}</figcaption>
    </figure>
  );
}

// Sequential update chart: Bayes posterior after each clue vs the user's estimates.
export function SeqChart({ prior, steps, ests = [], reveal = false, title = 'Probability after each clue' }) {
  const W = 560, H = 200, pl = 40, pr = 14, pt = 14, pb = 28;
  const n = steps.length;
  const X = (i) => pl + (i / Math.max(1, n)) * (W - pl - pr);
  const Y = (p) => pt + (1 - p) * (H - pt - pb);
  const truth = [prior, ...steps.map((s) => s.after)];
  const mine = [prior, ...ests];
  const line = (arr) => arr.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(p).toFixed(1)}`).join(' ');
  return (
    <figure class="seqchart">
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`${title}: ${reveal ? 'Bayes ' + truth.map((p) => pct(p)).join(' → ') + '; ' : ''}you ${mine.map((p) => pct(p)).join(' → ')}`}>
        {[0, 0.25, 0.5, 0.75, 1].map((g) => <g><line x1={pl} x2={W - pr} y1={Y(g)} y2={Y(g)} class="sc-grid" /><text x={pl - 6} y={Y(g) + 4} class="sc-ax" text-anchor="end">{g * 100}%</text></g>)}
        {[...Array(n + 1)].map((_, i) => <text x={X(i)} y={H - 8} class="sc-ax" text-anchor="middle">{i === 0 ? 'P₀' : `E${i}`}</text>)}
        {reveal && <path d={line(truth)} class="sc-truth" />}
        {reveal && truth.map((p, i) => <circle cx={X(i)} cy={Y(p)} r="4" class={`sc-pt-t ${i && !steps[i - 1].indep ? 'dup' : ''}`} />)}
        {mine.length > 1 && <path d={line(mine)} class="sc-mine" />}
        {mine.map((p, i) => <circle cx={X(i)} cy={Y(p)} r="3.5" class="sc-pt-m" />)}
      </svg>
      <figcaption class="legend small"><span><i class="lg-mine" />You</span>{reveal && <span><i class="lg-truth" />Bayes</span>}{reveal && steps.some((s) => !s.indep) && <span><i class="lg-dup" />Repeated source</span>}</figcaption>
    </figure>
  );
}

// Side-by-side comparison of counting correlated clues once vs as independent.
export function DepCompare({ once, indep, prior }) {
  const rows = [['Prior', prior, 'pr'], ['Counted once (shared source)', once, 'ok'], ['Counted as independent', indep, 'bad']];
  return (
    <div class="depcmp" role="table" aria-label="Correlated evidence comparison">
      {rows.map(([t, p, k]) => (
        <div class={`dc-row ${k}`} role="row"><span role="cell" class="small">{t}</span><span role="cell" class="dc-bar"><i style={{ width: `${Math.max(1, p * 100)}%` }} /></span><b role="cell" class="mono">{pct(p, 1)}</b></div>
      ))}
    </div>
  );
}
