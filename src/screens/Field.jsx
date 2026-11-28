// 10 Field Observation notebook + 15 Personal Intelligence Journal + the quick-entry sheet (Ctrl+N / Ctrl+J).
import { useEffect, useRef, useState } from 'preact/hooks';
import { useStore, update, uid, todayISO, addDays } from '../store.js';
import { Header, go, toast, Icon } from '../components/ui.jsx';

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
  const [d, setD] = useState({ text: '', kind: 'fact', tags: '', conf: 70, loc: 'other', follow: '', evidence: '', alt: '', context: '' });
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
      <div class="seg fn-kind" role="group" aria-label="Type of note">
        <button aria-pressed={d.kind === 'fact'} onClick={() => set('kind', 'fact')}><span class="fn-dot fact" /> Objective fact</button>
        <button aria-pressed={d.kind === 'impression'} onClick={() => set('kind', 'impression')}><span class="fn-dot imp" /> Impression / inference</button>
      </div>
      <p class="small muted" style={{ margin: 0 }}>{d.kind === 'fact' ? 'A fact is something a camera could confirm.' : 'An interpretation adds meaning — give your evidence, an alternative and how sure you are.'}</p>
      {!compact && (
        <>
          <div class="dur-chips">{LOCS.map((l) => <button class={`chip ${d.loc === l ? 'on' : ''}`} onClick={() => set('loc', l)}>{l}</button>)}</div>
          <input value={d.context} placeholder="Context (situation, time of day) — optional" aria-label="Context" onInput={(e) => set('context', e.currentTarget.value)} />
          <input value={d.tags} placeholder="Tags, comma separated" aria-label="Tags" onInput={(e) => set('tags', e.currentTarget.value)} />
          {d.kind === 'impression' && <>
            <div class="bx-row"><span class="small">Confidence</span><input type="range" aria-label="Confidence" min="5" max="95" step="5" value={d.conf} onInput={(e) => set('conf', +e.currentTarget.value)} /><output>{d.conf}%</output></div>
            <input aria-label="Evidence" value={d.evidence} placeholder="Evidence you based it on" onInput={(e) => set('evidence', e.currentTarget.value)} />
            <input aria-label="Alternative explanation" value={d.alt} placeholder="Another explanation that also fits" onInput={(e) => set('alt', e.currentTarget.value)} />
          </>}
          <label class="lbl">Follow-up date (optional)</label>
          <input type="date" aria-label="Follow-up date" value={d.follow} onInput={(e) => set('follow', e.currentTarget.value)} />
        </>
      )}
      <button class="btn primary block" data-primary onClick={save}>Save note<kbd class="k">Ctrl Enter</kbd></button>
      <p class="small muted">Keep notes about strangers non-identifying: no names, faces or exact places.</p>
    </div>
  );
}

function Verify({ f }) {
  const [note, setNote] = useState('');
  const set = (result) => update((st) => { const x = st.field.find((y) => y.id === f.id); x.followed = true; x.verify = { result, note: note.trim(), t: new Date().toISOString() }; });
  return (
    <div class="fn-verify">
      <input value={note} placeholder="What did you find? (optional)" aria-label="Verification note" onInput={(e) => setNote(e.currentTarget.value)} />
      <div class="row-actions">
        <button class="btn sm ghost" onClick={() => set('confirmed')}>Confirmed</button>
        <button class="btn sm ghost" onClick={() => set('refuted')}>Not confirmed</button>
        <button class="btn sm ghost" onClick={() => set('unclear')}>Unclear</button>
        <button class="btn sm ghost" onClick={() => update((st) => { st.field.find((x) => x.id === f.id).follow = addDays(todayISO(), 7); })}>+7 days</button>
      </div>
    </div>
  );
}
const VER = { confirmed: ['Confirmed', 'ok'], refuted: ['Not confirmed', 'bad'], unclear: ['Unclear', 'warn'] };

