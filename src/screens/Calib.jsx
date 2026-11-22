// 11 Prediction & Calibration — queue, due list, resolution workflow, Brier, Murphy decomposition, reliability diagram.
import { useState } from 'preact/hooks';
import { useStore, update, uid, allReads, addDays, todayISO, getState } from '../store.js';
import { Header, go, toast } from '../components/ui.jsx';
import { openPredictions, duePredictions, decompose, confidenceGap, multiReads, validatePrediction, brierBinary, brierMulti } from '../calib.js';

function resolve(id, patch) {
  update((st) => { const p = st.predictions.find((x) => x.id === id); Object.assign(p, patch, { resolvedAt: new Date().toISOString() }); });
}

function Item({ p, today }) {
  const [note, setNote] = useState(p.resolution || '');
  const multi = p.kind === 'multi';
  const resolved = p.void || (multi ? p.outcomeIdx != null : p.outcome === 0 || p.outcome === 1);
  const due = !resolved && p.resolveBy && p.resolveBy <= today;
  const score = p.void ? null : multi ? (p.outcomeIdx != null ? brierMulti(p.probs, p.outcomeIdx) : null) : resolved ? brierBinary(p.p / 100, p.outcome) : null;
  return (
    <div class={`pq-item ${due ? 'due' : ''}`}>
      <div>
        <div>{p.text}</div>
        {p.outcomeDef && <div class="small muted">YES means: {p.outcomeDef}</div>}
        <div class="meta">made {String(p.made || '').slice(0, 10)} · resolve by {p.resolveBy || '—'}{p.source ? ` · source: ${p.source}` : ''}{due ? ' · DUE' : ''}</div>
      </div>
      <div class="prob-pill">{multi ? `${p.options.length} outcomes` : `${p.p}%`}</div>
      {multi && <div class="small" style={{ gridColumn: '1 / -1' }}>{p.options.map((o, k) => <span style={{ marginRight: 10 }} class={p.outcomeIdx === k ? 'brass' : ''}>{o.label} {p.probs[k] != null ? Math.round(p.probs[k] * 100) : '?'}%</span>)}</div>}
      {!resolved && (
        <div style={{ gridColumn: '1 / -1', display: 'grid', gap: 6 }}>
          <input value={note} aria-label="How was it resolved?" placeholder="How was it resolved? (what you checked)" onInput={(e) => setNote(e.currentTarget.value)} />
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {multi ? p.options.map((o, k) => <button class="btn ghost" onClick={() => resolve(p.id, { outcomeIdx: k, resolution: note })}>{o.label}</button>)
              : <><button class="btn ghost" onClick={() => resolve(p.id, { outcome: 1, resolution: note })}>Happened (YES)</button><button class="btn ghost" onClick={() => resolve(p.id, { outcome: 0, resolution: note })}>Did not (NO)</button></>}
            <button class="btn ghost" title="The outcome cannot be determined — not scored" onClick={() => resolve(p.id, { void: true, resolution: note })}>Void / ambiguous</button>
            {p.resolveBy && <button class="btn ghost" onClick={() => update((st) => { st.predictions.find((x) => x.id === p.id).resolveBy = addDays(today, 7); })}>+7 days</button>}
          </div>
        </div>
      )}
      {resolved && <div class="small muted" style={{ gridColumn: '1 / -1' }}>{p.void ? 'Void — not scored' : `Brier ${score.toFixed(3)}`}{p.resolution ? ` · ${p.resolution}` : ''}</div>}
    </div>
  );
}

function Queue() {
  const s = useStore();
  const today = todayISO();
  const due = duePredictions(s, today), open = openPredictions(s).filter((p) => !due.includes(p));
  const done = (s.predictions || []).filter((p) => !openPredictions(s).includes(p)).slice(-30).reverse();
  return (
    <div>
      <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
        <button class="btn primary" data-primary onClick={() => go('/calib/new')}>New prediction</button>
        <button class="btn ghost" onClick={() => go('/calib/stats')}>Calibration</button>
      </div>
      <h3 class="kicker brass">Due ({due.length})</h3>
      {due.map((p) => <Item p={p} today={today} />)}
      {!due.length && <p class="small muted">Nothing due.</p>}
      <h3 class="kicker brass">Open ({open.length})</h3>
      {open.map((p) => <Item p={p} today={today} />)}
      <h3 class="kicker brass">Resolved (last 30)</h3>
      {done.map((p) => <Item p={p} today={today} />)}
    </div>
  );
}

