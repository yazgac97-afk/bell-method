// 10 Field Observation notebook + 15 Personal Intelligence Journal + the quick-entry sheet (Ctrl+N / Ctrl+J).
import { useEffect, useRef, useState } from 'preact/hooks';
import { useStore, update, uid, todayISO, addDays } from '../store.js';
import { Header, go, toast } from '../components/ui.jsx';

const LOCS = ['home', 'work', 'street', 'café', 'transport', 'shop', 'event', 'online', 'other'];
const ASSIGN = [
  'Observe a room for 60 seconds. Then write 15 objective details without looking.',
  'Sketch the layout of a place you visited today from memory; check it next visit.',
  'Recall five details of a conversation: words used, posture, what changed during it.',
  'Write one observation and three different explanations for it.',
  'Separate facts from impressions: write two facts and one impression about the same scene.',
  'Note one thing that changed in a familiar place since your last visit.',
];

export function FieldForm({ onDone, compact }) {
  const [d, setD] = useState({ text: '', kind: 'fact', tags: '', conf: 70, loc: 'other', follow: '', evidence: '', alt: '' });
  const ref = useRef(null);
  useEffect(() => { setTimeout(() => ref.current && ref.current.focus(), 30); }, []);
  const set = (k, v) => setD({ ...d, [k]: v });
  const save = () => {
    if (!d.text.trim()) return toast('Write what you observed');
    update((st) => { st.field = [...(st.field || []), { id: uid(), t: new Date().toISOString(), ...d, text: d.text.trim(), tags: d.tags.split(',').map((x) => x.trim()).filter(Boolean) }]; });
    toast('Field note saved'); onDone && onDone();
  };
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <textarea ref={ref} rows="3" value={d.text} placeholder="What did you see or hear? Describe, don't interpret." onInput={(e) => set('text', e.currentTarget.value)} onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); save(); } }} />
      <div class="dur-chips">
        <button class={`chip ${d.kind === 'fact' ? 'on' : ''}`} onClick={() => set('kind', 'fact')}>Objective fact</button>
        <button class={`chip ${d.kind === 'impression' ? 'on' : ''}`} onClick={() => set('kind', 'impression')}>Impression / inference</button>
      </div>
      {!compact && (
        <>
          <div class="dur-chips">{LOCS.map((l) => <button class={`chip ${d.loc === l ? 'on' : ''}`} onClick={() => set('loc', l)}>{l}</button>)}</div>
          <input value={d.tags} placeholder="Tags, comma separated" onInput={(e) => set('tags', e.currentTarget.value)} />
          {d.kind === 'impression' && <>
            <div class="bx-row"><span class="small">Confidence</span><input type="range" min="5" max="95" step="5" value={d.conf} onInput={(e) => set('conf', +e.currentTarget.value)} /><output>{d.conf}%</output></div>
            <input value={d.evidence} placeholder="Evidence you based it on" onInput={(e) => set('evidence', e.currentTarget.value)} />
            <input value={d.alt} placeholder="Another explanation that also fits" onInput={(e) => set('alt', e.currentTarget.value)} />
          </>}
          <label class="lbl">Follow-up date (optional)</label>
          <input type="date" value={d.follow} onInput={(e) => set('follow', e.currentTarget.value)} />
        </>
      )}
      <button class="btn primary block" data-primary onClick={save}>Save note<kbd class="k">Ctrl Enter</kbd></button>
      <p class="small muted">Keep notes about strangers non-identifying: no names, faces or exact places.</p>
    </div>
  );
}