export function Field({ a }) {
  const s = useStore();
  const [tag, setTag] = useState('');
  const [kind, setKind] = useState('');
  const [q, setQ] = useState('');
  const ql = q.trim().toLocaleLowerCase('tr');
  const hit = (f) => !ql || [f.text, f.context, f.evidence, f.alt, f.loc, ...(f.tags || []), (f.verify || {}).note].join(' ').toLocaleLowerCase('tr').includes(ql);
  const list = (s.field || []).filter((f) => (!tag || (f.tags || []).includes(tag)) && (!kind || f.kind === kind) && hit(f)).slice().reverse();
  const tags = [...new Set((s.field || []).flatMap((f) => f.tags || []))];
  const today = todayISO();
  const due = (s.field || []).filter((f) => f.follow && f.follow <= today && !f.followed);
  const assignment = ASSIGN[Math.floor(Date.now() / 86400000) % ASSIGN.length];
  const nF = (s.field || []).filter((f) => f.kind !== 'impression').length, nI = (s.field || []).length - nF;
  if (a === 'new') return <div class="screen fn"><Header back title="New field note" kicker="10 · Field observation" /><div class="fn-form-wrap"><FieldForm onDone={() => go('/field')} /></div></div>;
  return (
    <div class="screen fn">
      <Header back title="Field notebook" kicker="10 · Field observation" />
      <div class="fn-assign"><Icon name="target" size={18} /><div><b>Today's field assignment</b><p>{assignment}</p></div></div>
      <div class="fn-bar">
        <button class="btn primary" data-primary onClick={() => go('/field/new')}><Icon name="plus" size={16} /> New note<kbd class="k">Ctrl N</kbd></button>
        <input type="search" value={q} onInput={(e) => setQ(e.currentTarget.value)} placeholder="Search notes, tags, evidence…" aria-label="Search notes" />
      </div>
      {due.length > 0 && (
        <section class="fn-due" aria-label="Follow-ups due">
          <h3>Follow-ups due ({due.length})</h3>
          {due.map((f) => <div class="fn-due-row"><p>{f.text}</p><Verify f={f} /></div>)}
        </section>
      )}
      <div class="dur-chips fn-filters">
        <button class={`chip ${!kind ? 'on' : ''}`} onClick={() => setKind('')}>All ({(s.field || []).length})</button>
        <button class={`chip ${kind === 'fact' ? 'on' : ''}`} onClick={() => setKind('fact')}><span class="fn-dot fact" /> Facts ({nF})</button>
        <button class={`chip ${kind === 'impression' ? 'on' : ''}`} onClick={() => setKind('impression')}><span class="fn-dot imp" /> Impressions ({nI})</button>
        {tags.map((t) => <button class={`chip ${tag === t ? 'on' : ''}`} onClick={() => setTag(tag === t ? '' : t)}>#{t}</button>)}
      </div>
      <div class="fn-list">
        {list.map((f) => (
          <article class={`fn-note ${f.kind === 'impression' ? 'imp' : 'fact'}`}>
            <div class="fn-head"><span class={`sg-badge ${f.kind === 'impression' ? 'warn' : 'info'}`}>{f.kind === 'impression' ? `Interpretation · ${f.conf}%` : 'Fact'}</span><span class="num muted">{f.t.slice(0, 16).replace('T', ' ')}</span><span class="muted">{f.loc}</span>{f.verify && <span class={`sg-badge ${VER[f.verify.result][1]}`}>{VER[f.verify.result][0]}</span>}</div>
            <p class="fn-text">{f.text}</p>
            {f.context && <p class="fn-meta"><b>Context:</b> {f.context}</p>}
            {f.evidence && <p class="fn-meta"><b>Evidence:</b> {f.evidence}</p>}
            {f.alt && <p class="fn-meta"><b>Alternative:</b> {f.alt}</p>}
            {f.verify && f.verify.note && <p class="fn-meta"><b>Verification:</b> {f.verify.note}</p>}
            {f.follow && !f.followed && <p class="fn-meta muted">Follow-up on {f.follow}</p>}
            {(f.tags || []).length > 0 && <p class="fn-tags">{f.tags.map((t) => <span>#{t}</span>)}</p>}
          </article>
        ))}
      </div>
      {!list.length && <div class="sg-state"><b>{(s.field || []).length ? 'No note matches' : 'No notes yet'}</b><span>{(s.field || []).length ? 'Clear the search or filters.' : 'Start with today’s assignment above, or press Ctrl N anywhere.'}</span></div>}
    </div>
  );
}

const PROMPTS = [
  'What did you notice today that others probably missed?',
  'Which assumption turned out to be wrong, and what gave it away?',
  'Where did you interpret while you thought you were observing?',
  'What will you look for first tomorrow?',
  'Which prediction surprised you, and why?',
];
const DRAFT = 'sg-journal-draft';
export function JournalForm({ onDone, big }) {
  const [txt, setTxt] = useState(() => { try { return localStorage.getItem(DRAFT) || ''; } catch (e) { return ''; } });
  const [savedAt, setSavedAt] = useState(null);
  const ref = useRef(null);
  useEffect(() => { setTimeout(() => ref.current && ref.current.focus(), 30); }, []);
  useEffect(() => { const h = setTimeout(() => { try { if (txt) localStorage.setItem(DRAFT, txt); else localStorage.removeItem(DRAFT); setSavedAt(txt ? new Date() : null); } catch (e) {} }, 500); return () => clearTimeout(h); }, [txt]);
  const save = () => { if (!txt.trim()) return; update((st) => { st.journal = [...(st.journal || []), { id: uid(), t: new Date().toISOString(), text: txt.trim() }]; }); toast('Journal entry saved'); setTxt(''); try { localStorage.removeItem(DRAFT); } catch (e) {} onDone && onDone(); };
  return (
    <div class={`jr-form ${big ? 'big' : ''}`}>
      {big && <div class="jr-prompts" role="group" aria-label="Writing prompts">{PROMPTS.map((p) => <button class="chip" onClick={() => setTxt((x) => (x ? x + '\n\n' : '') + p + '\n')}>{p}</button>)}</div>}
      <textarea ref={ref} rows={big ? 10 : 5} value={txt} aria-label="Journal entry" placeholder="What did you notice today? Which assumption was wrong? What will you look for tomorrow?" onInput={(e) => setTxt(e.currentTarget.value)} onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); save(); } }} />
      <div class="jr-actions">
        <span class="small muted" aria-live="polite">{savedAt ? 'Draft saved on this device' : ''}</span>
        <button class="btn primary" data-primary onClick={save} disabled={!txt.trim()}>Save entry<kbd class="k">Ctrl Enter</kbd></button>
      </div>
    </div>
  );
}

function sessionsOn(s, day) {
  const n = (l, f) => (l || []).filter((e) => String(f(e) || '').slice(0, 10) === day).length;
  const gym = Object.values(s.gym || {}).reduce((a, l) => a + n(l, (e) => e.t), 0);
  const out = [];
  if (gym) out.push(`${gym} gym`);
  const p = n(s.predictions, (e) => e.made); if (p) out.push(`${p} predictions`);
  const f = n(s.field, (e) => e.t); if (f) out.push(`${f} field notes`);
  const st = n(s.studio, (e) => e.t); if (st) out.push(`${st} studio`);
  const c = n((s.lab || {}).log, (e) => e.t); if (c) out.push(`${c} clips`);
  return out;
}

export function Journal() {
  const s = useStore();
  const [q, setQ] = useState('');
  const [month, setMonth] = useState('');
  const reviews = Object.entries(s.reviews || {}).map(([d, text]) => ({ t: d, text: typeof text === 'string' ? text : JSON.stringify(text), src: 'Evening review' }));
  const all = [...(s.journal || []).map((j) => ({ ...j, src: 'Journal' })), ...reviews].sort((a, b) => (a.t < b.t ? 1 : -1));
  const months = [...new Set(all.map((j) => String(j.t).slice(0, 7)))];
  const ql = q.trim().toLocaleLowerCase('tr');
  const list = all.filter((j) => (!month || String(j.t).startsWith(month)) && (!ql || j.text.toLocaleLowerCase('tr').includes(ql)));
  return (
    <div class="screen jr">
      <Header back title="Intelligence journal" kicker="15 · Personal journal" />
      <JournalForm big />
      <div class="jr-bar">
        <h3>Entries ({list.length}{list.length !== all.length ? ` of ${all.length}` : ''})</h3>
        <input type="search" value={q} onInput={(e) => setQ(e.currentTarget.value)} placeholder="Search entries…" aria-label="Search entries" />
        {months.length > 1 && <select value={month} onChange={(e) => setMonth(e.currentTarget.value)} aria-label="Month"><option value="">All months</option>{months.map((m) => <option value={m}>{m}</option>)}</select>}
      </div>
      {list.map((j) => { const day = String(j.t).slice(0, 10); const rel = sessionsOn(s, day); return (
        <article class="jr-entry">
          <div class="jr-meta"><span class="num">{String(j.t).slice(0, 16).replace('T', ' ')}</span><span class="sg-badge">{j.src}</span>{rel.length > 0 && <span class="muted small">That day: {rel.join(' · ')}</span>}</div>
          <div class="jr-text">{j.text}</div>
        </article>
      ); })}
      {!list.length && <div class="sg-state"><b>{all.length ? 'No entry matches' : 'No entries yet'}</b><span>{all.length ? 'Clear the search or month filter.' : 'Write a few lines tonight — prompts above help you start.'}</span></div>}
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
