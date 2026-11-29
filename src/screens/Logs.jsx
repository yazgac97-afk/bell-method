import { tagLabel } from '../modules/index.js';
import { useState } from 'preact/hooks';
import { useStore, update, fmtDate } from '../store.js';
import { Card, Header, Icon, Resolve, toast } from '../components/ui.jsx';
import { getState } from '../store.js';
import { PredRow } from './Predict.jsx';
import { DRILLS } from './Gym.jsx';
const GNAME = Object.fromEntries(DRILLS.map((d) => [d.id, d.name]));

export function HypRow({ owner, i, h, coll }) {
  const listKey = coll === 'spaces' ? 'inferences' : 'hypotheses';
  return (
    <div class="pred">
      <div class="pred-top">
        <span class="pred-t">
          {h.text}
          <span class="muted small"> · {owner.descriptor || owner.name}</span>
        </span>
        <b class="pct">{h.p}%</b>
      </div>
      <div class="pred-bot">
        <span class="muted small">{fmtDate(owner.date)}</span>
        <Resolve
          value={h.result}
          onChange={(v) =>
            update((st) => {
              const o = st[coll].find((x) => x.id === owner.id);
              o[listKey][i].result = v;
            })
          }
        />
      </div>
    </div>
  );
}

function DeleteBtn({ onDelete }) {
  return (
    <button class="btn sm ghost" onClick={(e) => { e.stopPropagation(); onDelete(); }}>
      Delete
    </button>
  );
}

const TABS = [
  ['timeline', 'Timeline'],
  ['open', 'Open'],
  ['predictions', 'Predictions'],
  ['people', 'People'],
  ['paintings', 'Paintings'],
  ['reviews', 'Reviews'],
  ['other', 'Tests & more'],
];

