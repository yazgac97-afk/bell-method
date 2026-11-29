import { useState } from 'preact/hooks';
import { useStore, update, uid, setCore, workDate, addDays, fmtDate } from '../store.js';
import { Card, Header, Icon, ProbSlider, toast } from '../components/ui.jsx';

export function PredRow({ p }) {
  const set = (o) =>
    update((st) => {
      const x = st.predictions.find((q) => q.id === p.id);
      x.outcome = x.outcome === o ? null : o;
    });
  const score = p.outcome == null ? null : (p.p / 100 - p.outcome) ** 2;
  return (
    <div class="pred">
      <div class="pred-top">
        <span class="pred-t">{p.text}</span>
        <b class="pct">{p.p}%</b>
      </div>
      <div class="pred-bot">
        <span class="muted small">
          by {fmtDate(p.resolveBy)}
          {score != null ? ` · score ${score.toFixed(2)}` : ''}
        </span>
        <div class="resolve">
          <button class={`seg ${p.outcome === 1 ? 'yes' : ''}`} onClick={() => set(1)}>
            Happened
          </button>
          <button class={`seg ${p.outcome === 0 ? 'no' : ''}`} onClick={() => set(0)}>
            Didn't
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Predict({ week, n }) {
  const s = useStore();
  const date = workDate(s, week, n);
  const todays = s.predictions.filter((p) => p.week === week && p.day === n);
  const [text, setText] = useState('');
  const [p, setP] = useState(70);
  const [by, setBy] = useState(addDays(date, 3));

  const add = () => {
    if (!text.trim()) return toast('Write the prediction first');
    update((st) => {
      st.predictions.push({ id: uid(), made: date, week, day: n, text: text.trim(), p, resolveBy: by, outcome: null });
    });
    const c = todays.length + 1;
    if (c >= 3) setCore(week, n, 'predict', true);
    toast(c >= 3 ? 'Three predictions — done for today' : `${c}/3 predictions`);
    setText('');
    setP(70);
  };

  return (
    <div class="screen">
      <Header back kicker={`Week ${week} · Day ${n} · 3 predictions · 5 min`} title="Predictions" />
      <Card>
        <label class="lbl">Prediction about a person in your week</label>
        <textarea rows="2" value={text} placeholder="e.g. Counterparty replies by Tuesday" onInput={(e) => setText(e.currentTarget.value)} />
        <label class="lbl">How likely?</label>
        <ProbSlider value={p} onChange={setP} />
        <label class="lbl">Resolves by</label>
        <input type="date" value={by} min={date} max={addDays(date, 7)} onInput={(e) => setBy(e.currentTarget.value)} />
        <button data-primary class="btn primary block" onClick={add}>
          <Icon name="plus" size={16} /> Add prediction ({todays.length}/3)
        </button>
      </Card>
      {todays.length > 0 && (
        <>
          <div class="sec-h">
            <span class="kicker">Made today</span>
          </div>
          <Card>
            {todays.map((x) => (
              <PredRow p={x} />
            ))}
          </Card>
        </>
      )}
    </div>
  );
}
