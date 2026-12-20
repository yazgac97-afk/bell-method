// 03 · Art Observation Studio — the 7-phase session: observe → record → reconstruct → interpret → verify → compare → reflect.
// Paintings and curatorial notes come from the Week-1 module (museum sources, paraphrased). Nothing here is invented:
// "caught" is the user's own judgement of which sourced museum points they noticed.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useStore, update, uid } from '../store.js';
import { Header, Icon, go, toast } from '../components/ui.jsx';
import ZoomPan from '../components/ZoomPan.jsx';
import { tr } from '../i18n.js';
import { MODULES } from '../modules/index.js';
import { paintingPage } from '../components/PaintingView.jsx';
import { usePaintingSrc } from '../media.js';

// a gallery thumbnail: the stored copy when the paintings pack is on the device
function Thumb({ p }) {
  const src = usePaintingSrc(p);
  return src ? <img src={src} alt="" loading="lazy" decoding="async" onError={(e) => { e.currentTarget.style.display = 'none'; }} /> : null;
}

export const WORKS = MODULES.flatMap((m) => m.days.map((d, i) => ({ ...d, key: `w${m.week || 1}d${i + 1}` }))).filter((d) => d.painting && d.notes);

const PHASES = ['Observe', 'Record', 'Reconstruct', 'Interpret', 'Verify', 'Compare', 'Reflect'];
const PHASE_HINT = [
  'Look without interpreting: light, hands, faces, objects, clothing, the space. No writing yet.',
  'Record what you see. Mark each line Fact (Olgu) or Interpretation (Yorum). Tap Pin mode, then the picture, to tie a note to a spot.',
  'The picture is hidden. Write every detail you remember — one per line.',
  'Offer two or three explanations of the scene with probabilities (total ≤ 100%).',
  'Read the museum notes, paraphrased from the cited sources.',
  'Tick each museum point you had noticed yourself. Be strict.',
  'What did you miss, and why? Where did you interpret while you thought you were observing?',
];
const EXPOSE = [60, 120, 180, 300];
const DRAFT = 'sg-studio-draft-v1';
const loadDraft = (key) => { try { const d = JSON.parse(localStorage.getItem(DRAFT) || 'null'); return d && d.key === key ? d : null; } catch (e) { return null; } };


// interpretive words that often slip into "facts" (Turkish + English)
const INTERP = /(?<!\p{L})(gibi|sanki|galiba|muhtemelen|belki|üzgün|mutlu|kızgın|öfkeli|korkmuş|endişeli|şaşkın|düşünüyor|bekliyor|istiyor|seviyor|seems?|looks? like|probably|maybe|perhaps|sad|happy|angry|afraid|worried|thinking|waiting|wants?|loves?)(?!\p{L})/iu;
export const interpWord = (t) => { const m = (t || '').match(INTERP); return m ? m[0] : null; };

