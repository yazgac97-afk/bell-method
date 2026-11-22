import { useState } from 'preact/hooks';
import { useStore } from '../store.js';
import {
  EXTRAS, EX_CATS, EXTRA_XP, extrasFor, exRec, shuffleExtras, toggleExtra, noteExtra, addToToday,
  addCustomExtra, removeCustomExtra, customExtras, xpBreakdown, rankOf, RANKS,
} from '../extras.js';
import { Card, Icon, buzz, toast, go } from './ui.jsx';

export function ExtrasCard({ week, n, compact }) {
  const s = useStore();
  const list = extrasFor(s, week, n);
  const r = exRec(s, week, n);
  const done = r.done || {};
  const notes = r.notes || {};
  const [open, setOpen] = useState(null);
  const [adding, setAdding] = useState(false);
  const [browse, setBrowse] = useState(false);
  const nDone = list.filter((e) => done[e.id]).length;

  return (
    <Card class="extras">
      <div class="row-between">
        <div>
          <div class="kicker">Optional extras · +{EXTRA_XP} XP each</div>
          <b>{nDone}/{list.length} done</b> <span class="muted small">— do any, all, or none</span>
        </div>
        {!compact && (
          <button class="icon-btn" title="Shuffle the ones not done" onClick={() => { shuffleExtras(week, n); buzz(10); toast('New extras dealt — finished ones kept'); }}>⟳</button>
        )}
      </div>
      {list.map((e) => (
        <div class={`ex-row ${done[e.id] ? 'done' : ''}`}>
          <span class="cb" role="checkbox" aria-checked={!!done[e.id]} onClick={() => {
            const was = !!done[e.id];
            toggleExtra(week, n, e.id); buzz(was ? 6 : 14);
            if (!was) toast(`+${EXTRA_XP} XP · ${e.title}`);
          }}>{done[e.id] && <Icon name="check" size={16} />}</span>
          <div class="ex-body" onClick={() => setOpen(open === e.id ? null : e.id)}>
            <b>{e.title}</b>
            {(!compact || open === e.id) && <div class="ex-how">{e.how}</div>}
            <div class="ex-meta">
              <span class="opt-badge">optional</span>
              <span class="tag">{EX_CATS[e.cat] || 'Mine'}</span>
              <span class="muted small">{e.mins} min</span>
              {notes[e.id] && open !== e.id && <span class="muted small">· 📝</span>}
            </div>
            {open === e.id && (
              <textarea class="ex-note" rows={2} placeholder="What did you notice? (optional)" value={notes[e.id] || ''}
                onClick={(ev) => ev.stopPropagation()}
                onInput={(ev) => noteExtra(week, n, e.id, ev.currentTarget.value)} />
            )}
          </div>
        </div>
      ))}
      {compact ? (
        <div class="ex-tools"><button class="btn ghost sm" onClick={() => go(`/day/${week}/${n}`)}>Open in today's page</button></div>
      ) : (
        <>
          <div class="ex-tools">
            <button class="btn ghost sm" onClick={() => setBrowse(!browse)}>{browse ? 'Close list' : `Browse all ${EXTRAS.length + customExtras(s).length}`}</button>
            <button class="btn ghost sm" onClick={() => setAdding(!adding)}>+ My own habit</button>
          </div>
          {adding && <AddCustom week={week} n={n} onDone={() => setAdding(false)} />}
          {browse && <Browse s={s} week={week} n={n} have={list.map((e) => e.id)} />}
        </>
      )}
    </Card>
  );
}

function AddCustom({ week, n, onDone }) {
  const [t, setT] = useState('');
  const [h, setH] = useState('');
  return (
    <div style={{ marginTop: 10 }}>
      <input placeholder="e.g. Describe 3 strangers' shoes on the bus" value={t} onInput={(e) => setT(e.currentTarget.value)} />
      <input placeholder="How (optional)" value={h} onInput={(e) => setH(e.currentTarget.value)} />
      <button class="btn primary sm" disabled={!t.trim()} onClick={() => { const id = addCustomExtra(t.trim(), h.trim()); addToToday(week, n, id); toast('Saved to your extras'); onDone(); }}>Save and add to today</button>
    </div>
  );
}

function Browse({ s, week, n, have }) {
  const [cat, setCat] = useState('all');
  const all = [...EXTRAS, ...customExtras(s)];
  const shown = all.filter((e) => cat === 'all' || e.cat === cat);
  return (
    <div style={{ marginTop: 10 }}>
      <div class="chips" style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
        {[['all', 'All'], ...Object.entries(EX_CATS), ['mine', 'Mine']].map(([k, l]) => (
          <button class={`chip ${cat === k ? 'on' : ''}`} onClick={() => setCat(k)}>{l}</button>
        ))}
      </div>
      {shown.map((e) => (
        <div class="ex-row">
          <div class="ex-body">
            <b>{e.title}</b>
            <div class="ex-how">{e.how}</div>
          </div>
          {have.includes(e.id) ? <span class="count ok">today</span> : (
            <button class="btn ghost sm" onClick={() => { addToToday(week, n, e.id); toast('Added to today'); }}>Add</button>
          )}
          {e.cat === 'mine' && <button class="x" title="Delete" onClick={() => removeCustomExtra(e.id)}><Icon name="x" size={15} /></button>}
        </div>
      ))}
      {!shown.length && <p class="muted small">Nothing here yet.</p>}
    </div>
  );
}

export function RankCard({ full }) {
  const s = useStore();
  const { parts, total } = xpBreakdown(s);
  const r = rankOf(total);
  return (
    <Card class="rank" onClick={full ? undefined : () => go('/trophies')}>
      <div class="rank-card">
        <div class="rank-badge">{r.icon}</div>
        <div class="rank-mid">
          <div class="kicker">Rank · {total} XP</div>
          <b>{r.name}</b>
          <div class="xpbar"><i style={{ width: `${Math.round(r.frac * 100)}%` }} /></div>
          <div class="muted small">{r.next ? `${r.next - total} XP to ${r.nextName}` : 'Top rank reached'}</div>
        </div>
        {!full && <Icon name="chevron" />}
      </div>
      {full && (
        <>
          <div class="ranks" style={{ marginTop: 12 }}>
            {parts.map(([l, n, x, w]) => <div><span>{l} <span class="muted">{w}</span></span><span>{n} → <b>{x}</b></span></div>)}
          </div>
          <div class="kicker" style={{ marginTop: 14 }}>Ladder</div>
          <div class="ranks">
            {RANKS.map(([x, name, ic], i) => <div class={i === r.i ? 'cur' : total >= x ? 'got' : ''}><span>{ic} {name}</span><span>{x} XP</span></div>)}
          </div>
        </>
      )}
    </Card>
  );
}
