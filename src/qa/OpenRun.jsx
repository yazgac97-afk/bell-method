// Open-ended practice: explain a card in your own words, then score it against a 4-point rubric.
// The rubric is checked transparently from your text (you can override every tick), and the
// book's answer, its video or animated explainer, and your scores are shown side by side.
import { useMemo, useState } from 'preact/hooks';
import { update } from '../store.js';
import { shuffle } from '../okuma.js';
import { CardMedia } from '../screens/BookCourse.jsx';
import { RUBRIC, autoScore } from './rubric.js';

export default function OpenRun({ cards, n = 5, onExit, title }) {
  const list = useMemo(() => shuffle(cards.filter((c) => (c.back || '').length > 60)).slice(0, n), [cards]);
  const [i, setI] = useState(0);
  const [text, setText] = useState('');
  const [checked, setChecked] = useState(null); // {auto, marks}
  const [res, setRes] = useState([]);
  const c = list[i];
  if (!list.length) return <div class="qr"><p class="empty">No cards to explain here yet.</p>{onExit && <button class="btn ghost" onClick={onExit}>Back</button>}</div>;
  if (i >= list.length) {
    const tot = res.reduce((a, r) => a + r.score, 0);
    return (
      <div class="qr qr-done">
        <div class="qr-score"><b class="num">{tot} / {list.length * 4}</b><span>{`Rubric points across ${list.length} explanations.`}</span></div>
        <div class="op-sum">{RUBRIC.map((r) => <div class="qr-cat"><b>{r.l}</b><span class="num">{res.filter((x) => x.marks[r.k]).length} / {res.length}</span><small>{r.d}</small></div>)}</div>
        <div class="btn-row">{onExit && <button class="btn ghost" onClick={onExit}>Back</button>}<button class="btn primary" data-primary onClick={() => { setI(0); setRes([]); setText(''); setChecked(null); }}>Again</button></div>
      </div>
    );
  }
  const check = () => { const a = autoScore(text, c); setChecked({ auto: a, marks: { point: a.point, context: a.context, calibrated: a.calibrated, alternative: a.alternative } }); };
  const next = () => {
    const score = RUBRIC.filter((r) => checked.marks[r.k]).length;
    const row = { id: c.id, score, marks: checked.marks, t: new Date().toISOString() };
    setRes((x) => [...x, row]);
    update((st) => { st.qa = st.qa || { log: [], rev: {}, ai: {}, gen: [] }; st.qa.open = [...(st.qa.open || []), row].slice(-300); });
    setText(''); setChecked(null); setI(i + 1);
  };
  return (
    <div class="qr op">
      <div class="qr-top">
        {onExit && <button class="btn sm ghost" onClick={onExit}>Back</button>}
        <span class="muted">{title ? title + ' · ' : ''}{i + 1} / {list.length}</span>
      </div>
      <p class="small muted">{c.title}</p>
      <p class="qr-q">{c.front}</p>
      <label class="small" for="op-text">Explain it in your own words</label>
      <textarea id="op-text" rows={5} value={text} disabled={!!checked} onInput={(e) => setText(e.currentTarget.value)}
        placeholder="What does the book say, when does it hold, and how would you check it?" />
      {!checked && <button class="btn primary block" data-primary disabled={text.trim().length < 15} onClick={check}>Check against the rubric</button>}
      {checked && (
        <div class="op-res">
          <h4>Rubric</h4>
          <ul class="op-rub">
            {RUBRIC.map((r) => (
              <li><label><input type="checkbox" checked={checked.marks[r.k]} onChange={(e) => setChecked({ ...checked, marks: { ...checked.marks, [r.k]: e.currentTarget.checked } })} />
                <span><b>{r.l}</b><small>{r.d}</small></span></label></li>
            ))}
          </ul>
          <p class="small muted"><span>Ticks are suggested from your text; change any you disagree with.</span> {checked.auto.kw.length > 0 && <span>{`Key ideas you used: ${checked.auto.hit.length} / ${checked.auto.kw.length}`}</span>}</p>
          <h4>The book’s answer</h4>
          <p class="hx-a">{c.back}</p>
          {c.context && <p class="small muted">{c.context}</p>}
          <p class="fc-src">{c.src}</p>
          <CardMedia card={c} compact />
          <button class="btn primary block" data-primary onClick={next}>{i + 1 >= list.length ? 'Finish' : 'Next'}</button>
        </div>
      )}
    </div>
  );
}
