// 11 Prediction & Calibration — queue, due list, resolution workflow, Brier, Murphy decomposition, reliability diagram.
import { useState } from 'preact/hooks';
import { useStore, update, uid, allReads, addDays, todayISO, getState, fmtDateLong, uiLocale } from '../store.js';
import { Header, go, toast, Icon } from '../components/ui.jsx';
import { Tex } from '../components/Tex.jsx';
import { exportText } from '../exportfile.js';
import { openPredictions, duePredictions, decompose, confidenceGap, multiReads, validatePrediction, brierBinary, brierMulti, vagueness, brierTrend, predictionsCSV } from '../calib.js';
import { CoachButton } from '../components/CoachSheet.jsx';

function resolve(id, patch) {
  update((st) => { const p = st.predictions.find((x) => x.id === id); Object.assign(p, patch, { resolvedAt: new Date().toISOString() }); });
}

const overdue = (d, today) => Math.round((Date.parse(today) - Date.parse(d)) / 864e5);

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
        {p.outcomeDef && <div class="small muted"><span>YES means:</span> {p.outcomeDef}</div>}
        <div class="meta"><span>made</span> <time dateTime={String(p.made || '').slice(0, 10)}>{fmtDateLong(p.made)}</time> · <span>resolve by</span> <time dateTime={p.resolveBy || ''}>{fmtDateLong(p.resolveBy)}</time>{p.source ? <> · <span>source:</span> {p.source}</> : ''}</div>
        {due && <span class="sg-badge warn">{overdue(p.resolveBy, today) > 0 ? `Overdue ${overdue(p.resolveBy, today)} d` : 'Due today'}</span>}
        {!resolved && !due && p.resolveBy && <span class="sg-badge">{`In ${-overdue(p.resolveBy, today)} d`}</span>}
        {resolved && <span class={`sg-badge ${p.void ? '' : 'ok'}`}>{p.void ? 'Void' : 'Resolved'}</span>}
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

async function exportPreds(kind) {
  const preds = getState().predictions || [];
  const day = todayISO();
  const r = kind === 'csv' ? await exportText(`SherlockGym-predictions-${day}.csv`, predictionsCSV(preds), 'text/csv') : await exportText(`SherlockGym-predictions-${day}.json`, JSON.stringify(preds, null, 1), 'application/json');
  toast(r === 'file' ? 'Export saved to Downloads' : r === 'copied' ? 'Export copied to the clipboard' : 'Export failed');
}

