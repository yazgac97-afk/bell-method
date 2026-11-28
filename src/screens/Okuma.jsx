import QuizRun from '../qa/QuizRun.jsx';
import OpenRun from '../qa/OpenRun.jsx';
import { CardMedia } from './BookCourse.jsx';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { useStore } from '../store.js';
import { Header, Icon, go, buzz, toast } from '../components/ui.jsx';
import { sfx, confetti } from '../components/fx.js';
import {
  CARDS, QUIZ, SCEN, BOOKS, TOPICS, topicOf, filterCards, buildQueue, dueCards, newCards, rate, srsOf, isLearned,
  saveTest, topicStats, shuffle, ok,
} from '../okuma.js';

const BOOKF = 'bell-okuma-book';
function useBook() {
  const [b, setB] = useState(() => { try { return sessionStorage.getItem(BOOKF) || 'all'; } catch (e) { return 'all'; } });
  return [b, (v) => { setB(v); try { sessionStorage.setItem(BOOKF, v); } catch (e) {} }];
}
function BookChips({ book, setBook }) {
  return (
    <div class="filter-row">
      {[['all', 'All books'], ...Object.entries(BOOKS).map(([k, v]) => [k, v.short])].map(([k, l]) => (
        <button class={`fchip ${book === k ? 'on' : ''}`} onClick={() => setBook(k)}>{l}</button>
      ))}
    </div>
  );
}

// ------------------------------------------------------------------ hub
export default function Okuma({ a, b, c }) {
  if (a === 't') return <TopicPage topic={b} />;
  if (a === 'study') return <Study scope={b} book={c} />;
  if (a === 'test') return <Quiz scope={b} book={c} mode="quiz" />;
  if (a === 'case') return <Quiz scope={b} book={c} mode="case" />;
  if (a === 'browse') return <Browse topic={b} />;
  if (a === 'explain') return <div class="screen"><Header back kicker="Reading people" title="Explain it" /><OpenRun cards={filterCards(b || 'all', c || 'all')} n={5} title={topicOf(b || 'all')[1]} onExit={() => history.back()} /></div>;
  return <Hub />;
}

