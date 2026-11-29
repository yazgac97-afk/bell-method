import { useState } from 'preact/hooks';
import { useStore, update, uid, setCore, workDate } from '../store.js';
import { getModule, TAGS } from '../modules/index.js';
import { Card, Header, Icon, FactList, Hypotheses, toast } from '../components/ui.jsx';

const blank = () => ({ descriptor: '', facts: [], hypotheses: [] });

export default function People({ week, n }) {
  const s = useStore();
  const day = getModule(week).days[n - 1];
  const date = workDate(s, week, n);
  const todays = s.people.filter((p) => p.week === week && p.day === n);
  const [draft, setDraft] = useState(null);

  const save = () => {
    if (!draft.descriptor.trim()) return toast('Add a short descriptor first');
    update((st) => {
      st.people = st.people.filter((p) => p.id !== draft.id);
      st.people.push({ ...draft, id: draft.id || uid(), date, week, day: n });
    });
    const count = todays.filter((p) => p.id !== draft.id).length + 1;
    if (count >= 2) setCore(week, n, 'people', true);
    toast(count >= 2 ? 'People log complete for today' : 'Saved — one more person today');
    setDraft(null);
  };

  if (draft)
    return (
      <div class="screen">
        <Header back kicker={`Week ${week} · Day ${n} · person ${todays.length + (draft.id ? 0 : 1)}`} title="People log" />
        <Card>
          <label class="lbl">Descriptor</label>
          <input
            value={draft.descriptor}
            placeholder="e.g. taxi driver, ~50"
            onInput={(e) => setDraft({ ...draft, descriptor: e.currentTarget.value })}
          />
          <label class="lbl">10 plain facts</label>
          <FactList
            items={draft.facts}
            onChange={(facts) => setDraft({ ...draft, facts })}
            tags={TAGS}
            defaultTag={day.focus}
            min={10}
          />
          <label class="lbl">3 hypotheses with probabilities</label>
          <Hypotheses
            items={draft.hypotheses}
            onChange={(hypotheses) => setDraft({ ...draft, hypotheses })}
            locked={draft.facts.length < 10}
            lockedMsg={`Facts before stories: ${10 - draft.facts.length} more fact${10 - draft.facts.length === 1 ? '' : 's'} to unlock hypotheses.`}
          />
          <div class="btn-row">
            <button class="btn ghost" onClick={() => setDraft(null)}>
              Cancel
            </button>
            <button data-primary class="btn primary" onClick={save}>
              <Icon name="check" size={16} /> Save person
            </button>
          </div>
        </Card>
      </div>
    );

  return (
    <div class="screen">
      <Header back kicker={`Week ${week} · Day ${n} · 2 people · 10 min`} title="People log" />
      <Card class="note small">
        Choose people whose answers can come up in normal conversation: a taxi driver, a waiter, a new contact at a meeting.
      </Card>
      {todays.map((p) => (
        <Card class="row-card" onClick={() => setDraft(JSON.parse(JSON.stringify(p)))}>
          <div>
            <b>{p.descriptor}</b>
            <div class="muted small">
              {p.facts.length} facts · {p.hypotheses.length} hypotheses
            </div>
          </div>
          <Icon name="chevron" />
        </Card>
      ))}
      <button data-primary class="btn primary block" onClick={() => setDraft(blank())}>
        <Icon name="plus" size={16} /> Log a person
      </button>
    </div>
  );
}