// per-phase check question with a transparent rubric (auto-checked where the app can measure it)
function PhaseCheck({ ph, obs, recall, hyp, sum, caught, reflect, secs }) {
  const facts = obs.filter((o) => o.kind === 'fact');
  const recalled = recall.split(/\n|;/).map((x) => x.trim()).filter((x) => x.length > 2);
  const items = [
    { q: 'Did you scan the whole picture before settling on one part?', r: [['Viewing time of at least 2 minutes', secs >= 120], ['Next time: edges, background, hands, then faces', null]] },
    { q: 'Is every Fact something a camera could confirm?', r: [['At least 5 facts', facts.length >= 5], ['No interpretive words in Facts', facts.length > 0 && !facts.some((f) => interpWord(f.t))], ['At least one detail pinned on the picture', obs.some((o) => o.pin)], ['Interpretations kept separate', obs.some((o) => o.kind === 'interp') || facts.length >= 5]] },
    { q: 'How much of what you recorded survived without the picture?', r: [['Recalled at least half of your facts', facts.length > 0 && recalled.length >= Math.ceil(facts.length / 2)], ['Each recalled detail on its own line', recalled.length > 0]] },
    { q: 'Are your explanations competing, specific and calibrated?', r: [['Two or more explanations', hyp.filter((h) => h.t.trim()).length >= 2], ['Probabilities add up to 100% or less', sum <= 100], ['No explanation given 100%', !hyp.some((h) => +h.p >= 100)]] },
    { q: 'Which museum point surprised you most, and why did you miss it?', r: [['Read every note before comparing', true]] },
    { q: 'Were you strict about what you really noticed?', r: [['Ticked only points you had written or recalled', null]] },
    { q: 'Does your reflection name a miss, a confusion and a plan?', r: [['Mentions something you missed', /kaçır|miss|görmedim|fark etmedim/i.test(reflect)], ['Mentions an interpretation you mistook for a fact', /yorum|interpret/i.test(reflect)], ['Says what you will look at first next time', /bir dahaki|next time|önce|first/i.test(reflect)]] },
  ][ph];
  if (!items) return null;
  return (
    <details class="st-check-q">
      <summary>Check question</summary>
      <p>{items.q}</p>
      <ul>{items.r.map(([l, ok]) => <li class={ok === true ? 'ok' : ok === false ? 'no' : ''}>{ok === true ? '✓' : ok === false ? '○' : '·'} {l}</li>)}</ul>
      <small class="muted">✓ checked by the app · ○ not yet · · for you to judge</small>
    </details>
  );
}

function Stepper({ ph, maxPh, setPh }) {
  return (
    <ol class="st-steps" aria-label="Session phases">
      {PHASES.map((x, i) => (
        <li class={`${i === ph ? 'on' : ''} ${i < maxPh || (i <= maxPh && i !== ph) ? 'done' : ''}`}>
          <button disabled={i > maxPh} aria-current={i === ph ? 'step' : undefined} onClick={() => setPh(i)} title={x}>
            <span class="st-n">{i < maxPh && i !== ph ? <Icon name="check" size={14} /> : i + 1}</span>
            <span class="st-l">{x}</span>
          </button>
        </li>
      ))}
    </ol>
  );
}