// 11.0: the Human Behaviour hub groups its 14 entry points into Practice, Video & photo and
// Books, adds a card search that opens the card browser, and keeps every original route.
const QK = 'bell-okuma-q';
const HUB = [
  ['Practice', [
    ['check', 'Mixed test', '10 questions', (b) => `/okuma/test/all/${b}`],
    ['shuffle', 'Scenarios', 'What is this person showing?', (b) => `/okuma/case/all/${b}`],
    ['edit', 'Explain it', 'Open answers scored with a 4-point rubric', (b) => `/okuma/explain/all/${b}`],
    ['history', 'Mistake review', 'Wrong answers come back on a schedule', () => '/review'],
  ]],
  ['Video & photo', [
    ['video', 'Video test', 'Every movement acted by real-looking people', () => '/videos'],
    ['play', 'Scene', 'Guess the movement in a short scene', () => '/scene'],
    ['images', 'Photo test', 'Photos of real-looking people', () => '/photos'],
    ['edit', 'Photo board', 'Mark up your own photos', () => '/board'],
    ['ai', 'AI reading', 'Claude reads a clip and grades your reading', () => '/ai'],
  ]],
  ['Books', [
    ['book', 'Pease · Body Language', 'The whole book chapter by chapter, with tests and AI', () => '/pease'],
    ['book', 'Effective Body Language', 'Topic by topic, with tests and AI', () => '/etkili'],
    ['book', 'Chase Hughes · 6MX', 'The whole book chapter by chapter, with clips', () => '/6mx'],
    ['book', 'Paul Ekman', 'Face, emotion and lies: three books in one module', () => '/ekman'],
    ['book', "Pandora's Box", 'DiCarlo, with acted scenes', () => '/pandora'],
    ['eye', 'NLP eye movements', 'The claim and the scientific test', () => '/nlp'],
    ['spark', 'Ask AI', 'Ask anything about all the books', () => '/sor'],
  ]],
];
function Hub() {
  const s = useStore();
  const [book, setBook] = useBook();
  const [q, setQ] = useState('');
  const list = filterCards('all', book);
  const due = dueCards(s, list).length;
  const fresh = newCards(s, list).length;
  const learned = list.filter((c) => isLearned(srsOf(s, c.id))).length;
  const tests = (ok(s).tests || []);
  const last = tests[tests.length - 1];
  const qq = q.trim().toLocaleLowerCase('tr');
  const hits = qq.length > 1 ? list.filter((c) => (c.title + ' ' + c.front + ' ' + c.back).toLocaleLowerCase('tr').includes(qq)).length : 0;
  const topicHits = qq.length > 1 ? TOPICS.filter(([k, title, , desc]) => `${title} ${desc} ${topicOf(k)[1]} ${topicOf(k)[3]}`.toLocaleLowerCase('tr').includes(qq)).map((t) => t[0]) : null;
  const openSearch = () => { try { sessionStorage.setItem(QK, q.trim()); } catch (e) {} go('/okuma/browse/all'); };
  return (
    <div class="screen">
      <Header kicker={`${CARDS.length} cards · ${QUIZ.length + SCEN.length} questions`} title="Reading people"
        actions={<button class="icon-btn" title="Scene" aria-label="Scene" onClick={() => go('/scene')}><Icon name="play" size={18} /></button>} />

      <section class="ok-hero" aria-label="Card status">
        <div class="ok-hero-n"><b>{due}</b><span>cards due</span></div>
        <div class="ok-hero-n"><b>{learned}</b><span>learned</span></div>
        <div class="ok-hero-n"><b>{fresh}</b><span>new</span></div>
      </section>
      <button class="continue" data-primary onClick={() => go(`/okuma/study/all/${book}`)}>
        <span class="c-l"><span class="c-k">Cards</span><span class="c-t">{due ? `Review ${due} due + new` : 'Study new cards'}</span></span>
        <span class="c-go"><Icon name="chevron" size={22} /></span>
      </button>
      <form class="ok-search" role="search" onSubmit={(e) => { e.preventDefault(); if (qq) openSearch(); }}>
        <Icon name="search" size={16} />
        <input type="search" aria-label="Search cards and topics" placeholder="Search cards and topics" value={q} onInput={(e) => setQ(e.currentTarget.value)} />
        {qq.length > 1 && <button type="submit" class="btn sm">{`${hits} cards`}</button>}
      </form>
      {HUB.map(([g, items]) => (
        <section class="ok-group">
          <h2 class="ok-gh">{g}</h2>
          <div class="ok-actions">
            {items.map(([ic, t, d, to]) => (
              <button class="ok-act" onClick={() => go(to(book))}><span class="ok-ic"><Icon name={ic} size={18} /></span><b>{t}</b><span>{d}</span></button>
            ))}
          </div>
        </section>
      ))}
      {last && <p class="small muted" style={{ margin: '0 4px 14px' }}>{`Last test: ${last.right}/${last.n}`}</p>}

      <h2 class="ok-gh">Topics</h2>
      <BookChips book={book} setBook={setBook} />
      <div class="agenda">
        {TOPICS.map(([k]) => topicOf(k)).map(([k, title, ic, desc]) => {
          const st = topicStats(s, k, book);
          if (!st.total || (topicHits && !topicHits.includes(k))) return null;
          const pct = Math.round((st.learned / st.total) * 100);
          return (
            <button class="ag-row ok-topic" onClick={() => go(`/okuma/t/${k}`)}>
              <span class="ag-n ic" aria-hidden="true">{ic}</span>
              <span class="ag-t">{title}<small>{desc}</small>
                <span class="ok-bar"><i style={{ width: `${pct}%` }} /></span>
              </span>
              <span class="ag-m">{st.due ? <em class="due">{`${st.due} due`}</em> : `${st.learned}/${st.total}`}</span>
              <Icon name="chevron" size={18} />
            </button>
          );
        })}
        {topicHits && !topicHits.length && <p class="small muted">No topic title matches; the card search above looks inside every card.</p>}
      </div>
      <p class="small muted" style={{ margin: '4px 4px 0' }}>Cards are short Turkish summaries of your books with chapter references. Read the book for the full explanation.</p>
    </div>
  );
}

