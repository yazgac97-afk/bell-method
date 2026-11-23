// Universal multiple-choice runner: every book test, chapter test and review session uses it.
// Options are re-ordered per attempt (no answer-position bias), wrong answers are classified,
// logged and scheduled for review, and the reveal shows layered explanations with video.
import { useEffect, useMemo, useState } from 'preact/hooks';
import { buzz } from '../components/ui.jsx';
import { sfx, confetti } from '../components/fx.js';
import { saveTest, shuffle } from '../okuma.js';
import { fromBook, orderFor, classify, record, ERR, LEVELS } from './engine.js';
import Reveal from './Reveal.jsx';

export default function QuizRun({ items, n = 10, scope = 'all', mode = 'quiz', onExit, title, keepOrder = false }) {
  const [seed, setSeed] = useState(0);
  const [pool, setPool] = useState(items);
  const [lvl, setLvl] = useState(0); // 0 = every level
  const counts = useMemo(() => { const c = {}; items.forEach((q) => { const d = fromBook(q).difficulty; c[d] = (c[d] || 0) + 1; }); return c; }, [items]);
  const list = useMemo(() => {
    const src = lvl ? pool.filter((q) => fromBook(q).difficulty === lvl) : pool;
    return (keepOrder ? src : shuffle(src)).slice(0, n).map(fromBook);
  }, [seed, lvl]);
  const [i, setI] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [pick, setPick] = useState(null);
  const [cat, setCat] = useState(null);
  const [res, setRes] = useState([]); // {id, ok, cat}
  const sq = list[i];
  const done = i >= list.length;
  const order = sq ? orderFor(sq.id, sq.options.length, attempt) : [];
  const choose = (k) => {
    if (pick != null || !sq) return;
    const ok = sq.options[k].ok;
    const c = ok ? null : classify(sq, k);
    setPick(k); setCat(c);
    buzz(ok ? 10 : 40); sfx(ok ? 'win' : 'tap');
    record(sq, { pick: k, ok, cat: c, attempt });
    if (!attempt) setRes((r) => [...r, { id: sq.id, ok, cat: c, q: sq }]);
  };
  const next = () => {
    if (i + 1 >= list.length) {
      const all = [...res];
      const right = all.filter((x) => x.ok).length;
      saveTest(scope, mode, right, list.length, all.filter((x) => !x.ok).map((x) => x.id));
      if (right === list.length && list.length >= 5) { sfx('fanfare'); confetti(); }
    }
    setPick(null); setCat(null); setAttempt(0); setI(i + 1);
  };
  const retry = () => { setPick(null); setCat(null); setAttempt(attempt + 1); };
  useEffect(() => {
    const k = (e) => {
      const tg = e.target.tagName;
      if (tg === 'INPUT' || tg === 'TEXTAREA' || done || !sq) return;
      if (/^[1-9]$/.test(e.key) && pick == null) { const o = order[+e.key - 1]; if (o != null) { e.preventDefault(); e.stopPropagation(); choose(o); } }
      else if (e.key === 'Enter' && pick != null) { e.preventDefault(); e.stopPropagation(); next(); }
    };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  });
  const levelPick = (
    <div class="qr-lvls" role="group" aria-label="Difficulty level">
      <button class={'chip' + (lvl === 0 ? ' on' : '')} aria-pressed={lvl === 0} onClick={() => { setLvl(0); setPool(items); setRes([]); setI(0); setSeed(seed + 1); }}>All levels</button>
      {LEVELS.map((L) => (
        <button class={'chip' + (lvl === L.n ? ' on' : '')} aria-pressed={lvl === L.n} title={L.d} disabled={!counts[L.n]}
          onClick={() => { setLvl(L.n); setPool(items); setRes([]); setI(0); setPick(null); setAttempt(0); setSeed(seed + 1); }}>
          <span class="num">{L.n}</span> {L.l}
        </button>
      ))}
    </div>
  );
  if (!list.length) return <div class="qr">{levelPick}<p class="empty">No questions at this level here yet.</p>{onExit && <button class="btn ghost" onClick={onExit}>Back</button>}</div>;
  if (done) {
    const right = res.filter((x) => x.ok).length;
    const cats = {};
    res.filter((x) => !x.ok).forEach((x) => { const k = x.cat || 'recall'; cats[k] = (cats[k] || 0) + 1; });
    const wrongItems = pool.filter((q) => res.some((x) => !x.ok && x.id === q.id));
    return (
      <div class="qr qr-done">
        <div class="qr-score"><b class="num">{right} / {list.length}</b><span>{right === list.length ? 'Perfect run.' : `${list.length - right} to review.`}</span></div>
        {Object.keys(cats).length > 0 && (
          <div class="qr-cats">
            <h4>Where the mistakes came from</h4>
            {Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([k, v]) => <div class="qr-cat"><b>{ERR[k] ? ERR[k].l : k}</b><span class="num">{v}</span><small>{ERR[k] ? ERR[k].fix : ''}</small></div>)}
            <p class="small muted">Wrong answers are scheduled for review (1, 3, 7, 16, 35 days).</p>
          </div>
        )}
        <div class="btn-row">
          {onExit && <button class="btn ghost" onClick={onExit}>Back</button>}
          {wrongItems.length > 0 ? <button class="btn primary" data-primary onClick={() => { setPool(wrongItems); setRes([]); setI(0); setSeed(seed + 1); }}>Retry the mistakes</button>
            : <button class="btn primary" data-primary onClick={() => { setPool(items); setRes([]); setI(0); setSeed(seed + 1); }}>New set</button>}
        </div>
      </div>
    );
  }
  return (
    <div class="qr">
      <div class="qr-top">
        {onExit && <button class="btn sm ghost" onClick={onExit}>Back</button>}
        <span class="muted">{title ? title + ' · ' : ''}{i + 1} / {list.length} · {res.filter((x) => x.ok).length} right</span>
        {sq.origin === 'ai' && <span class="qr-ai" title="Written by the AI from the source cards and checked before saving">AI</span>}
        <span class="qr-diff" title={LEVELS[sq.difficulty - 1].l} aria-label={LEVELS[sq.difficulty - 1].l}>{'●'.repeat(sq.difficulty)}{'○'.repeat(5 - sq.difficulty)}</span>
      </div>
      {i === 0 && pick == null && !res.length && levelPick}
      <div class="seg-rail" style={{ margin: '0 0 14px' }}>{list.map((_, k) => <i class={k < i ? 'on' : ''} />)}</div>
      {sq.context && <div class="qr-ctx"><small>Situation</small><p>{sq.context}</p></div>}
      {sq.source && sq.source.ref && <p class="qr-src"><span>{LEVELS[sq.difficulty - 1].l}</span> · {sq.source.ref}</p>}
      <p class="qr-q">{sq.question}</p>
      <div class="qr-opts" role="radiogroup" aria-label="Options">
        {order.map((k, idx) => {
          const o = sq.options[k];
          const st = pick == null ? '' : o.ok ? 'is-right' : k === pick ? 'is-wrong' : 'is-dim';
          return (
            <button role="radio" aria-checked={pick === k} class={`qr-opt ${st}`} disabled={pick != null} onClick={() => choose(k)}>
              <kbd>{idx + 1}</kbd><span>{o.t}</span>
            </button>
          );
        })}
      </div>
      {pick != null && <Reveal key={sq.id + ':' + attempt} sq={sq} pick={pick} cat={cat} order={order} last={i + 1 >= list.length} onNext={next} onRetry={retry} />}
    </div>
  );
}