function ObsList({ obs, setObs, active, setActive, readOnly }) {
  const [edit, setEdit] = useState(null);
  const [txt, setTxt] = useState('');
  const [undo, setUndo] = useState([]);
  let pinN = 0;
  const numbered = obs.map((o) => ({ ...o, n: o.pin ? ++pinN : null }));
  const del = (i) => { setUndo([...undo, { o: obs[i], i }].slice(-10)); setObs(obs.filter((_, j) => j !== i)); };
  const undoLast = () => { const u = undo[undo.length - 1]; if (!u) return; const n = [...obs]; n.splice(Math.min(u.i, n.length), 0, u.o); setObs(n); setUndo(undo.slice(0, -1)); };
  const save = (i) => { if (txt.trim()) { const n = [...obs]; n[i] = { ...n[i], t: txt.trim() }; setObs(n); } setEdit(null); };
  const kind = (i, k) => { const n = [...obs]; n[i] = { ...n[i], kind: k }; setObs(n); };
  return (
    <div class="st-obs">
      <div class="st-obs-h">
        <b>Observations</b>
        <span class="muted">{obs.filter((o) => o.kind === 'fact').length} facts · {obs.filter((o) => o.kind === 'interp').length} interpretations</span>
        {undo.length > 0 && <button class="btn ghost sm" onClick={undoLast}><Icon name="undo" size={16} /> Undo</button>}
      </div>
      {obs.length === 0 && <p class="muted small">No observations yet.</p>}
      <ul>
        {numbered.map((o, i) => (
          <li id={'ob-' + o.id} class={`st-ob ${active === o.id ? 'on' : ''}`} onClick={() => setActive(o.id)}>
            {o.n ? <span class={`st-pinno ${o.kind === 'interp' ? 'interp' : ''}`}>{o.n}</span> : <span class="st-pinno none" aria-hidden="true">·</span>}
            <div class="st-ob-main">
              {edit === i ? (
                <input value={txt} autoFocus onInput={(e) => setTxt(e.currentTarget.value)} onKeyDown={(e) => { if (e.key === 'Enter') save(i); if (e.key === 'Escape') { e.stopPropagation(); setEdit(null); } }} onBlur={() => save(i)} aria-label="Edit observation" />
              ) : <span class="st-ob-t">{o.t}</span>}
              {o.kind === 'fact' && interpWord(o.t) && <span class="st-warn">May be an interpretation: “{interpWord(o.t)}”</span>}
              {!readOnly && (
                <div class="st-ob-k" role="group" aria-label="Type">
                  <button class={o.kind === 'fact' ? 'on' : ''} aria-pressed={o.kind === 'fact'} onClick={(e) => { e.stopPropagation(); kind(i, 'fact'); }}>Fact</button>
                  <button class={o.kind === 'interp' ? 'on interp' : ''} aria-pressed={o.kind === 'interp'} onClick={(e) => { e.stopPropagation(); kind(i, 'interp'); }}>Interpretation</button>
                </div>
              )}
              {readOnly && <span class={`st-kind ${o.kind}`}>{o.kind === 'fact' ? 'Fact' : 'Interpretation'}</span>}
            </div>
            {!readOnly && edit !== i && (
              <div class="st-ob-act">
                <button class="sg-tb" title="Edit" aria-label="Edit" onClick={(e) => { e.stopPropagation(); setEdit(i); setTxt(o.t); }}><Icon name="edit" size={17} /></button>
                <button class="sg-tb" title="Delete" aria-label="Delete" onClick={(e) => { e.stopPropagation(); del(i); }}><Icon name="trash" size={17} /></button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Session({ w }) {
  const d0 = useMemo(() => loadDraft(w.key), [w.key]);
  const [ph, setPhRaw] = useState(d0 ? d0.ph : 0);
  const [maxPh, setMaxPh] = useState(d0 ? d0.maxPh : 0);
  const [secs, setSecs] = useState(d0 ? d0.secs : 120);
  const [endsAt, setEndsAt] = useState(d0 ? d0.endsAt : null);
  const [now, setNow] = useState(Date.now());
  const [obs, setObs] = useState(d0 ? d0.obs : []); // {id, t, kind:'fact'|'interp', pin:{x,y}|null}
  const [cur, setCur] = useState(d0 && d0.cur ? d0.cur : '');
  const [curKind, setCurKind] = useState('fact');
  const [pinMode, setPinMode] = useState(false);
  const [pend, setPend] = useState(null);
  const [active, setActive] = useState(null);
  const [recall, setRecall] = useState(d0 ? d0.recall : '');
  const [hyp, setHyp] = useState(d0 ? d0.hyp : [{ t: '', p: 50 }, { t: '', p: 30 }]);
  const [caught, setCaught] = useState(d0 ? d0.caught : []);
  const [reflect, setReflect] = useState(d0 ? d0.reflect : '');
  const [peeked, setPeeked] = useState(d0 ? !!d0.peeked : false);
  const [sheet, setSheet] = useState('mid');
  const t0 = useRef(d0 ? d0.t0 : Date.now());
  useEffect(() => { if (d0) toast('Unsaved session restored'); }, []);
  // draft survives fold/unfold, app switching and process death
  useEffect(() => {
    try { localStorage.setItem(DRAFT, JSON.stringify({ key: w.key, ph, maxPh, secs, endsAt, obs, cur, recall, hyp, caught, reflect, peeked, t0: t0.current })); } catch (e) {}
  }, [ph, maxPh, secs, endsAt, obs, cur, recall, hyp, caught, reflect, peeked]);
  const left = endsAt == null ? null : Math.max(0, Math.ceil((endsAt - now) / 1000));
  useEffect(() => {
    if (endsAt == null || left <= 0) return;
    const id = setTimeout(() => setNow(Date.now()), 250);
    return () => clearTimeout(id);
  }, [endsAt, now]);
  const setPh = (i) => {
    if (maxPh >= 2 && i <= 1 && !peeked) setPeeked(true);
    setPhRaw(i);
    setMaxPh(Math.max(maxPh, i));
    setPinMode(false);
    setPend(null);
  };
  useEffect(() => { if (left === 0 && ph === 0 && endsAt != null) { toast('Time — now record what you saw'); setPh(1); } }, [left]);
  const add = (kind, pin) => {
    if (!cur.trim()) return;
    const o = { id: uid(), t: cur.trim(), kind: kind || curKind, pin: pin || null };
    setObs([...obs, o]);
    setCur('');
    setPend(null);
    setActive(o.id);
  };
  const recalled = recall.split(/\n|;/).map((x) => x.trim()).filter((x) => x.length > 2);
  const facts = obs.filter((o) => o.kind === 'fact');
  const sum = hyp.reduce((a, h) => a + (+h.p || 0), 0);
  const p = w.painting;
  const pimg = usePaintingSrc(p);
  let n = 0;
  const pins = obs.filter((o) => o.pin).map((o) => ({ id: o.id, x: o.pin.x, y: o.pin.y, n: ++n, kind: o.kind, note: o.t }));
  if (pend) pins.push({ id: 'pend', x: pend.x, y: pend.y, n: '+', kind: curKind, note: '' });
  const finish = () => {
    update((st) => {
      st.studio = [...(st.studio || []), {
        id: uid(), t: new Date().toISOString(), key: w.key, title: p.title, secs,
        facts: obs.map((o) => ({ t: o.t, kind: o.kind })),
        pins: obs.filter((o) => o.pin).map((o) => ({ x: o.pin.x, y: o.pin.y, note: o.t, kind: o.kind })),
        recalled: recalled.length, recallText: recalled, hyp: hyp.filter((h) => h.t.trim()), caught, total: w.notes.points.length,
        reflect, peeked, ms: Date.now() - t0.current,
      }];
    });
    try { localStorage.removeItem(DRAFT); } catch (e) {}
    toast('Studio session saved');
    go('/studio');
  };
  const discard = () => {
    if (!confirm(tr('Discard this session? Your notes for this painting will be lost.'))) return;
    try { localStorage.removeItem(DRAFT); } catch (e) {}
    go('/studio');
  };
  const hidden = ph === 2 || (ph === 0 && endsAt == null);
  const cta = [
    endsAt == null ? { l: 'Start viewing', run: () => { setEndsAt(Date.now() + secs * 1000); setNow(Date.now()); } } : { l: "I'm done looking", run: () => { setEndsAt(Date.now()); setPh(1); } },
    { l: 'Hide picture, test recall', run: () => setPh(2), dis: facts.length < 1, why: 'Add at least one fact first.' },
    { l: 'Next: interpret', run: () => setPh(3), dis: !recalled.length, why: 'Write at least one remembered detail.' },
    { l: 'Reveal the museum notes', run: () => setPh(4), dis: hyp.filter((h) => h.t.trim()).length < 2 || sum > 100, why: sum > 100 ? 'Probabilities add up to more than 100%.' : 'Write at least two explanations.' },
    { l: 'Compare with what you saw', run: () => setPh(5) },
    { l: 'Next: reflect', run: () => setPh(6) },
    { l: 'Save session', run: finish, dis: reflect.trim().length < 10, why: 'Write a short reflection (10+ characters).' },
  ][ph];
  return (
    <div class={`st-ws sheet-${sheet}`}>
      <div class="st-img">
        <ZoomPan
          key={pimg ? 'img' : 'wait'} src={pimg || undefined} alt={p.title} hidden={hidden}
          hiddenLabel={ph === 2 ? 'Picture hidden — recall from memory' : 'Choose a viewing time, then start'}
          pins={ph >= 1 ? pins : []} pinMode={ph === 1 && pinMode}
          onPin={(x, y) => { setPend({ x, y }); setSheet('mid'); setTimeout(() => { const el = document.getElementById('st-add'); el && el.focus(); }, 30); }}
          onPinClick={(id) => { setActive(id); const el = document.getElementById('ob-' + id); el && el.scrollIntoView && el.scrollIntoView({ block: 'nearest' }); }}
          activePin={active}
          caption={<><b>{p.artist}</b> · <i>{p.title}</i> · {p.year} · {p.museum}</>}
        />
      </div>
      <aside class="st-panel" aria-label="Session panel">
        <button class="st-grab" onClick={() => setSheet(sheet === 'full' ? 'peek' : sheet === 'peek' ? 'mid' : 'full')} aria-label="Resize panel"><span /></button>
        <Stepper ph={ph} maxPh={maxPh} setPh={setPh} />
        <div class="st-body">
          <h2 class="st-h">{ph + 1}. {PHASES[ph]}</h2>
          <p class="st-hint">{ph === 3 ? w.paintingQuestion : PHASE_HINT[ph]}</p>
          {ph === 3 && <p class="st-hint muted">{PHASE_HINT[3]}</p>}
          {peeked && ph >= 2 && <p class="small" style={{ color: 'var(--warning)' }}>You reopened the picture after the recall step; this is noted in the saved session.</p>}

          {ph === 0 && (
            endsAt == null ? (
              <div class="st-row">
                <span class="muted">Viewing time</span>
                {EXPOSE.map((v) => <button class={`chip ${secs === v ? 'on' : ''}`} aria-pressed={secs === v} onClick={() => setSecs(v)}>{v / 60} min</button>)}
              </div>
            ) : <div class="st-timer" role="timer" aria-live="off"><span class="num">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span><span class="muted">remaining</span></div>
          )}

          {ph === 1 && (
            <>
              <div class="st-add">
                <div class="st-seg" role="group" aria-label="Observation type">
                  <button class={curKind === 'fact' ? 'on' : ''} aria-pressed={curKind === 'fact'} onClick={() => setCurKind('fact')}>Fact</button>
                  <button class={curKind === 'interp' ? 'on interp' : ''} aria-pressed={curKind === 'interp'} onClick={() => setCurKind('interp')}>Interpretation</button>
                </div>
                <div class="st-add-row">
                  <input id="st-add" value={cur} placeholder={pend ? 'What is at this pin?' : "e.g. A man's left hand rests on the table, palm down"} onInput={(e) => setCur(e.currentTarget.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(null, pend); } if (e.key === 'Escape' && pend) { e.stopPropagation(); setPend(null); } }} aria-label="New observation" />
                  <button class="btn ghost" onClick={() => add(null, pend)} disabled={!cur.trim()}><Icon name="plus" size={18} /> Add</button>
                </div>
                <div class="st-row">
                  <button class={`btn sm ${pinMode ? 'primary' : 'ghost'}`} aria-pressed={pinMode} onClick={() => { setPinMode(!pinMode); setPend(null); }}><Icon name="pin" size={16} /> {pinMode ? 'Pin mode on — tap the picture' : 'Pin mode'}</button>
                  {pend && <button class="btn sm ghost" onClick={() => setPend(null)}>Cancel pin</button>}
                </div>
              </div>
              <ObsList obs={obs} setObs={setObs} active={active} setActive={setActive} />
            </>
          )}

          {ph === 2 && (
            <>
              <textarea rows="8" value={recall} onInput={(e) => setRecall(e.currentTarget.value)} placeholder="One detail per line" aria-label="Recalled details" />
              <p class="small muted">{recalled.length} recalled now · {facts.length} facts recorded while looking</p>
            </>
          )}

          {ph === 3 && (
            <>
              {hyp.map((h, i) => (
                <div class="st-hyp">
                  <input value={h.t} placeholder={`Explanation ${i + 1}`} aria-label={`Explanation ${i + 1}`} onInput={(e) => { const nn = [...hyp]; nn[i] = { ...h, t: e.currentTarget.value }; setHyp(nn); }} />
                  <label class="st-pct"><input type="number" min="0" max="100" inputMode="numeric" value={h.p} aria-label={`Probability ${i + 1}`} onInput={(e) => { const nn = [...hyp]; nn[i] = { ...h, p: +e.currentTarget.value }; setHyp(nn); }} />%</label>
                  <button class="sg-tb" title="Remove" aria-label="Remove explanation" onClick={() => setHyp(hyp.filter((_, j) => j !== i))}><Icon name="x" size={16} /></button>
                </div>
              ))}
              <div class="st-row"><button class="btn ghost sm" onClick={() => setHyp([...hyp, { t: '', p: 0 }])}><Icon name="plus" size={16} /> Explanation</button><span class={`small ${sum > 100 ? 'bad-t' : 'muted'}`}>Total {sum}%</span></div>
            </>
          )}

          {ph === 4 && (
            <>
              <ol class="st-notes">{w.notes.points.map((x) => <li>{x}</li>)}</ol>
              <p class="small">Sources: {w.notes.sources.map(([nm, u]) => <><a href={u} target="_blank" rel="noopener">{nm}</a> · </>)}<a href={paintingPage(p)} target="_blank" rel="noopener">image source</a></p>
            </>
          )}

          {ph === 5 && (
            <>
              {w.notes.points.map((x, i) => (
                <label class="st-check"><input type="checkbox" checked={caught.includes(i)} onChange={() => setCaught(caught.includes(i) ? caught.filter((c) => c !== i) : [...caught, i])} /><span>{x}</span></label>
              ))}
              <div class="st-metrics">
                <div><b class="num">{caught.length}/{w.notes.points.length}</b><span>museum points caught</span></div>
                <div><b class="num">{facts.length}</b><span>facts recorded</span></div>
                <div><b class="num">{recalled.length}</b><span>recalled blind</span></div>
                <div><b class="num">{obs.length - facts.length}</b><span>interpretations</span></div>
              </div>
              <ObsList obs={obs} setObs={setObs} active={active} setActive={setActive} readOnly />
            </>
          )}

          <PhaseCheck ph={ph} obs={obs} recall={recall} hyp={hyp} sum={sum} caught={caught} reflect={reflect} secs={secs} />
          {ph === 6 && <textarea rows="6" value={reflect} onInput={(e) => setReflect(e.currentTarget.value)} aria-label="Reflection" placeholder="What did you miss, and why?" />}
        </div>
        <div class="st-cta">
          {cta.dis && cta.why && <p class="small muted" style={{ margin: '0 0 6px' }}>{cta.why}</p>}
          <div class="st-cta-row">
            <button class="btn ghost" onClick={discard} title="Discard session">Discard</button>
            <button class="btn primary" data-primary disabled={cta.dis} onClick={cta.run}>{cta.l}<kbd>Ctrl ↵</kbd></button>
          </div>
        </div>
      </aside>
    </div>
  );
}

export default function Studio({ a }) {
  const s = useStore();
  const hist = s.studio || [];
  const w = WORKS.find((x) => x.key === a);
  if (w) return <div class="screen st-screen"><Session w={w} /></div>;
  const [cmp, setCmp] = useState(null);
  const sessionsOf = (k) => hist.filter((h) => h.key === k);
  const ratio = (h) => (h.total ? h.caught.length / h.total : 0);
  const details = (h) => h.facts.filter((f) => f.kind === 'fact').length + h.pins.length;
  return (
    <div class="screen">
      <Header back title="Art Observation Studio" kicker="7-phase session" />
      <p class="small muted">Observe → record → reconstruct from memory → interpret with probabilities → verify against museum notes → compare → reflect. Scores are your own count of sourced museum points you noticed.</p>
      <div class="st-gallery">
        {WORKS.map((x) => {
          const ss = sessionsOf(x.key), l = ss[ss.length - 1];
          return (
            <article class="st-card">
              <button class="st-thumb" onClick={() => go('/studio/' + x.key)} aria-label={`Start a session: ${x.painting.title}`}>
                <Thumb p={x.painting} />
                <span class="st-thumb-ph" aria-hidden="true"><Icon name="image" size={28} /></span>
              </button>
              <div class="st-card-b">
                <b class="st-card-t">{x.painting.title}</b>
                <span class="small muted">{x.painting.artist} · {x.painting.year}</span>
                <div class="st-card-m">
                  {l ? <span class="sg-badge ok">{`last: ${l.caught.length}/${l.total} caught`}</span> : <span class="sg-badge">{`${x.notes.points.length} museum points`}</span>}
                  {ss.length > 0 && <span class="small muted">{`${ss.length} sessions`}</span>}
                </div>
                {ss.length > 1 && <span class="st-spark" aria-label={`Points caught per session: ${ss.map((h) => h.caught.length).join(', ')}`}>{ss.slice(-10).map((h) => <i style={{ height: `${Math.max(8, ratio(h) * 100)}%` }} title={`${h.t.slice(0, 10)} · ${h.caught.length}/${h.total}`} />)}</span>}
                <div class="st-card-a">
                  <button class="btn primary sm" onClick={() => go('/studio/' + x.key)}><Icon name="play" size={14} /> {ss.length ? 'New session' : 'Start'}</button>
                  {ss.length > 1 && <button class="btn ghost sm" aria-pressed={cmp === x.key} onClick={() => setCmp(cmp === x.key ? null : x.key)}><Icon name="columns" size={14} /> Compare sessions</button>}
                </div>
              </div>
            </article>
          );
        })}
      </div>
      {cmp && (() => {
        const ss = sessionsOf(cmp), A = ss[0], B = ss[ss.length - 1], w = WORKS.find((x) => x.key === cmp);
        const rows = [['Museum points caught', (h) => `${h.caught.length}/${h.total}`, (h) => h.caught.length], ['Details recorded', details, details], ['Recalled blind', (h) => h.recalled, (h) => h.recalled], ['Interpretations', (h) => h.facts.filter((f) => f.kind !== 'fact').length, null], ['Viewing time', (h) => `${Math.round(h.secs / 60 * 10) / 10} min`, null], ['Picture re-checked during recall', (h) => (h.peeked ? 'yes' : 'no'), null]];
        return (
          <section class="widget st-cmp" aria-label="Session comparison">
            <div class="widget-h"><h3>{`${w.painting.title}: first vs latest session`}</h3><button class="btn ghost sm" onClick={() => setCmp(null)} aria-label="Close comparison"><Icon name="x" size={14} /></button></div>
            <table class="tbl">
              <thead><tr><th /><th>{A.t.slice(0, 10)}</th><th>{B.t.slice(0, 10)}</th><th>Change</th></tr></thead>
              <tbody>{rows.map(([l, f, n]) => { const d = n ? n(B) - n(A) : null; return <tr><td>{l}</td><td class="num">{f(A)}</td><td class="num">{f(B)}</td><td class={`num ${d > 0 ? 'ok-t' : d < 0 ? 'bad-t' : ''}`}>{d == null ? '' : d > 0 ? `+${d}` : d}</td></tr>; })}</tbody>
            </table>
            <p class="small muted">Museum points you caught only in the latest session: {w.notes.points.filter((_, i) => B.caught.includes(i) && !A.caught.includes(i)).length || 'none'}.</p>
          </section>
        );
      })()}
      {hist.length > 0 && (
        <section class="widget" style={{ marginTop: 14 }}>
          <div class="widget-h"><h3>{`Your sessions (${hist.length})`}</h3></div>
          {hist.slice(-6).reverse().map((h) => <p class="small" style={{ margin: '3px 0' }}><span class="mono muted">{h.t.slice(0, 10)}</span> · {h.title} · {h.caught.length}/{h.total} caught · {h.facts.filter((f) => f.kind === 'fact').length + h.pins.length} details · {h.recalled} recalled</p>)}
        </section>
      )}
    </div>
  );
}