// 11.0 activity timeline across every store collection (read-only; existing tabs unchanged)
const KINDS = [['training', 'Training'], ['predictions', 'Predictions'], ['notes', 'Notes'], ['cases', 'Case files'], ['art', 'Art'], ['behaviour', 'Human behaviour']];
function timeline(s) {
  const ev = [];
  Object.entries(s.gym || {}).forEach(([id, l]) => (l || []).forEach((e) => e.t && ev.push({ t: e.t, k: 'training', text: `Gym · ${GNAME[id] || id} · ${e.score}`, sub: e.level ? ['Easy', 'Medium', 'Hard'][e.level - 1] : '' })));
  const byDay = (l, k, label) => { const m = {}; (l || []).forEach((e) => { if (!e.t) return; const d = e.t.slice(0, 10); m[d] = m[d] || { n: 0, ok: 0, t: e.t }; m[d].n++; if (e.ok) m[d].ok++; if (e.t > m[d].t) m[d].t = e.t; }); Object.entries(m).forEach(([d, v]) => ev.push({ t: v.t, k, text: `${label} · ${v.n}`, sub: v.ok ? `${v.ok}/${v.n} correct` : '' })); };
  byDay((s.bayes || {}).log, 'training', 'Bayes practice');
  byDay((s.lab || {}).log, 'behaviour', 'Clip answers');
  byDay((s.gaze || {}).log, 'behaviour', 'Gaze exercises');
  ((s.okuma || {}).tests || []).forEach((e) => ev.push({ t: e.t, k: 'behaviour', text: `Book test · ${e.scope}`, sub: `${e.right}/${e.n}` }));
  (s.predictions || []).forEach((p) => { if (p.made) ev.push({ t: p.made, k: 'predictions', text: `Prediction made · ${p.text}`, sub: `${p.p}%` }); if (p.resolvedAt) ev.push({ t: p.resolvedAt, k: 'predictions', text: `Prediction resolved · ${p.text}`, sub: p.outcome === 1 ? 'happened' : p.outcome === 0 ? 'did not happen' : '' }); });
  (s.field || []).forEach((f) => ev.push({ t: f.t, k: 'notes', text: `Field note · ${f.text}`, sub: f.kind === 'impression' ? 'interpretation' : 'fact' }));
  (s.journal || []).forEach((j) => ev.push({ t: j.t, k: 'notes', text: `Journal · ${j.text}`, sub: '' }));
  Object.entries(s.reviews || {}).forEach(([d, x]) => ev.push({ t: d, k: 'notes', text: `Evening review · ${typeof x === 'string' ? x : ''}`, sub: '' }));
  Object.entries((s.lab || {}).cases || {}).forEach(([id, c]) => (c.hist || [{ t: c.t, stars: c.stars }]).forEach((h) => h.t && ev.push({ t: h.t, k: 'cases', text: `Case file · ${id}`, sub: '★'.repeat(h.stars || 0) || 'not solved' })));
  (s.studio || []).forEach((x) => ev.push({ t: x.t, k: 'art', text: `Art studio · ${x.title || x.painting || ''}`, sub: x.caught != null ? `${(x.caught || []).length ?? x.caught} museum notes` : '' }));
  (s.paintings || []).forEach((p) => p.date && ev.push({ t: p.date, k: 'art', text: `Painting drill · ${p.title || ''}`, sub: p.facts ? `${p.facts.length} facts` : '' }));
  (s.people || []).forEach((p) => p.date && ev.push({ t: p.date, k: 'training', text: `People log · ${p.descriptor || ''}`, sub: p.facts ? `${p.facts.length} facts` : '' }));
  return ev.filter((e) => e.t).sort((a, b) => (a.t < b.t ? 1 : -1));
}
function Timeline({ q }) {
  const s = useStore();
  const [k, setK] = useState('');
  const [range, setRange] = useState(30);
  const [limit, setLimit] = useState(150);
  const since = range ? new Date(Date.now() - range * 864e5).toISOString() : '';
  const ql = (q || '').toLocaleLowerCase('tr');
  const all = timeline(s).filter((e) => (!k || e.k === k) && (!since || e.t >= since) && (!ql || (e.text + ' ' + e.sub).toLocaleLowerCase('tr').includes(ql)));
  const days = [];
  all.slice(0, limit).forEach((e) => { const d = String(e.t).slice(0, 10); if (!days.length || days[days.length - 1][0] !== d) days.push([d, []]); days[days.length - 1][1].push(e); });
  return (
    <div class="tl">
      <div class="tl-filters">
        <div class="dur-chips"><button class={`chip ${!k ? 'on' : ''}`} onClick={() => setK('')}>All</button>{KINDS.map(([id, l]) => <button class={`chip ${k === id ? 'on' : ''}`} onClick={() => setK(id)}>{l}</button>)}</div>
        <select value={range} onChange={(e) => setRange(+e.currentTarget.value)} aria-label="Date range"><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option><option value={0}>All time</option></select>
      </div>
      {days.map(([d, l]) => (
        <section class="tl-day"><h4>{fmtDate(d)} <span class="muted">· {l.length}</span></h4>
          {l.map((e) => <div class={`tl-ev k-${e.k}`}><span class="tl-time num">{String(e.t).length > 10 ? String(e.t).slice(11, 16) : ''}</span><span class="tl-txt">{e.text}</span>{e.sub && <span class="tl-sub">{e.sub}</span>}</div>)}
        </section>
      ))}
      {all.length > limit && <button class="btn ghost" onClick={() => setLimit(limit + 300)}>Show more ({all.length - limit})</button>}
      {!all.length && <div class="sg-state"><b>Nothing in this range</b><span>Change the filter or date range.</span></div>}
    </div>
  );
}

