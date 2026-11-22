import { useState } from 'preact/hooks';
import { useStore, update, setCore, dateForDay } from '../store.js';
import { Card, Header, Icon, toast } from '../components/ui.jsx';
import { PredRow } from './Predict.jsx';
import { HypRow } from './Logs.jsx';

export default function Review({ week, n }) {
  const s = useStore();
  const date = dateForDay(s.settings.startDate, week, n);
  const [txt, setTxt] = useState(s.reviews[date] || '');
  const duePreds = s.predictions.filter((p) => p.outcome == null && p.resolveBy <= date);
  const openHyps = [];
  s.people.forEach((pe) =>
    pe.hypotheses.forEach((h, i) => h.result == null && openHyps.push({ owner: pe, i, h, coll: 'people' }))
  );

  return (
    <div class="screen">
      <Header back kicker={`Day ${n} · 10 min`} title="Evening review" />
      <div class="sec-h">
        <span class="kicker">Resolve what you can</span>
      </div>
      {duePreds.length + openHyps.length === 0 ? (
        <Card class="empty small">Nothing waiting to resolve.</Card>
      ) : (
        <Card>
          {duePreds.map((p) => (
            <PredRow p={p} />
          ))}
          {openHyps.map((x) => (
            <HypRow {...x} />
          ))}
        </Card>
      )}
      <div class="sec-h">
        <span class="kicker">One line</span>
        <h2>What did I miss today?</h2>
      </div>
      <Card>
        <textarea rows="4" value={txt} placeholder="The detail I walked past…" onInput={(e) => setTxt(e.currentTarget.value)} />
        <button
          class="btn primary block"
          onClick={() => {
            update((st) => {
              st.reviews[date] = txt;
            });
            setCore(week, n, 'review', true);
            toast('Review saved');
            history.back();
          }}
        >
          <Icon name="check" size={16} /> Close the day
        </button>
      </Card>
    </div>
  );
}
