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
  return <Hub />;
}

function Hub() {
  const s = useStore();
  const [book, setBook] = useBook();
  const list = filterCards('all', book);
  const due = dueCards(s, list).length;
  const fresh = newCards(s, list).length;
  const learned = list.filter((c) => isLearned(srsOf(s, c.id))).length;
  const tests = (ok(s).tests || []);
  const last = tests[tests.length - 1];
  return (
    <div class="screen">
      <Header kicker={`${CARDS.length} cards · ${QUIZ.length + SCEN.length} questions`} title="Reading people"
        actions={<button class="icon-btn" title="Sahne" aria-label="Sahne" onClick={() => go('/scene')}>▶</button>} />

      <section class="ok-hero">
        <div class="ok-hero-n"><b>{due}</b><span>cards due</span></div>
        <div class="ok-hero-n"><b>{learned}</b><span>learned</span></div>
        <div class="ok-hero-n"><b>{fresh}</b><span>new</span></div>
      </section>
      <button class="continue" data-primary onClick={() => go(`/okuma/study/all/${book}`)}>
        <span class="c-l"><span class="c-k">Cards</span><span class="c-t">{due ? `Review ${due} due + new` : 'Study new cards'}</span></span>
        <span class="c-go"><Icon name="chevron" size={22} /></span>
      </button>
      <div class="ok-actions">
        <button class="ok-act" onClick={() => go(`/okuma/test/all/${book}`)}><b>Mixed test</b><span>10 questions</span></button>
        <button class="ok-act" onClick={() => go(`/okuma/case/all/${book}`)}><b>Scenarios</b><span>What is this person showing?</span></button>
        <button class="ok-act" onClick={() => go('/videos')}><b>Video testi</b><span>Gerçek insanlarla her hareket</span></button>
        <button class="ok-act" onClick={() => go('/scene')}><b>Sahne</b><span>Gerçek insanlarla hareketi tahmin et</span></button>
        <button class="ok-act" onClick={() => go('/sor')}><b>AI’ye sor</b><span>Tüm kitaplar hakkında her şeyi sor</span></button>
        <button class="ok-act" onClick={() => go('/pease')}><b>Pease · Beden Dili</b><span>Kitabın tamamı bölüm bölüm, test ve AI</span></button>
        <button class="ok-act" onClick={() => go('/etkili')}><b>Etkili Beden Dili</b><span>Konu konu, test ve AI</span></button>
        <button class="ok-act" onClick={() => go('/6mx')}><b>Chase Hughes · 6MX</b><span>Kitabın tamamı bölüm bölüm, videolarla</span></button>
        <button class="ok-act" onClick={() => go('/ekman')}><b>Paul Ekman</b><span>Yüz, duygu ve yalan: 3 kitap tek modülde</span></button>
        <button class="ok-act" onClick={() => go('/pandora')}><b>Pandora's Box</b><span>DiCarlo, figüran sahneleriyle</span></button>
        <button class="ok-act" onClick={() => go('/nlp')}><b>NLP göz hareketleri</b><span>İddia ve bilimsel test</span></button>
        <button class="ok-act" onClick={() => go('/ai')}><b>AI okuma</b><span>Claude videoyu okur, seni değerlendirir</span></button>
        <button class="ok-act" onClick={() => go('/photos')}><b>Fotoğraf testi</b><span>Gerçek insan fotoğrafları</span></button>
        <button class="ok-act" onClick={() => go('/board')}><b>Photo board</b><span>Mark up your own photos</span></button>
      </div>
      {last && <p class="small muted" style={{ margin: '0 4px 14px' }}>Last test: {last.right}/{last.n}</p>}

      <BookChips book={book} setBook={setBook} />
      <div class="agenda">
        {TOPICS.map(([k, title, ic, desc]) => {
          const st = topicStats(s, k, book);
          if (!st.total) return null;
          const pct = Math.round((st.learned / st.total) * 100);
          return (
            <button class="ag-row ok-topic" onClick={() => go(`/okuma/t/${k}`)}>
              <span class="ag-n ic">{ic}</span>
              <span class="ag-t">{title}<small>{desc}</small>
                <span class="ok-bar"><i style={{ width: `${pct}%` }} /></span>
              </span>
              <span class="ag-m">{st.due ? <em class="due">{st.due} due</em> : `${st.learned}/${st.total}`}</span>
              <Icon name="chevron" size={18} />
            </button>
          );
        })}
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
  const n = mode === 'case' ? Math.min(6, pool.length) : Math.min(10, pool.length);
  const [qs] = useState(() => shuffle(pool).slice(0, n).map((q) => ({ ...q, order: shuffle(q.opts.map((_, i) => i)) })));
  const [i, setI] = useState(0);
  const [pick, setPick] = useState(null);
  const [right, setRight] = useState(0);
  const [wrong, setWrong] = useState([]);
  const q = qs[i];
  const done = i >= qs.length;
  const choose = (k) => {
    if (pick != null || !q) return;
    setPick(k);
    const good = k === q.a;
    buzz(good ? 10 : 45);
    if (good) setRight(right + 1); else setWrong([...wrong, q]);
  };
  const next = () => {
    if (i + 1 >= qs.length) {
      saveTest(scope, mode, right, qs.length, wrong.map((w) => w.id));
      if (right === qs.length && qs.length >= 5) { sfx('fanfare'); confetti(); } else sfx('win');
    }
    setPick(null); setI(i + 1);
  };
  useEffect(() => {
    const k = (e) => {
      if (e.target.tagName === 'INPUT' || done) return;
      if (['1', '2', '3', '4'].includes(e.key) && pick == null) { e.preventDefault(); e.stopPropagation(); const o = q.order[+e.key - 1]; if (o != null) choose(o); }
      else if ((e.key === 'Enter' || e.key === ' ') && pick != null) { e.preventDefault(); e.stopPropagation(); next(); }
    };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  });
  const title = mode === 'case' ? 'Scenarios' : 'Test';
  if (!qs.length) return (<div class="screen"><Header back title={title} /><p class="empty">No questions here yet.</p></div>);
  return (
    <div class="screen drill-screen">
      <Header back kicker={done ? (scope === 'all' ? 'All topics' : topicOf(scope)[1]) : `${i + 1} / ${qs.length} · ${right} right`} title={title} />
      {!done && (
        <div class="ok-q">
          <div class="seg-rail" style={{ marginBottom: 14 }}>{qs.map((_, k) => <i class={k < i ? 'on' : ''} />)}</div>
          {q.scene && <div class="case-file"><p class="case-scene">{q.scene}</p></div>}
          <p class="ok-qt">{q.q}</p>
          <div class="case-opts">
            {q.order.map((k, idx) => (
              <button class={`btn ghost case-opt ${pick != null ? (k === q.a ? 'right' : k === pick ? 'wrong' : 'dim') : ''}`} onClick={() => choose(k)}>
                <kbd>{idx + 1}</kbd>{q.opts[k]}
              </button>
            ))}
          </div>
          {pick != null && (
            <div class="case-why">
              <b>{pick === q.a ? 'Correct.' : 'Not quite.'}</b> {q.why}
              <span class="fc-src">{q.src}</span>
              <div class="sticky-cta"><button class="btn primary block" data-primary onClick={next}>{i + 1 >= qs.length ? 'See results' : 'Next'}</button></div>
            </div>
          )}
        </div>
      )}
      {done && (
        <div class="ok-done">
          <h2>{right} / {qs.length}</h2>
          <p>{right === qs.length ? 'Perfect run.' : `${qs.length - right} to review below.`}</p>
          {wrong.map((w) => (
            <div class="ok-review">
              <b>{w.q}</b>
              <span>Answer: {w.opts[w.a]}</span>
              <small>{w.why}</small>
              <small class="fc-src">{w.src}</small>
            </div>
          ))}
          <div class="btn-row">
            <button class="btn ghost" onClick={() => history.back()}>Back</button>
            <button class="btn primary" data-primary onClick={() => location.reload()}>New set</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ browse
function Browse({ topic }) {
  const s = useStore();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(null);
  const list = useMemo(() => filterCards(topic === 'all' ? 'all' : topic), [topic]);
  const qq = q.trim().toLocaleLowerCase('tr');
  const shown = qq ? list.filter((c) => (c.title + ' ' + c.front + ' ' + c.back + ' ' + (c.context || '')).toLocaleLowerCase('tr').includes(qq)) : list;
  return (
    <div class="screen">
      <Header back kicker={`${shown.length} cards`} title={topic === 'all' ? 'All cards' : topicOf(topic)[1]} />
      <div class="search-row"><input type="search" placeholder="Search cards…" value={q} onInput={(e) => setQ(e.currentTarget.value)} /></div>
      <div class="agenda">
        {shown.map((c) => {
          const r = srsOf(s, c.id);
          return (
            <div class={`ok-item ${open === c.id ? 'open' : ''}`}>
              <button class="ag-row" onClick={() => setOpen(open === c.id ? null : c.id)}>
                <span class={`ok-dot ${isLearned(r) ? 'l' : r ? 's' : ''}`} />
                <span class="ag-t">{c.title}<small>{c.front}</small></span>
                <span class="ag-m">{BOOKS[c.book] ? BOOKS[c.book].short : ''}</span>
              </button>
              {open === c.id && (
                <div class="ok-item-body">
                  <p>{c.back}</p>
                  {c.context && <p class="fc-ctx">{c.context}</p>}
                  <p class="fc-src">{c.src}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
