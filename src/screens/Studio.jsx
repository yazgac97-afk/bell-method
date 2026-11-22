// 03 · Art Observation Studio — the 7-phase session: observe → record → reconstruct → interpret → verify → compare → reflect.
// Paintings and curatorial notes come from the Week-1 module (museum sources, paraphrased). Nothing here is invented:
// "caught" is the user's own judgement of which sourced museum points they noticed.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useStore, update, uid } from '../store.js';
import { Header, go, toast } from '../components/ui.jsx';
import { MODULES } from '../modules/index.js';
import { paintingUrl, paintingPage } from '../components/PaintingView.jsx';

export const WORKS = MODULES.flatMap((m) => m.days.map((d, i) => ({ ...d, key: `w${m.week || 1}d${i + 1}` }))).filter((d) => d.painting && d.notes);

const PHASES = ['Observe', 'Record', 'Reconstruct', 'Interpret', 'Verify', 'Compare', 'Reflect'];
const EXPOSE = [60, 120, 180, 300];

function Pins({ p, pins, setPins, hidden, editable }) {
  const box = useRef(null);
  const [z, setZ] = useState(1);
  const [pend, setPend] = useState(null);
  const [txt, setTxt] = useState('');
  const add = (e) => {
    if (!editable) return;
    const r = box.current.getBoundingClientRect();
    setPend({ x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height });
    setTxt('');
  };
  const savePin = () => { if (pend && txt.trim()) { setPins([...pins, { ...pend, note: txt.trim() }]); } setPend(null); setTxt(''); };
  return (
    <div>
      <div class="dur-chips" style={{ margin: '0 0 6px' }}>
        {[1, 1.6, 2.4].map((v) => <button class={`chip ${z === v ? 'on' : ''}`} onClick={() => setZ(v)}>{v}×</button>)}
        {editable && <span class="small muted" style={{ marginLeft: 6 }}>Tap the picture to pin a detail.</span>}
      </div>
      <div style={{ overflow: 'auto', maxHeight: '70vh', borderRadius: 12, border: '1px solid var(--line)' }}>
        <div ref={box} onClick={add} style={{ position: 'relative', width: `${z * 100}%`, cursor: editable ? 'crosshair' : 'default' }}>
          {hidden ? <div class="xs-paused" style={{ aspectRatio: '4/3', display: 'grid', placeItems: 'center' }}>Picture hidden</div>
            : <img src={paintingUrl(p)} alt={p.title} style={{ width: '100%', display: 'block' }} />}
          {pend && <span style={{ position: 'absolute', left: `${pend.x * 100}%`, top: `${pend.y * 100}%`, transform: 'translate(-50%,-50%)', width: 22, height: 22, borderRadius: '50%', border: '2px dashed var(--brass)' }} />}
          {!hidden && pins.map((q, i) => (
            <span title={q.note} style={{ position: 'absolute', left: `${q.x * 100}%`, top: `${q.y * 100}%`, transform: 'translate(-50%,-50%)', width: 22, height: 22, borderRadius: '50%', background: 'var(--brass)', color: 'var(--bg)', fontSize: 11, display: 'grid', placeItems: 'center', fontFamily: 'var(--mono)', boxShadow: '0 0 0 2px var(--bg)' }}>{i + 1}</span>
          ))}
        </div>
      </div>
      {pend && (
        <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
          <input style={{ flex: 1 }} autoFocus value={txt} placeholder="What is at this point? (objective)" onInput={(e) => setTxt(e.currentTarget.value)} onKeyDown={(e) => { if (e.key === 'Enter') savePin(); if (e.key === 'Escape') setPend(null); }} />
          <button class="btn ghost" onClick={savePin}>Pin</button>
        </div>
      )}
    </div>
  );
}

