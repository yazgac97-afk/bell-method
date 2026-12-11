import { useStore, allReads, brier, hitRate, calibration } from '../store.js';
import { Card, Header, go } from '../components/ui.jsx';
import { DRILLS, drillStats, Spark } from './Gym.jsx';
import { RankCard } from '../components/Extras.jsx';
import { extrasDoneCount } from '../extras.js';

function FactsChart({ data }) {
  const W = 320, H = 140, P = 26;
  if (data.length < 2)
    return <div class="empty small">Two or more painting drills draw your trend line.</div>;
  const max = Math.max(...data.map((d) => d.v), 10);
  const x = (i) => P + (i * (W - P * 1.5)) / (data.length - 1);
  const y = (v) => H - P - (v / max) * (H - P * 1.8);
  const path = data.map((d, i) => `${i ? 'L' : 'M'}${x(i)},${y(d.v)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} class="chart">
      <line x1={P} y1={H - P} x2={W - 6} y2={H - P} stroke="var(--line)" />
      <path d={path} fill="none" stroke="var(--brass)" stroke-width="2.2" />
      {data.map((d, i) => (
        <>
          <circle cx={x(i)} cy={y(d.v)} r="3.5" fill="var(--bg)" stroke="var(--brass)" stroke-width="2" />
          <text x={x(i)} y={y(d.v) - 9} text-anchor="middle" class="ch-v">{d.v}</text>
          <text x={x(i)} y={H - 8} text-anchor="middle" class="ch-l">{d.l}</text>
        </>
      ))}
    </svg>
  );
}

function CalibChart({ rows }) {
  const W = 320, H = 200, P = 40;
  const sx = (v) => P + v * (W - P - 22);
  const sy = (v) => H - P - v * (H - P - 10);
  const pts = rows.filter((r) => r.n > 0);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} class="chart">
      <line x1={sx(0)} y1={sy(0)} x2={sx(1)} y2={sy(1)} stroke="var(--line)" stroke-dasharray="4 4" />
      <line x1={sx(0)} y1={sy(0)} x2={sx(1)} y2={sy(0)} stroke="var(--line)" />
      <line x1={sx(0)} y1={sy(0)} x2={sx(0)} y2={sy(1)} stroke="var(--line)" />
      {[0, 0.5, 1].map((v) => (
        <>
          <text x={sx(v)} y={H - 12} text-anchor="middle" class="ch-l">{v * 100}%</text>
          <text x={P - 6} y={sy(v) + 4} text-anchor="end" class="ch-l">{v * 100}%</text>
        </>
      ))}
      {pts.map((r) => (
        <circle cx={sx(r.said)} cy={sy(r.happened)} r={4 + Math.min(8, r.n)} fill="var(--teal)" fill-opacity=".35" stroke="var(--teal)" />
      ))}
    </svg>
  );
}

export default function Stats() {
  const s = useStore();
  const reads = allReads(s);
  const b = brier(reads);
  const hr = hitRate(reads);
  const cal = calibration(reads);
  const ps = [...s.paintings].sort((a, b) => (a.date < b.date ? -1 : 1));
  const pre = s.tests.find((t) => t.kind === 'pre');
  // latest post-test of any week (post, post2, post3 …)
  const post = ['post5', 'post4', 'post3', 'post2', 'post'].map((k) => s.tests.find((t) => t.kind === k)).find(Boolean);
  const preds = reads.filter((r) => r.kind === 'prediction');
  const hyps = reads.filter((r) => r.kind === 'hypothesis');

  return (
    <div class="screen">
      <Header kicker="Your track record" title="Stats" />
      <RankCard full />

      <Card>
        <div class="kicker">Brier score · all resolved reads</div>
        <div class="big">{b == null ? '—' : b.toFixed(3)}</div>
        <div class="bench">
          <div class="bench-bar">
            <i style={{ left: `${Math.min(100, ((b ?? 0.25) / 0.5) * 100)}%` }} />
            <span class="bench-mid" />
          </div>
          <div class="bench-l">
            <span>0 perfect</span>
            <span>0.25 coin flip</span>
            <span>0.5</span>
          </div>
        </div>
        <p class="small muted">
          {reads.length} resolved ({preds.length} predictions, {hyps.length} hypotheses). Below 0.25 means your reads carry real information.
        </p>
      </Card>

      <div class="grid2">
        <Card class="tile">
          <div class="stat-v">{hr == null ? '—' : Math.round(hr * 100) + '%'}</div>
          <div class="stat-l">Hit rate</div>
        </Card>
        <Card class="tile">
          <div class="stat-v">
            {pre ? pre.count : '—'} → {post ? post.count : '—'}
          </div>
          <div class="stat-l">3-min test, pre → post</div>
        </Card>
      </div>

      <Card>
        <div class="kicker">Gym · personal bests · optional extras done: {extrasDoneCount(s)}</div>
        <table class="tbl small">
          <thead><tr><th>Game</th><th>Best</th><th>Last</th><th>Played</th><th>Trend</th></tr></thead>
          <tbody>
            {DRILLS.map((d) => { const st = drillStats(s, d); return (
              <tr onClick={() => go(`/gym/${d.id}`)} style={{ cursor: 'pointer' }}>
                <td>{d.icon} {d.name}</td>
                <td>{st.n ? `${st.best}${d.unit}` : '—'}</td>
                <td>{st.n ? `${st.last}${d.unit}` : '—'}</td>
                <td>{st.n || 0}</td>
                <td><Spark data={st.hist} w={60} h={18} lower={d.lower} /></td>
              </tr>
            ); })}
          </tbody>
        </table>
      </Card>

      <Card>
        <div class="kicker">Painting drill · facts listed</div>
        <FactsChart data={ps.map((p) => ({ v: (p.facts || []).length, l: `D${p.day}` }))} />
        {ps.some((p) => p.notesTotal) && (
          <p class="small muted">
            Museum details caught:{' '}
            {ps.filter((p) => p.notesTotal).map((p) => `D${p.day} ${(p.caught || []).length}/${p.notesTotal}`).join(' · ')}
          </p>
        )}
      </Card>

      <Card>
        <div class="kicker">Calibration · what you said vs what happened</div>
        {reads.length < 5 ? <div class="empty small">Resolve 5 or more reads to see calibration.</div> : <><CalibChart rows={cal} /><p class="small muted">Dashed line = perfectly calibrated. Circles above it: you were too cautious; below it: overconfident.</p></>}
        <table class="tbl small">
          <thead>
            <tr>
              <th>You said</th>
              <th>Reads</th>
              <th>Happened</th>
            </tr>
          </thead>
          <tbody>
            {cal.map((r) => (
              <tr>
                <td>{r.label}</td>
                <td>{r.n}</td>
                <td>{r.happened == null ? '—' : Math.round(r.happened * 100) + '%'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