export function Field({ a }) {
  const s = useStore();
  const [tag, setTag] = useState('');
  const [kind, setKind] = useState('');
  const list = (s.field || []).filter((f) => (!tag || (f.tags || []).includes(tag)) && (!kind || f.kind === kind)).slice().reverse();
  const tags = [...new Set((s.field || []).flatMap((f) => f.tags || []))];
  const today = todayISO();
  const due = (s.field || []).filter((f) => f.follow && f.follow <= today && !f.followed);
  const assignment = ASSIGN[Math.floor(Date.now() / 86400000) % ASSIGN.length];
  if (a === 'new') return <div class="screen"><Header back title="New field note" kicker="10 · Field observation" /><FieldForm onDone={() => go('/field')} /></div>;
  return (
    <div class="screen">
      <Header back title="Field notebook" kicker="10 · Field observation" />
      <section class="widget"><div class="widget-h"><h3>Today's field assignment</h3></div><p style={{ margin: 0 }}>{assignment}</p></section>
      <button class="btn primary block" data-primary style={{ margin: '12px 0' }} onClick={() => go('/field/new')}>New note<kbd class="k">Ctrl N</kbd></button>
      {due.length > 0 && <section class="widget"><div class="widget-h"><h3>Follow-ups due ({due.length})</h3></div>{due.map((f) => <div class="plan-row"><span>{f.text.slice(0, 80)}</span><span class="acts"><button title="Done" onClick={() => update((st) => { st.field.find((x) => x.id === f.id).followed = true; })}>✓</button><button title="+7 days" onClick={() => update((st) => { st.field.find((x) => x.id === f.id).follow = addDays(today, 7); })}>+7</button></span></div>)}</section>}
      <div class="dur-chips" style={{ margin: '10px 0' }}>
        <button class={`chip ${!kind ? 'on' : ''}`} onClick={() => setKind('')}>All ({(s.field || []).length})</button>
        <button class={`chip ${kind === 'fact' ? 'on' : ''}`} onClick={() => setKind('fact')}>Facts</button>
        <button class={`chip ${kind === 'impression' ? 'on' : ''}`} onClick={() => setKind('impression')}>Impressions</button>
        {tags.map((t) => <button class={`chip ${tag === t ? 'on' : ''}`} onClick={() => setTag(tag === t ? '' : t)}>#{t}</button>)}
      </div>
      {list.map((f) => (
        <div class="pq-item" style={{ gridTemplateColumns: '1fr' }}>
          <div>{f.text}</div>
          <div class="meta">{f.t.slice(0, 16).replace('T', ' ')} · {f.loc} · {f.kind === 'impression' ? `impression ${f.conf}%` : 'fact'}{(f.tags || []).length ? ' · #' + f.tags.join(' #') : ''}</div>
          {f.alt && <div class="small muted">Alternative: {f.alt}</div>}
        </div>
      ))}
      {!list.length && <p class="muted">No notes yet.</p>}
    </div>
  );
}

export function JournalForm({ onDone }) {
  const [txt, setTxt] = useState('');
  const ref = useRef(null);
  useEffect(() => { setTimeout(() => ref.current && ref.current.focus(), 30); }, []);
  const save = () => { if (!txt.trim()) return; update((st) => { st.journal = [...(st.journal || []), { id: uid(), t: new Date().toISOString(), text: txt.trim() }]; }); toast('Journal entry saved'); setTxt(''); onDone && onDone(); };
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <textarea ref={ref} rows="5" value={txt} placeholder="What did you notice today? Which assumption was wrong? What will you look for tomorrow?" onInput={(e) => setTxt(e.currentTarget.value)} onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); save(); } }} />
      <button class="btn primary block" data-primary onClick={save}>Save entry<kbd class="k">Ctrl Enter</kbd></button>
    </div>
  );
}

export function Journal() {
  const s = useStore();
  const reviews = Object.entries(s.reviews || {}).map(([d, text]) => ({ t: d, text: typeof text === 'string' ? text : JSON.stringify(text), src: 'Evening review' }));
  const all = [...(s.journal || []).map((j) => ({ ...j, src: 'Journal' })), ...reviews].sort((a, b) => (a.t < b.t ? 1 : -1));
  return (
    <div class="screen">
      <Header back title="Intelligence journal" kicker="15 · Personal journal" />
      <JournalForm />
      <h3 class="kicker brass" style={{ marginTop: 16 }}>Entries ({all.length})</h3>
      {all.map((j) => <div class="pq-item" style={{ gridTemplateColumns: '1fr' }}><div style={{ whiteSpace: 'pre-wrap' }}>{j.text}</div><div class="meta">{String(j.t).slice(0, 16).replace('T', ' ')} · {j.src}</div></div>)}
    </div>
  );
}

export function QuickSheet({ kind, onClose }) {
  useEffect(() => { const k = (e) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);
  return (
    <div class="qe-bg" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div class="qe">
        <h3>{kind === 'journal' ? 'Quick journal' : 'Quick observation'}</h3>
        {kind === 'journal' ? <JournalForm onDone={onClose} /> : <FieldForm compact onDone={onClose} />}
      </div>
    </div>
  );
}