export default function Logs({ tab = 'timeline' }) {
  const s = useStore();
  const [t, setT] = useState(tab);
  const [q, setQ] = useState('');
  const del = (coll, id) => {
    const arr = getState()[coll];
    const idx = arr.findIndex((x) => x.id === id);
    const item = arr[idx];
    update((st) => {
      st[coll] = st[coll].filter((x) => x.id !== id);
    });
    toast('Deleted', { label: 'Undo', fn: () => update((st) => { st[coll].splice(Math.min(idx, st[coll].length), 0, item); }) });
  };
  const match = (...parts) => !q || parts.join(' ').toLowerCase().includes(q.toLowerCase());
  const exportCSV = () => {
    const st = getState();
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    let rows, name;
    if (t === 'people') {
      name = 'people';
      rows = [['date', 'person', 'facts', 'hypothesis', 'p', 'result']];
      st.people.forEach((p) => (p.hypotheses.length ? p.hypotheses : [{}]).forEach((h) => rows.push([p.date, p.descriptor, p.facts.map((f) => f.text).join(' | '), h.text, h.p, h.result == null ? '' : h.result ? 'right' : 'wrong'])));
    } else if (t === 'paintings') {
      name = 'paintings';
      rows = [['date', 'painting', 'facts', 'caught', 'story', 'missed']];
      st.paintings.forEach((p) => rows.push([p.date, p.title, p.facts.length, p.notesTotal ? `${(p.caught || []).length}/${p.notesTotal}` : '', p.story, p.missed]));
    } else {
      name = 'predictions';
      rows = [['made', 'prediction', 'p', 'resolve_by', 'outcome', 'score']];
      st.predictions.forEach((p) => rows.push([p.made, p.text, p.p, p.resolveBy, p.outcome ?? '', p.outcome == null ? '' : ((p.p / 100 - p.outcome) ** 2).toFixed(3)]));
    }
    const csv = rows.map((r) => r.map(esc).join(',')).join('\n');
    if (location.href.indexOf('file:///android_asset/') === 0) {
      try { navigator.clipboard.writeText(csv).then(() => toast('CSV copied'), () => toast('Copy failed')); } catch (e) { toast('Copy failed'); }
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' }));
    a.download = `BellMethod-${name}.csv`;
    document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 500);
    toast(`${name}.csv saved`);
  };

  const openHyps = [];
  s.people.forEach((pe) => pe.hypotheses.forEach((h, i) => h.result == null && openHyps.push({ owner: pe, i, h, coll: 'people' })));
  s.spaces.forEach((sp) => (sp.inferences || []).forEach((h, i) => h.result == null && openHyps.push({ owner: sp, i, h, coll: 'spaces' })));
  const openPreds = s.predictions.filter((p) => p.outcome == null).sort((a, b) => (a.resolveBy < b.resolveBy ? -1 : 1));

  return (
    <div class="screen">
      <Header kicker="Everything you've recorded" title="Logs" />
      <div class="search-row">
        <Icon name="search" size={18} />
        <input placeholder="Search your logs…" value={q} onInput={(e) => setQ(e.currentTarget.value)} />
        {['predictions', 'people', 'paintings'].includes(t) && (
          <button class="icon-btn" title="Export CSV" aria-label="Export CSV" onClick={exportCSV}><Icon name="download" size={18} /></button>
        )}
      </div>
      <div class="tabs">
        {TABS.map(([k, l]) => (
          <button class={`tab ${t === k ? 'on' : ''}`} onClick={() => setT(k)}>
            {l}
          </button>
        ))}
      </div>

      {t === 'timeline' && <Timeline q={q} />}
      {t === 'open' && (
        <>
          {openPreds.length + openHyps.length === 0 && <Card class="empty small">No open reads. Nice.</Card>}
          {openPreds.length > 0 && (
            <Card>
              <div class="kicker">Predictions</div>
              {openPreds.filter((p) => match(p.text)).map((p) => (
                <PredRow p={p} />
              ))}
            </Card>
          )}
          {openHyps.length > 0 && (
            <Card>
              <div class="kicker">Hypotheses & inferences</div>
              {openHyps.map((x) => (
                <HypRow {...x} />
              ))}
            </Card>
          )}
        </>
      )}

      {t === 'predictions' &&
        (s.predictions.length ? (
          [...s.predictions].reverse().filter((p) => match(p.text)).map((p) => (
            <Card>
              <PredRow p={p} />
              <div class="right">
                <DeleteBtn onDelete={() => del('predictions', p.id)} />
              </div>
            </Card>
          ))
        ) : (
          <Card class="empty small">No predictions yet.</Card>
        ))}

      {t === 'people' &&
        (s.people.length ? (
          [...s.people].reverse().filter((pe) => match(pe.descriptor, ...pe.facts.map((f) => f.text), ...pe.hypotheses.map((h) => h.text))).map((pe) => (
            <Card>
              <div class="kicker">{fmtDate(pe.date)}</div>
              <h3>{pe.descriptor}</h3>
              <ol class="plain small">
                {pe.facts.map((f) => (
                  <li>
                    {f.text} {f.tag && <span class="tag">{tagLabel(f.tag)}</span>}
                  </li>
                ))}
              </ol>
              {pe.hypotheses.map((h, i) => (
                <HypRow owner={pe} i={i} h={h} coll="people" />
              ))}
              <div class="right">
                <DeleteBtn onDelete={() => del('people', pe.id)} />
              </div>
            </Card>
          ))
        ) : (
          <Card class="empty small">No people logged yet.</Card>
        ))}

      {t === 'paintings' &&
        (s.paintings.length ? (
          [...s.paintings].reverse().filter((p) => match(p.title, p.story, p.missed)).map((p) => (
            <Card>
              <div class="kicker">
                {fmtDate(p.date)} · {p.facts.length} facts
                {p.notesTotal ? ` · caught ${(p.caught || []).length}/${p.notesTotal} museum details` : ''}
              </div>
              <h3>{p.title || 'Untitled'}</h3>
              {p.story && <p class="small">{p.story}</p>}
              {p.missed && <p class="small brass-t">Missed: {p.missed}</p>}
              <div class="right">
                <DeleteBtn onDelete={() => del('paintings', p.id)} />
              </div>
            </Card>
          ))
        ) : (
          <Card class="empty small">No paintings yet.</Card>
        ))}

      {t === 'reviews' &&
        (Object.keys(s.reviews).length ? (
          Object.entries(s.reviews)
            .sort((a, b) => (a[0] < b[0] ? 1 : -1))
            .filter(([d, txt]) => match(txt))
            .map(([d, txt]) => (
              <Card>
                <div class="kicker">{fmtDate(d)}</div>
                <p class="small">{txt || '—'}</p>
              </Card>
            ))
        ) : (
          <Card class="empty small">No reviews yet.</Card>
        ))}

      {t === 'other' && (
        <>
          {s.tests.map((x) => (
            <Card>
              <div class="kicker">
                {x.kind === 'pre' ? 'Pre-test' : x.kind === 'post' ? 'Post-test' : `Week ${x.kind.slice(4)} test`} · {fmtDate(x.date)}
              </div>
              <h3>{x.count} observations</h3>
              {x.notes && <p class="small">{x.notes}</p>}
            </Card>
          ))}
          {s.baselines.map((b) => (
            <Card>
              <div class="kicker">Baseline · {fmtDate(b.date)}</div>
              <h3>{b.person}</h3>
              <p class="small">
                {[b.sitting, b.talking, b.pace, b.reactions, b.other].filter(Boolean).join(' · ')}
              </p>
            </Card>
          ))}
          {s.spaces.map((sp) => (
            <Card>
              <div class="kicker">Space · {fmtDate(sp.date)}</div>
              <h3>{sp.name}</h3>
              <p class="small muted">{sp.facts.length} facts</p>
              {(sp.inferences || []).map((h, i) => (
                <HypRow owner={sp} i={i} h={h} coll="spaces" />
              ))}
            </Card>
          ))}
          {!s.tests.length && !s.baselines.length && !s.spaces.length && <Card class="empty small">Nothing here yet.</Card>}
        </>
      )}
    </div>
  );
}