function Queue() {
  const s = useStore();
  const today = todayISO();
  const [tab, setTab] = useState('due');
  const [q, setQ] = useState('');
  const all = s.predictions || [];
  const openAll = openPredictions(s);
  const due = duePredictions(s, today), open = openAll.filter((p) => !due.includes(p));
  const resolved = all.filter((p) => !openAll.includes(p) && !p.void).slice().reverse();
  const voided = all.filter((p) => p.void).slice().reverse();
  const lists = { due, open, resolved, void: voided };
  const match = (p) => !q || `${p.text} ${p.outcomeDef || ''} ${p.resolution || ''}`.toLowerCase().includes(q.toLowerCase());
  const cur = (lists[tab] || []).filter(match);
  const EMPTY = { due: 'Nothing is due. Open predictions appear here on their resolution date.', open: 'No open predictions. Make one about something you will be able to check.', resolved: 'Nothing resolved yet. Resolve due predictions to see your calibration.', void: 'No void predictions.' };
  return (
    <div>
      <div class="pq-tools">
        <button class="btn primary" data-primary onClick={() => go('/calib/new')}><Icon name="plus" size={16} /> New prediction</button>
        <button class="btn ghost" onClick={() => go('/calib/stats')}><Icon name="trend" size={16} /> Calibration</button>
        <span class="grow" />
        <button class="btn ghost sm" disabled={!all.length} onClick={() => exportPreds('csv')}><Icon name="download" size={14} /> CSV</button>
        <button class="btn ghost sm" disabled={!all.length} onClick={() => exportPreds('json')}><Icon name="download" size={14} /> JSON</button>
      </div>
      <div class="tabs pq-tabs" role="tablist" aria-label="Prediction states">
        {[['due', 'Due'], ['open', 'Open'], ['resolved', 'Resolved'], ['void', 'Void']].map(([k, l]) => (
          <button role="tab" aria-selected={tab === k} class={`tab ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)}>{l} <span class="tab-n">{lists[k].length}</span></button>
        ))}
      </div>
      {all.length > 6 && <input class="pq-search" type="search" aria-label="Search predictions" placeholder="Search predictions" value={q} onInput={(e) => setQ(e.currentTarget.value)} />}
      {cur.map((p) => <Item p={p} today={today} />)}
      {!cur.length && <div class="sg-state"><Icon name="info" size={18} /><p>{q ? 'No prediction matches the search.' : EMPTY[tab]}</p>{tab === 'open' && !q && <button class="btn sm" onClick={() => go('/calib/new')}>New prediction</button>}</div>}
    </div>
  );
}

function NewPrediction() {
  const today = todayISO();
  const [d, setD] = useState({ kind: 'binary', text: '', outcomeDef: '', p: 60, resolveBy: addDays(today, 7), context: '', evidence: '', alts: '', source: '', notes: '', options: [{ label: '', p: 50 }, { label: '', p: 50 }] });
  const set = (k, v) => setD({ ...d, [k]: v });
  const errs = validatePrediction(d);
  const vg = vagueness(d);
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
        <div class="bx-row bx11"><label for="np-p">Probability</label><input type="range" aria-label="Probability" min="1" max="99" value={d.p} onInput={(e) => set('p', +e.currentTarget.value)} /><span class="bx-num"><input id="np-p" type="number" min="1" max="99" value={d.p} onInput={(e) => { const v = Math.round(+e.currentTarget.value); if (v >= 1 && v <= 99) set('p', v); }} /><span>%</span></span></div>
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
      <div class="date-row"><input type="date" lang={uiLocale()} aria-label="Resolve by" aria-describedby="rb-read" value={d.resolveBy} onInput={(e) => set('resolveBy', e.currentTarget.value)} />
        <span id="rb-read" class="small muted" data-notr>{fmtDateLong(d.resolveBy)}</span></div>
      <label class="lbl">Evidence for your number</label>
      <textarea rows="2" aria-label="Evidence for your number" value={d.evidence} onInput={(e) => set('evidence', e.currentTarget.value)} />
      <label class="lbl">Alternative explanations / what would change your mind</label>
      <textarea rows="2" aria-label="Alternative explanations" value={d.alts} onInput={(e) => set('alts', e.currentTarget.value)} />
      <label class="lbl">Resolution source (how you will check)</label>
      <input aria-label="Resolution source" value={d.source} onInput={(e) => set('source', e.currentTarget.value)} />
      {(d.text.trim().length > 7 || d.outcomeDef.trim().length > 7) && vg.vague && (
        <div class="sg-state warn vague-warn" role="status">
          <Icon name="alert" size={18} />
          <div>
            <b>This may be hard to judge later.</b>
            {vg.words.length > 0 && <p class="small" data-notr>{(getState().settings.lang === 'tr' ? 'Belirsiz sözcükler: ' : 'Vague words: ') + vg.words.map((w) => `“${w}”`).join(', ')}</p>}
            {vg.measurable === false && <p class="small">The outcome definition has no number, time or threshold. Say exactly what you will check and when.</p>}
            <p class="small muted">You can still save it; vague predictions make your calibration less informative.</p>
          </div>
        </div>
      )}
      {errs.length > 0 && <p class="small" style={{ color: 'var(--red)' }}>{errs[0]}</p>}
      <button class="btn primary block" data-primary disabled={errs.length > 0} onClick={save}>Save prediction</button>
    </div>
  );
}

function Reliability({ table, onPick }) {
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
      {pts.map((r) => <g class="pt-g" role="button" tabIndex={0} aria-label={`${r.k * 10}–${r.k * 10 + 10}%: n=${r.n}`} onClick={() => onPick && onPick(r.k)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick && onPick(r.k); } }}>
        <circle class="pt" cx={sx(r.f)} cy={sy(r.o)} r={2.5 + Math.min(6, Math.sqrt(r.n))} opacity=".85"><title>{`${Math.round(r.f * 100)}% said · ${Math.round(r.o * 100)}% happened · n=${r.n}`}</title></circle>
        <text class="pt-n" x={sx(r.f) + 7} y={sy(r.o) - 6}>{`n=${r.n}`}</text></g>)}
    </svg>
  );
}

function TrendChart({ pts }) {
  const W = 560, H = 190, pl = 40, pr = 12, pt = 12, pb = 26;
  const top = Math.max(0.3, ...pts.map((p) => p.rolling), ...pts.map((p) => p.cumulative));
  const X = (i) => pl + ((i - 1) / Math.max(1, pts.length - 1)) * (W - pl - pr);
  const Y = (v) => pt + (1 - v / top) * (H - pt - pb);
  const line = (k) => pts.map((p, j) => `${j ? 'L' : 'M'}${X(p.i).toFixed(1)},${Y(p[k]).toFixed(1)}`).join(' ');
  const last = pts[pts.length - 1];
  return (
    <figure class="seqchart">
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Brier over ${pts.length} resolved predictions: cumulative ${last.cumulative.toFixed(3)}, last 10 ${last.rolling.toFixed(3)}`}>
        {[0, 0.1, 0.2, 0.25, top].filter((g, k, a) => g <= top && a.indexOf(g) === k).map((g) => <g><line x1={pl} x2={W - pr} y1={Y(g)} y2={Y(g)} class={`sc-grid ${g === 0.25 ? 'ref' : ''}`} /><text x={pl - 6} y={Y(g) + 4} class="sc-ax" text-anchor="end">{g.toFixed(2)}</text></g>)}
        <text x={W - pr} y={Y(0.25) - 4} class="sc-ax" text-anchor="end">0.25 = 50% guess</text>
        <path d={line('cumulative')} class="sc-truth" />
        <path d={line('rolling')} class="sc-mine" />
        <text x={pl} y={H - 6} class="sc-ax">{pts[0].t}</text><text x={W - pr} y={H - 6} class="sc-ax" text-anchor="end">{last.t}</text>
      </svg>
      <figcaption class="legend small"><span><i class="lg-truth" />Cumulative Brier</span><span><i class="lg-mine" />Last 10</span><span class="muted">Lower is better</span></figcaption>
    </figure>
  );
}

function Stats() {
  const s = useStore();
  const reads = allReads(s);
  const dc = decompose(reads);
  const gap = confidenceGap(reads);
  const mr = multiReads(s);
  const tr3 = getState().settings.lang === 'tr' ? ['güvenilirlik', 'ayırma gücü', 'belirsizlik'] : ['reliability', 'resolution', 'uncertainty'];
  const trend = brierTrend(s.predictions || [], 10);
  const [bin, setBin] = useState(null);
  const binRow = dc && bin != null ? dc.table[bin] : null;
  return (
    <div>
      {!dc ? <p class="muted">No resolved predictions yet. Make a few, resolve them when due, and your calibration appears here.</p> : (
        <>
          <div class="metric-row" style={{ marginBottom: 12 }}>
            <div><span class="big-num">{dc.brier.toFixed(3)}</span><small>Brier (lower is better)</small></div>
            <div><span class="big-num">{dc.n}</span><small>resolved reads</small></div>
            <div><span class="big-num">{Math.round(dc.base * 100)}%</span><small>base rate of YES</small></div>
          </div>
          <Reliability table={dc.table} onPick={setBin} />
          <CoachButton ctx={{
            module: 'calibration', title: 'Calibration',
            data: { resolved_reads: dc.n, brier: dc.brier, reliability: dc.reliability, resolution: dc.resolution, uncertainty: dc.uncertainty, bins: dc.table.filter((r) => r.n).map((r) => ({ bin: `${r.k * 10}-${r.k * 10 + 10}%`, n: r.n, mean_forecast: r.f, observed: r.o })), confidence_gap: gap.gap },
            records: { n: dc.n },
            local: {
              level: { en: `${dc.n} resolved reads. Brier ${dc.brier.toFixed(3)}. ${gap.gap == null ? gap.verdict : `Average confidence ${Math.round(gap.conf * 100)}%, hit rate ${Math.round(gap.acc * 100)}%: ${gap.verdict}.`}`, tr: `${dc.n} sonuçlanmış okuma. Brier ${dc.brier.toFixed(3).replace('.', ',')}. ${gap.gap == null ? `Henüz yeterli sonuçlanmış tahmin yok (10 gerekiyor, ${gap.n} var).` : `Ortalama güvenin %${Math.round(gap.conf * 100)}, isabet oranın %${Math.round(gap.acc * 100)}: ${gap.gap > 0.05 ? 'aşırı güvenlisin; uç sayıları %50\'ye doğru çek' : gap < -0.05 ? 'yetersiz güvenlisin; kanıt iyiyse daha güçlü sayılar ver' : 'ortalamada iyi kalibre'}.`}` },
              missed: (() => { const w = dc.table.filter((r) => r.n >= 3).map((r) => ({ r, d: Math.abs(r.f - r.o) })).sort((a, b) => b.d - a.d)[0]; return w ? { en: `Largest gap: the ${w.r.k * 10}–${w.r.k * 10 + 10}% bin (n=${w.r.n}) — you said ${Math.round(w.r.f * 100)}% on average, ${Math.round(w.r.o * 100)}% happened.`, tr: `En büyük fark: %${w.r.k * 10}–${w.r.k * 10 + 10} dilimi (n=${w.r.n}) — ortalama %${Math.round(w.r.f * 100)} dedin, %${Math.round(w.r.o * 100)} gerçekleşti.` } : null; })(),
            },
          }} />
          <p class="small muted" style={{ textAlign: 'center' }}>Dots on the dashed line = perfectly calibrated. Above the line: things happened more often than you said. Tap a dot or a row to see the predictions in it.</p>
          {dc.n < 20 && <p class="small sg-state">{`Only ${dc.n} resolved reads: too few to read a trend into the diagram. Each dot shows its n.`}</p>}
          <h3 class="kicker brass">Calibration over time</h3>
          {trend.length >= 3 ? <TrendChart pts={trend} /> : <p class="small muted">{`Resolve at least 3 yes/no predictions to see a trend (now ${trend.length}).`}</p>}
          <h3 class="kicker brass">Murphy decomposition</h3>
          <div class="formula tex-f">
            <Tex block tex={`\\mathrm{BS}=\\tfrac{1}{N}\\sum_{i=1}^{N}(p_i-o_i)^2\\;\\approx\\;\\underbrace{${dc.reliability.toFixed(3)}}_{\\text{${tr3[0]}}}-\\underbrace{${dc.resolution.toFixed(3)}}_{\\text{${tr3[1]}}}+\\underbrace{${dc.uncertainty.toFixed(3)}}_{\\text{${tr3[2]}}}`} />
            <Tex block tex={`\\mathrm{BS}=${dc.brier.toFixed(3)}`} />
          </div>
          <p class="small">Reliability (want low): how far your stated numbers sit from what happened. Resolution (want high): how well your numbers separate events that happen from those that do not. Uncertainty: fixed by how unpredictable the questions were. Values use 10% bins, so the identity holds approximately.</p>
          <h3 class="kicker brass">Confidence vs accuracy</h3>
          <p>{gap.gap == null ? gap.verdict : <>When you lean one way you claim <b>{Math.round(gap.conf * 100)}%</b> and are right <b>{Math.round(gap.acc * 100)}%</b> of the time ({gap.n} reads): {gap.verdict}.</>}</p>
          <h3 class="kicker brass">Confidence buckets</h3>
          <table class="tbl" style={{ width: '100%', fontSize: 13 }}>
            <thead><tr><th style={{ textAlign: 'left' }}>said</th><th>n</th><th>avg said</th><th>happened</th></tr></thead>
            <tbody>{dc.table.filter((r) => r.n).map((r) => <tr class={`cal-row ${bin === r.k ? 'on' : ''}`} tabIndex={0} onClick={() => setBin(bin === r.k ? null : r.k)} onKeyDown={(e) => { if (e.key === 'Enter') setBin(bin === r.k ? null : r.k); }}><td>{r.k * 10}–{r.k * 10 + 10}%</td><td style={{ textAlign: 'center' }}>{r.n}</td><td style={{ textAlign: 'center' }}>{Math.round(r.f * 100)}%</td><td style={{ textAlign: 'center' }}>{Math.round(r.o * 100)}%</td></tr>)}</tbody>
          </table>
          {binRow && binRow.n > 0 && (
            <section class="cal-bin" aria-live="polite">
              <b class="small">{`${binRow.k * 10}–${binRow.k * 10 + 10}% · n=${binRow.n}`}</b>
              <ul class="small">{binRow.items.map((r) => <li class={r.o ? 'ok' : 'no'}><span>{r.o ? '✓' : '✗'}</span> <span data-notr>{`${Math.round(r.p * 100)}%`}</span> · <span data-notr>{r.label || '—'}</span> <small class="muted">{r.kind === 'prediction' ? 'prediction' : 'hypothesis'}</small></li>)}</ul>
              <button class="btn ghost sm" onClick={() => setBin(null)}>Close</button>
            </section>
          )}
          <p class="small muted">Includes predictions plus resolved people and space hypotheses from your logs.</p>
          <p class="small muted">Grouping: forecasts are put into ten 10%-wide bins by the number you gave (a 100% forecast goes into the 90–100% bin); each bin's average forecast and observed frequency feed the reliability and resolution terms.</p>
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