function NewPrediction() {
  const today = todayISO();
  const [d, setD] = useState({ kind: 'binary', text: '', outcomeDef: '', p: 60, resolveBy: addDays(today, 7), context: '', evidence: '', alts: '', source: '', notes: '', options: [{ label: '', p: 50 }, { label: '', p: 50 }] });
  const set = (k, v) => setD({ ...d, [k]: v });
  const errs = validatePrediction(d);
  const save = () => {
    if (errs.length) return toast(errs[0]);
    update((st) => {
      const base = { id: uid(), made: new Date().toISOString(), text: d.text.trim(), outcomeDef: d.outcomeDef.trim(), resolveBy: d.resolveBy, context: d.context, evidence: d.evidence, alts: d.alts, source: d.source, notes: d.notes, void: false, kind: d.kind };
      if (d.kind === 'multi') {
        const opts = d.options.filter((o) => o.label.trim());
        st.predictions.push({ ...base, options: opts.map((o) => ({ label: o.label.trim() })), probs: opts.map((o) => (+o.p || 0) / 100), outcomeIdx: null });
      } else st.predictions.push({ ...base, p: +d.p, outcome: null });
    });
    toast('Prediction saved'); go('/calib');
  };
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <div class="dur-chips"><button class={`chip ${d.kind === 'binary' ? 'on' : ''}`} onClick={() => set('kind', 'binary')}>Yes / no</button><button class={`chip ${d.kind === 'multi' ? 'on' : ''}`} onClick={() => set('kind', 'multi')}>Several outcomes</button></div>
      <label class="lbl">Question</label>
      <textarea rows="2" aria-label="Question" value={d.text} placeholder="e.g. Will the Thursday meeting start on time?" onInput={(e) => set('text', e.currentTarget.value)} />
      <label class="lbl">Outcome definition — what exactly counts as YES?</label>
      <textarea rows="2" aria-label="Outcome definition" value={d.outcomeDef} placeholder="e.g. Everyone is in the room and talking business by 10:05 by my phone clock" onInput={(e) => set('outcomeDef', e.currentTarget.value)} />
      {d.kind === 'binary' ? (
        <div class="bx-row"><span>Probability</span><input type="range" aria-label="Probability" min="1" max="99" value={d.p} onInput={(e) => set('p', +e.currentTarget.value)} /><output>{d.p}%</output></div>
      ) : (
        <div>
          {d.options.map((o, i) => (
            <div class="opt-row">
              <input value={o.label} aria-label={`Outcome ${i + 1}`} placeholder={`Outcome ${i + 1}`} onInput={(e) => { const op = [...d.options]; op[i] = { ...o, label: e.currentTarget.value }; set('options', op); }} />
              <input type="number" min="0" max="100" aria-label={`Probability ${i + 1}`} value={o.p} onInput={(e) => { const op = [...d.options]; op[i] = { ...o, p: e.currentTarget.value }; set('options', op); }} />
              <button class="btn ghost sm" onClick={() => set('options', d.options.filter((_, j) => j !== i))}>✕</button>
            </div>
          ))}
          <button class="btn ghost sm" onClick={() => set('options', [...d.options, { label: '', p: 0 }])}>+ outcome</button>
          <span class="small muted" style={{ marginLeft: 8 }}>sum {Math.round(d.options.reduce((a, o) => a + (+o.p || 0), 0))}%</span>
        </div>
      )}
      <label class="lbl">Resolve by</label>
      <input type="date" aria-label="Resolve by" value={d.resolveBy} onInput={(e) => set('resolveBy', e.currentTarget.value)} />
      <label class="lbl">Evidence for your number</label>
      <textarea rows="2" aria-label="Evidence for your number" value={d.evidence} onInput={(e) => set('evidence', e.currentTarget.value)} />
      <label class="lbl">Alternative explanations / what would change your mind</label>
      <textarea rows="2" aria-label="Alternative explanations" value={d.alts} onInput={(e) => set('alts', e.currentTarget.value)} />
      <label class="lbl">Resolution source (how you will check)</label>
      <input aria-label="Resolution source" value={d.source} onInput={(e) => set('source', e.currentTarget.value)} />
      {errs.length > 0 && <p class="small" style={{ color: 'var(--red)' }}>{errs[0]}</p>}
      <button class="btn primary block" data-primary disabled={errs.length > 0} onClick={save}>Save prediction</button>
    </div>
  );
}

