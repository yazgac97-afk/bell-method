// Mistake review (spaced repetition of wrong answers) + reasoning-error profile + AI question lab.
import { useMemo, useState } from 'preact/hooks';
import { useStore, update } from '../store.js';
import { Header } from '../components/ui.jsx';
import { QUIZ, SCEN, CARDS, BOOKS } from '../okuma.js';
import { dueIds, errStats, qa, ERR, LEVELS } from '../qa/engine.js';
import { generateQuestions } from '../qa/tutor.js';
import QuizRun from '../qa/QuizRun.jsx';

const pickCardsFor = (book, query, k = 8) => {
  const ws = query.toLocaleLowerCase('tr').split(/\s+/).filter((w) => w.length > 2);
  const pool = CARDS.filter((c) => book === 'all' || c.book === book);
  if (!ws.length) return [];
  return pool.map((c) => { const h = (c.title + ' ' + c.front + ' ' + c.back).toLocaleLowerCase('tr'); return [ws.filter((w) => h.includes(w.slice(0, Math.max(4, w.length - 2)))).length, c]; })
    .filter((x) => x[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, k).map((x) => x[1]);
};

function Lab() {
  const s = useStore();
  const [book, setBook] = useState('pease');
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [level, setLevel] = useState(3);
  const [res, setRes] = useState(null);
  const cards = useMemo(() => pickCardsFor(book, query), [book, query]);
  const gen = qa(s).gen || [];
  const run = async () => {
    setBusy(true); setRes(null);
    const r = await generateQuestions(cards, 4, level);
    setRes(r);
    if (r.accepted && r.accepted.length) update((st) => { st.qa = st.qa || { log: [], rev: {}, ai: {}, gen: [] }; st.qa.gen = [...(st.qa.gen || []), ...r.accepted].slice(-500); });
    setBusy(false);
  };
  return (
    <section class="card">
      <h2>AI question lab</h2>
      <p class="small">Pick a book and a topic. The AI writes new questions only from the matching source cards; each one is checked (4 distinct options of similar length, grounded answer, a reason for every wrong option, no single-cue-as-proof claims) before it is saved. Rejected questions are shown with the reason.</p>
      <div class="chip-row">{Object.entries(BOOKS).map(([k, b]) => <button class={`chip ${book === k ? 'on' : ''}`} onClick={() => setBook(k)}>{b.short}</button>)}</div>
      <div class="qr-lvls" role="group" aria-label="Difficulty level">{LEVELS.map((L) => <button class={'chip' + (level === L.n ? ' on' : '')} aria-pressed={level === L.n} title={L.d} onClick={() => setLevel(L.n)}><span class="num">{L.n}</span> {L.l}</button>)}</div>
      <input value={query} placeholder="Topic, e.g. kol kavuşturma, Duchenne gülümsemesi" aria-label="Topic" onInput={(e) => setQuery(e.currentTarget.value)} />
      <p class="small muted">{cards.length} source cards match{cards.length ? ': ' + cards.slice(0, 4).map((c) => c.title).join(' · ') : ''}</p>
      <button class="btn primary" disabled={busy || cards.length < 2} onClick={run}>{busy ? 'Writing and checking…' : 'Generate 4 questions'}</button>
      {res && !res.ok && <p class="small" style={{ color: 'var(--error)' }}>{res.text}</p>}
      {res && res.ok && (
        <div style={{ marginTop: 10 }}>
          <p><b>{res.accepted.length}</b> accepted · <b>{res.rejected.length}</b> rejected</p>
          {res.rejected.map((x) => <p class="small"><b>Rejected:</b> {(x.q && x.q.q) || '—'} <span class="muted">({x.probs.join('; ')})</span></p>)}
        </div>
      )}
      <p class="small muted" style={{ marginTop: 10 }}>{gen.length} AI questions saved; they appear in the book tests marked as AI-generated.</p>
    </section>
  );
}

export default function Review10() {
  const s = useStore();
  const [run, setRun] = useState(0);
  const all = useMemo(() => Object.fromEntries([...QUIZ, ...SCEN, ...(qa(s).gen || [])].map((q) => [q.id, q])), [run]);
  const due = dueIds(s).map((id) => all[id]).filter(Boolean);
  const rev = qa(s).rev || {};
  const stats = errStats(s);
  const total = stats.reduce((a, b) => a + b[1], 0);
  if (run) return <div class="screen"><Header title="Mistake review" /><QuizRun key={run} items={due} n={20} scope="review" mode="review" onExit={() => setRun(0)} /></div>;
  return (
    <div class="screen">
      <Header kicker="Spaced repetition of wrong answers" title="Mistake review" />
      <section class="card">
        <h2>{due.length} due today</h2>
        <p class="small">{`${Object.keys(rev).length} questions in review. A wrong answer comes back after 1 day, then 3, 7, 16 and 35 days while you keep getting it right.`}</p>
        <button class="btn primary" data-primary disabled={!due.length} onClick={() => setRun(Date.now())}>Start review</button>
      </section>
      <section class="card">
        <h2>Your reasoning-error profile</h2>
        {!stats.length && <p class="small muted">No mistakes logged yet.</p>}
        {stats.map(([k, v]) => (
          <div class="qr-cat">
            <b>{ERR[k] ? ERR[k].l : k}</b><span class="num">{v} · {Math.round((v / total) * 100)}%</span>
            <small>{ERR[k] ? ERR[k].fix : ''}</small>
          </div>
        ))}
      </section>
      <Lab />
    </div>
  );
}