// ------------------------------------------------------------------ topic
function TopicPage({ topic }) {
  const s = useStore();
  const [book, setBook] = useBook();
  const [k, title, ic, desc] = topicOf(topic);
  const st = topicStats(s, topic, book);
  const nq = QUIZ.filter((q) => q.topic === topic && (book === 'all' || q.book === book)).length;
  const ns = SCEN.filter((q) => q.topic === topic && (book === 'all' || q.book === book)).length;
  const books = [...new Set(filterCards(topic).map((c) => c.book))];
  return (
    <div class="screen">
      <Header back kicker="Reading people" title={title} />
      <p class="today-task">{desc}</p>
      <div class="mini-stats" style={{ gridTemplateColumns: 'repeat(3,1fr)' }}>
        <div class="ms"><b>{st.total}</b><span>cards</span></div>
        <div class="ms"><b>{st.learned}</b><span>learned</span></div>
        <div class="ms"><b>{st.due}</b><span>due</span></div>
      </div>
      {books.length > 1 && <BookChips book={book} setBook={setBook} />}
      <button class="continue" data-primary onClick={() => go(`/okuma/study/${topic}/${book}`)}>
        <span class="c-l"><span class="c-k">Cards</span><span class="c-t">{st.due ? `Review ${st.due} + new` : st.seen < st.total ? 'Study new cards' : 'Review all again'}</span></span>
        <span class="c-go"><Icon name="chevron" size={22} /></span>
      </button>
      <div class="agenda">
        <button class="ag-row" disabled={!nq} onClick={() => go(`/okuma/test/${topic}/${book}`)}>
          <span class="ag-n ic">✓</span><span class="ag-t">Test<small>{nq} questions from the books</small></span><Icon name="chevron" size={18} />
        </button>
        <button class="ag-row" disabled={!ns} onClick={() => go(`/okuma/case/${topic}/${book}`)}>
          <span class="ag-n ic">?</span><span class="ag-t">Scenarios<small>{ns} situations to read</small></span><Icon name="chevron" size={18} />
        </button>
        <button class="ag-row" onClick={() => go(`/okuma/explain/${topic}/${book}`)}>
          <span class="ag-n ic">✎</span><span class="ag-t">Explain it<small>Open answers scored with a 4-point rubric</small></span><Icon name="chevron" size={18} />
        </button>
        <button class="ag-row" onClick={() => go(`/okuma/browse/${topic}`)}>
          <span class="ag-n ic">≡</span><span class="ag-t">All cards<small>Browse and search</small></span><Icon name="chevron" size={18} />
        </button>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ study
function CardFace({ c, flipped, onFlip }) {
  return (
    <button class={`fcard ${flipped ? 'flipped' : ''}`} onClick={onFlip} aria-label="Flip card">
      <div class="fc-meta"><span>{topicOf(c.topic)[1]}</span><span>{BOOKS[c.book] ? BOOKS[c.book].short : c.book}</span></div>
      <h3 class="fc-title">{c.title}</h3>
      <p class="fc-front">{c.front}</p>
      {flipped ? (
        <div class="fc-back">
          <p>{c.back}</p>
          {c.context && <p class="fc-ctx">{c.context}</p>}
          <p class="fc-src">{c.src}</p>
        </div>
      ) : <span class="fc-hint">Think of the answer, then tap to flip</span>}
    </button>
  );
}

function Study({ scope, book = 'all' }) {
  const s = useStore();
  const list = filterCards(scope, book);
  const [queue, setQueue] = useState(() => buildQueue(s, list, 12));
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [tally, setTally] = useState([0, 0, 0]);
  const c = queue[i];
  const act = (r) => {
    if (!c || !flipped) return;
    rate(c.id, r);
    buzz(r === 0 ? 45 : 10);
    const t = [...tally]; t[r]++; setTally(t);
    if (r === 0) setQueue([...queue, c]); // see it again this session
    setFlipped(false); setI(i + 1);
  };
  useEffect(() => {
    const k = (e) => {
      if (e.target.tagName === 'INPUT') return;
      if (e.key === ' ') { e.preventDefault(); e.stopPropagation(); setFlipped((f) => !f); }
      else if (['1', '2', '3'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); act(+e.key - 1); }
    };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  });
  const done = i >= queue.length;
  useEffect(() => { if (done && queue.length) { sfx('win'); } }, [done]);
  const title = scope === 'all' ? 'Cards' : topicOf(scope)[1];
  return (
    <div class="screen drill-screen">
      <Header back kicker={done ? 'Reading people' : `${Math.min(i + 1, queue.length)} / ${queue.length}`} title={title} />
      {!queue.length && <p class="empty">Nothing due here. Come back later or pick another topic.</p>}
      {queue.length > 0 && !done && (
        <>
          <div class="seg-rail" style={{ marginBottom: 14 }}>{queue.slice(0, 40).map((_, k) => <i class={k < i ? 'on' : ''} />)}</div>
          <CardFace c={c} flipped={flipped} onFlip={() => setFlipped(!flipped)} />
          {flipped && <CardMedia card={c} compact />}
          <div class="sticky-cta rate-row">
            {flipped ? (
              <>
                <button class="btn rate r0" onClick={() => act(0)}>Didn't know<kbd>1</kbd></button>
                <button class="btn rate r1" onClick={() => act(1)}>Hard<kbd>2</kbd></button>
                <button class="btn rate r2" onClick={() => act(2)}>Knew it<kbd>3</kbd></button>
              </>
            ) : <button class="btn primary block" data-primary onClick={() => setFlipped(true)}>Show answer<kbd>Space</kbd></button>}
          </div>
        </>
      )}
      {queue.length > 0 && done && (
        <div class="ok-done">
          <h2>Session done</h2>
          <p>{tally[2]} knew · {tally[1]} hard · {tally[0]} to repeat</p>
          <div class="btn-row">
            <button class="btn ghost" onClick={() => history.back()}>Back</button>
            <button class="btn primary" data-primary onClick={() => go(`/okuma/test/${scope}/${book}`)}>Take a test</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ quiz + scenarios
function Quiz({ scope, book = 'all', mode }) {
  const pool = (mode === 'case' ? SCEN : QUIZ).filter((q) => (scope === 'all' || q.topic === scope) && (book === 'all' || q.book === book));
  const title = mode === 'case' ? 'Scenarios' : 'Test';
  return (
    <div class="screen drill-screen">
      <Header back kicker={scope === 'all' ? 'All topics' : topicOf(scope)[1]} title={title} />
      <QuizRun items={pool} n={mode === 'case' ? 6 : 10} scope={scope} mode={mode} />
    </div>
  );
}

// ------------------------------------------------------------------ browse
function Browse({ topic }) {
  const s = useStore();
  const [q, setQ] = useState(() => { try { const v = sessionStorage.getItem(QK) || ''; sessionStorage.removeItem(QK); return v; } catch (e) { return ''; } });
  const [open, setOpen] = useState(null);
  const [book, setBook] = useState('all');
  const [status, setStatus] = useState('all');
  const [lim, setLim] = useState(60);
  const list = useMemo(() => filterCards(topic === 'all' ? 'all' : topic), [topic]);
  const qq = q.trim().toLocaleLowerCase('tr');
  const books = [...new Set(list.map((c) => c.book))];
  const stOf = (c) => { const r = srsOf(s, c.id); return isLearned(r) ? 'learned' : r ? 'seen' : 'new'; };
  const shown = list.filter((c) => (book === 'all' || c.book === book) && (status === 'all' || stOf(c) === status)
    && (!qq || (c.title + ' ' + c.front + ' ' + c.back + ' ' + (c.context || '')).toLocaleLowerCase('tr').includes(qq)));
  useEffect(() => setLim(60), [qq, book, status, topic]);
  return (
    <div class="screen">
      <Header back kicker={`${shown.length} cards`} title={topic === 'all' ? 'All cards' : topicOf(topic)[1]} />
      <div class="search-row ok-browse-tools">
        <input type="search" aria-label="Search cards" placeholder="Search cards…" value={q} onInput={(e) => setQ(e.currentTarget.value)} />
        {books.length > 1 && <select aria-label="Book" value={book} onChange={(e) => setBook(e.currentTarget.value)}><option value="all">All books</option>{books.map((k) => <option value={k}>{BOOKS[k] ? BOOKS[k].short : k}</option>)}</select>}
        <select aria-label="Status" value={status} onChange={(e) => setStatus(e.currentTarget.value)}><option value="all">Any status</option><option value="new">New</option><option value="seen">Studying</option><option value="learned">Learned</option></select>
      </div>
      <p class="small muted ok-legend"><span class="ok-dot" /><span>new</span><span class="ok-dot s" /><span>studying</span><span class="ok-dot l" /><span>learned</span></p>
      {!shown.length && <div class="sg-state"><Icon name="search" size={18} /><b>No cards match</b><p>Try fewer words or another filter.</p></div>}
      <div class="agenda">
        {shown.slice(0, lim).map((c) => {
          const r = srsOf(s, c.id);
          return (
            <div class={`ok-item ${open === c.id ? 'open' : ''}`}>
              <button class="ag-row" aria-expanded={open === c.id} onClick={() => setOpen(open === c.id ? null : c.id)}>
                <span class={`ok-dot ${isLearned(r) ? 'l' : r ? 's' : ''}`} aria-hidden="true" />
                <span class="ag-t">{c.title}<small>{c.front}</small></span>
                <span class="ag-m">{BOOKS[c.book] ? BOOKS[c.book].short : ''}</span>
              </button>
              {open === c.id && (
                <div class="ok-item-body">
                  <p>{c.back}</p>
                  {c.context && <p class="fc-ctx">{c.context}</p>}
                  <p class="fc-src">{c.src}</p>
                  <CardMedia card={c} compact />
                </div>
              )}
            </div>
          );
        })}
      </div>
      {shown.length > lim && <button class="btn ghost block" style={{ marginTop: 10 }} onClick={() => setLim(lim + 120)}>{`Show more (${shown.length - lim} left)`}</button>}
    </div>
  );
}