function Reliability({ table }) {
  const W = 240, P = 26;
  const sx = (v) => P + v * (W - 2 * P), sy = (v) => W - P - v * (W - 2 * P);
  const pts = table.filter((r) => r.n);
  return (
    <svg class="rel-svg" viewBox={`0 0 ${W} ${W}`}>
      <line class="ax" x1={P} y1={W - P} x2={W - P} y2={W - P} /><line class="ax" x1={P} y1={P} x2={P} y2={W - P} />
      <line class="diag" x1={sx(0)} y1={sy(0)} x2={sx(1)} y2={sy(1)} />
      {[0, 0.5, 1].map((v) => <><text x={sx(v) - 6} y={W - 10}>{v * 100}%</text><text x={4} y={sy(v) + 3}>{v * 100}%</text></>)}
      <text x={W / 2 - 40} y={W - 1}>what you said</text>
      {pts.length > 1 && <path class="ln" d={pts.map((r, i) => `${i ? 'L' : 'M'}${sx(r.f)},${sy(r.o)}`).join(' ')} />}
      {pts.map((r) => <circle class="pt" cx={sx(r.f)} cy={sy(r.o)} r={2.5 + Math.min(6, Math.sqrt(r.n))} opacity=".85"><title>{`${Math.round(r.f * 100)}% said · ${Math.round(r.o * 100)}% happened · n=${r.n}`}</title></circle>)}
    </svg>
  );
}

function Stats() {
  const s = useStore();
  const reads = allReads(s);
  const dc = decompose(reads);
  const gap = confidenceGap(reads);
  const mr = multiReads(s);
  return (
    <div>
      {!dc ? <p class="muted">No resolved predictions yet. Make a few, resolve them when due, and your calibration appears here.</p> : (
        <>
          <div class="metric-row" style={{ marginBottom: 12 }}>
            <div><span class="big-num">{dc.brier.toFixed(3)}</span><small>Brier (lower is better)</small></div>
            <div><span class="big-num">{dc.n}</span><small>resolved reads</small></div>
            <div><span class="big-num">{Math.round(dc.base * 100)}%</span><small>base rate of YES</small></div>
          </div>
          <Reliability table={dc.table} />
          <p class="small muted" style={{ textAlign: 'center' }}>Dots on the dashed line = perfectly calibrated. Above the line: things happened more often than you said.</p>
          <h3 class="kicker brass">Murphy decomposition</h3>
          <div class="formula" data-notr>{`${getState().settings.lang === 'tr' ? 'Brier ≈ güvenilirlik − ayırma gücü + belirsizlik' : 'Brier ≈ reliability − resolution + uncertainty'}\n${dc.brier.toFixed(3)} ≈ ${dc.reliability.toFixed(3)} − ${dc.resolution.toFixed(3)} + ${dc.uncertainty.toFixed(3)}`}</div>
          <p class="small">Reliability (want low): how far your stated numbers sit from what happened. Resolution (want high): how well your numbers separate events that happen from those that do not. Uncertainty: fixed by how unpredictable the questions were. Values use 10% bins, so the identity holds approximately.</p>
          <h3 class="kicker brass">Confidence vs accuracy</h3>
          <p>{gap.gap == null ? gap.verdict : <>When you lean one way you claim <b>{Math.round(gap.conf * 100)}%</b> and are right <b>{Math.round(gap.acc * 100)}%</b> of the time ({gap.n} reads): {gap.verdict}.</>}</p>
          <h3 class="kicker brass">Confidence buckets</h3>
          <table class="tbl" style={{ width: '100%', fontSize: 13 }}>
            <thead><tr><th style={{ textAlign: 'left' }}>said</th><th>n</th><th>avg said</th><th>happened</th></tr></thead>
            <tbody>{dc.table.filter((r) => r.n).map((r) => <tr><td>{r.k * 10}–{r.k * 10 + 10}%</td><td style={{ textAlign: 'center' }}>{r.n}</td><td style={{ textAlign: 'center' }}>{Math.round(r.f * 100)}%</td><td style={{ textAlign: 'center' }}>{Math.round(r.o * 100)}%</td></tr>)}</tbody>
          </table>
          <p class="small muted">Includes predictions plus resolved people and space hypotheses from your logs.</p>
        </>
      )}
      {mr.length > 0 && (
        <>
          <h3 class="kicker brass">Several-outcome predictions</h3>
          <p>{mr.length} resolved · mean multiclass Brier {(mr.reduce((a, r) => a + r.score, 0) / mr.length).toFixed(3)} (0 = perfect, 2 = worst)</p>
        </>
      )}
    </div>
  );
}

export default function Calib({ a }) {
  const t = a === 'new' ? 'New prediction' : a === 'stats' ? 'Calibration' : 'Prediction queue';
  return (
    <div class="screen">
      <Header back title={t} kicker="11 · Prediction & Calibration" />
      {a === 'new' ? <NewPrediction /> : a === 'stats' ? <Stats /> : <Queue />}
    </div>
  );
}