function Session({ w }) {
  const s = useStore();
  const [ph, setPh] = useState(0);
  const [secs, setSecs] = useState(120);
  const [left, setLeft] = useState(null);
  const [facts, setFacts] = useState([]); // {t, kind:'fact'|'interp'}
  const [cur, setCur] = useState('');
  const [pins, setPins] = useState([]);
  const [recall, setRecall] = useState('');
  const [hyp, setHyp] = useState([{ t: '', p: 50 }]);
  const [caught, setCaught] = useState([]);
  const [reflect, setReflect] = useState('');
  const t0 = useRef(Date.now());
  useEffect(() => {
    if (left == null || left <= 0) return;
    const id = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);
  useEffect(() => { if (left === 0 && ph === 0) { toast('Time — now record what you saw'); setPh(1); } }, [left]);
  const addFact = (kind) => { if (!cur.trim()) return; setFacts([...facts, { t: cur.trim(), kind }]); setCur(''); };
  const recalled = recall.split(/\n|;|,/).map((x) => x.trim()).filter((x) => x.length > 2);
  const objective = facts.filter((f) => f.kind === 'fact').length + pins.length;
  const finish = () => {
    update((st) => {
      st.studio = [...(st.studio || []), { id: uid(), t: new Date().toISOString(), key: w.key, title: w.painting.title, secs, facts, pins, recalled: recalled.length, hyp: hyp.filter((h) => h.t.trim()), caught, total: w.notes.points.length, reflect, ms: Date.now() - t0.current }];
    });
    toast('Studio session saved');
    go('/studio');
  };
  const p = w.painting;
  return (
    <div>
      <div class="lesson-nav">{PHASES.map((x, i) => <button class={`chip ${i === ph ? 'on' : ''}`} disabled={i > ph} onClick={() => setPh(i)}>{i + 1}. {x}</button>)}</div>
      <p class="small muted" style={{ margin: '0 0 8px' }}>{p.artist} · <i>{p.title}</i> · {p.year} · {p.museum}</p>
      {ph === 0 && (
        <section>
          <p>Look without interpreting. Notice light, hands, faces, objects, clothing, the space. No writing yet.</p>
          {left == null ? (
            <div class="dur-chips" style={{ marginBottom: 8 }}>
              {EXPOSE.map((v) => <button class={`chip ${secs === v ? 'on' : ''}`} onClick={() => setSecs(v)}>{v / 60} min</button>)}
              <button class="btn primary" data-primary onClick={() => setLeft(secs)}>Start viewing</button>
            </div>
          ) : <div class="xs-bar"><span class="mono">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span><button class="btn ghost" onClick={() => { setLeft(0); }}>I'm done looking</button></div>}
          {left != null && <Pins p={p} pins={[]} setPins={() => {}} />}
        </section>
      )}
      {ph === 1 && (
        <section>
          <p>Record what you <b>see</b>. Mark each line: objective fact, or interpretation. Pin details on the picture.</p>
          <div style={{ display: 'flex', gap: 6 }}>
            <input style={{ flex: 1 }} value={cur} placeholder="e.g. A man's left hand rests on the table, palm down" onInput={(e) => setCur(e.currentTarget.value)} onKeyDown={(e) => e.key === 'Enter' && addFact('fact')} />
            <button class="btn ghost" onClick={() => addFact('fact')}>Fact</button>
            <button class="btn ghost" onClick={() => addFact('interp')}>Interpretation</button>
          </div>
          <ul class="small">{facts.map((f, i) => <li><span class={`claim ${f.kind === 'fact' ? 'res' : 'src'}`}>{f.kind === 'fact' ? 'fact' : 'interp.'}</span>{f.t} <button class="link-btn" style={{ background: 'none', border: 0, color: 'var(--muted)', cursor: 'pointer' }} onClick={() => setFacts(facts.filter((_, j) => j !== i))}>✕</button></li>)}</ul>
          <Pins p={p} pins={pins} setPins={setPins} editable />
          <ol class="small">{pins.map((q) => <li>{q.note}</li>)}</ol>
          <button class="btn primary block" data-primary disabled={objective < 1} onClick={() => setPh(2)}>Hide the picture and test recall ({objective} details)</button>
        </section>
      )}
      {ph === 2 && (
        <section>
          <p>The picture is hidden. Write every detail you remember — one per line.</p>
          <textarea rows="8" value={recall} onInput={(e) => setRecall(e.currentTarget.value)} placeholder="One detail per line" />
          <p class="small muted">{recalled.length} recalled now · {objective} recorded while looking</p>
          <button class="btn primary block" data-primary disabled={!recalled.length} onClick={() => setPh(3)}>Next: interpret</button>
        </section>
      )}
      {ph === 3 && (
        <section>
          <p>{w.paintingQuestion}</p>
          <p class="small muted">Write two or three possible explanations of the scene and give each a probability. They should not add up to more than 100%.</p>
          {hyp.map((h, i) => (
            <div class="opt-row">
              <input value={h.t} placeholder={`Explanation ${i + 1}`} onInput={(e) => { const n = [...hyp]; n[i] = { ...h, t: e.currentTarget.value }; setHyp(n); }} />
              <input type="number" min="0" max="100" value={h.p} onInput={(e) => { const n = [...hyp]; n[i] = { ...h, p: +e.currentTarget.value }; setHyp(n); }} />
              <button class="btn ghost sm" onClick={() => setHyp(hyp.filter((_, j) => j !== i))}>✕</button>
            </div>
          ))}
          <button class="btn ghost sm" onClick={() => setHyp([...hyp, { t: '', p: 0 }])}>+ explanation</button>
          <span class="small muted" style={{ marginLeft: 8 }}>sum {hyp.reduce((a, h) => a + (+h.p || 0), 0)}%</span>
          <button class="btn primary block" data-primary style={{ marginTop: 10 }} disabled={hyp.filter((h) => h.t.trim()).length < 2 || hyp.reduce((a, h) => a + (+h.p || 0), 0) > 100} onClick={() => setPh(4)}>Reveal the museum notes</button>
        </section>
      )}
      {ph === 4 && (
        <section>
          <Pins p={p} pins={pins} setPins={() => {}} />
          <h3 class="kicker brass" style={{ marginTop: 12 }}>Curatorial notes (paraphrased from the sources)</h3>
          <ol>{w.notes.points.map((x) => <li style={{ margin: '4px 0' }}>{x}</li>)}</ol>
          <p class="small">{w.notes.sources.map(([n, u]) => <><a href={u} target="_blank" rel="noopener">{n}</a> · </>)}<a href={paintingPage(p)} target="_blank" rel="noopener">image source</a></p>
          <button class="btn primary block" data-primary onClick={() => setPh(5)}>Compare with what you saw</button>
        </section>
      )}
      {ph === 5 && (
        <section>
          <p>Tick each museum point you had noticed yourself (in your record or recall). Be strict.</p>
          {w.notes.points.map((x, i) => (
            <label class="plan-row" style={{ cursor: 'pointer', margin: '4px 0' }}><input type="checkbox" checked={caught.includes(i)} onChange={() => setCaught(caught.includes(i) ? caught.filter((c) => c !== i) : [...caught, i])} /> <span class="small">{x}</span></label>
          ))}
          <div class="metric-row" style={{ margin: '10px 0' }}>
            <div><span class="big-num">{caught.length}/{w.notes.points.length}</span><small>museum points caught</small></div>
            <div><span class="big-num">{objective}</span><small>details recorded</small></div>
            <div><span class="big-num">{recalled.length}</span><small>recalled blind</small></div>
            <div><span class="big-num">{facts.filter((f) => f.kind === 'interp').length}</span><small>interpretations</small></div>
          </div>
          <button class="btn primary block" data-primary onClick={() => setPh(6)}>Reflect</button>
        </section>
      )}
      {ph === 6 && (
        <section>
          <p>Which details did you miss, and why? Where did you interpret when you thought you were observing? What will you look for first next time?</p>
          <textarea rows="5" value={reflect} onInput={(e) => setReflect(e.currentTarget.value)} />
          <button class="btn primary block" data-primary disabled={reflect.trim().length < 10} onClick={finish}>Save session</button>
        </section>
      )}
    </div>
  );
}

export default function Studio({ a }) {
  const s = useStore();
  const hist = s.studio || [];
  const w = WORKS.find((x) => x.key === a);
  if (w) return <div class="screen"><Header back title="Art Observation Studio" kicker="03 · 7-phase session" /><Session w={w} /></div>;
  const last = (k) => hist.filter((h) => h.key === k).slice(-1)[0];
  return (
    <div class="screen">
      <Header back title="Art Observation Studio" kicker="03 · Observation Academy" />
      <p class="small muted">Observe → record → reconstruct from memory → interpret with probabilities → verify against museum notes → compare → reflect. Scores are your own count of sourced museum points you noticed.</p>
      {hist.length > 0 && (
        <section class="widget" style={{ marginBottom: 12 }}>
          <div class="widget-h"><h3>Your sessions ({hist.length})</h3></div>
          {hist.slice(-6).reverse().map((h) => <p class="small" style={{ margin: '3px 0' }}><span class="mono muted">{h.t.slice(0, 10)}</span> · {h.title} · {h.caught.length}/{h.total} caught · {h.facts.filter((f) => f.kind === 'fact').length + h.pins.length} details · {h.recalled} recalled</p>)}
        </section>
      )}
      <div style={{ display: 'grid', gap: 8, gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }}>
        {WORKS.map((x) => {
          const l = last(x.key);
          return (
            <button class="plan-row" style={{ border: 0, textAlign: 'left', cursor: 'pointer', color: 'inherit', alignItems: 'flex-start', flexDirection: 'column' }} onClick={() => go('/studio/' + x.key)}>
              <b>{x.painting.title}</b>
              <span class="tag">{x.painting.artist} · {x.painting.year}</span>
              <span class="small muted">{l ? `last: ${l.caught.length}/${l.total} caught` : `${x.notes.points.length} museum points`}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
