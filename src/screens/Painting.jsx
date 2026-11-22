import { useState } from 'preact/hooks';
import { useStore, update, uid, setCore, dateForDay } from '../store.js';
import { getModule } from '../modules/index.js';
import { Card, Header, Icon, Timer, FactList, toast } from '../components/ui.jsx';
import PaintingView from '../components/PaintingView.jsx';
import { AnnotateButton } from '../components/Annotator.jsx';

const YCBA = 'https://britishart.yale.edu/collections/search';
const GAC = 'https://artsandculture.google.com/';

export default function Painting({ week, n }) {
  const s = useStore();
  const day = getModule(week).days[n - 1];
  const date = dateForDay(s.settings.startDate, week, n);
  const ex = s.paintings.find((p) => p.week === week && p.day === n);
  const [title, setTitle] = useState(ex ? ex.title : day.painting ? `${day.painting.artist} — ${day.painting.title}` : '');
  const [facts, setFacts] = useState(ex ? ex.facts : []);
  const [story, setStory] = useState(ex ? ex.story : '');
  const [missed, setMissed] = useState(ex ? ex.missed : '');
  const [phase, setPhase] = useState(ex ? 3 : 1);
  const [caught, setCaught] = useState(ex && ex.caught ? ex.caught : []);

  const save = () => {
    update((st) => {
      st.paintings = st.paintings.filter((p) => !(p.week === week && p.day === n));
      st.paintings.push({ id: ex ? ex.id : uid(), week, day: n, date, title, facts, story, missed, caught, notesTotal: day.notes ? day.notes.points.length : 0 });
    });
    setCore(week, n, 'painting', true);
    toast('Painting drill saved');
    history.back();
  };

  return (
    <div class="screen">
      <Header back kicker={`Day ${n} · 15 min`} title="Painting drill" />
      <div class="drill-cols"><div class="dc-a">
      <Card>
        {day.painting ? (
          <>
            <PaintingView p={day.painting} />
            <AnnotateButton p={day.painting} />
            {day.paintingQuestion && <p class="small brass-t">{day.paintingQuestion}</p>}
          </>
        ) : (
          <>
            <label class="lbl">Painting</label>
            <input value={title} placeholder="Artist — title" onInput={(e) => setTitle(e.currentTarget.value)} />
            <div class="link-row">
              <a class="btn ghost sm" href={YCBA} target="_blank" rel="noopener">
                <Icon name="link" size={14} /> Yale collection
              </a>
            </div>
          </>
        )}
      </Card>
      </div><div class="dc-b">
      <div class="phases">
        {['Facts', 'Story', 'Check'].map((l, i) => (
          <button class={`phase ${phase === i + 1 ? 'on' : ''} ${phase > i + 1 ? 'past' : ''}`} onClick={() => setPhase(i + 1)}>
            <span>{i + 1}</span>
            {l}
          </button>
        ))}
      </div>

      {phase === 1 && (
        <Card>
          <div class="kicker brass">Phase 1 · facts only · 10 min</div>
          <p class="small muted">One line each. “Left glove is off” is a fact; “she is nervous” is not.</p>
          <Timer seconds={600} label="Facts window" onDone={() => toast('Time — move to the story')} />
          <FactList items={facts} onChange={setFacts} />
          <div class="sticky-cta"><button data-primary class="btn primary block" onClick={() => setPhase(2)}>
            Next: the story
          </button></div>
        </Card>
      )}

      {phase === 2 && (
        <Card>
          <div class="kicker brass">Phase 2 · the story · 5 min</div>
          <p class="small muted">What is happening? Every claim must point to at least two facts by number, e.g. “She is leaving (3, 7).”</p>
          <Timer seconds={300} label="Story window" />
          <textarea rows="7" value={story} placeholder="Your reading of the scene…" onInput={(e) => setStory(e.currentTarget.value)} />
          <details class="ref">
            <summary>Your {facts.length} facts</summary>
            <ol>
              {facts.map((f) => (
                <li>{f.text}</li>
              ))}
            </ol>
          </details>
          <div class="sticky-cta"><button data-primary class="btn primary block" onClick={() => setPhase(3)}>
            Next: check
          </button></div>
        </Card>
      )}

      {phase === 3 && (
        <Card>
          <div class="kicker brass">Phase 3 · check</div>
          {day.notes ? (
            <>
              <p class="small muted">The museum notes. Tick every detail you had already caught in your facts or story.</p>
              <div class="notes">
                {day.notes.points.map((pt, i) => {
                  const on = caught.includes(i);
                  return (
                    <button class={`note-row ${on ? 'on' : ''}`} onClick={() => setCaught(on ? caught.filter((x) => x !== i) : [...caught, i])}>
                      <span class="cb">{on && <Icon name="check" size={14} />}</span>
                      <span>{pt}</span>
                    </button>
                  );
                })}
              </div>
              <div class="sum-row">
                <span class={`count ${caught.length >= day.notes.points.length / 2 ? 'ok' : ''}`}>
                  {caught.length} / {day.notes.points.length}
                </span>
                museum details caught
              </div>
              <div class="note-src">
                Notes paraphrased from:{' '}
                {day.notes.sources.map(([l, u], i) => (
                  <>
                    {i > 0 && ' · '}
                    <a href={u} target="_blank" rel="noopener">{l}</a>
                  </>
                ))}
              </div>
              <label class="lbl">What did you miss? (one line)</label>
            </>
          ) : (
            <p class="small muted">Read the title and the museum's note. What did you miss?</p>
          )}
          <textarea rows="3" value={missed} placeholder="One thing I missed…" onInput={(e) => setMissed(e.currentTarget.value)} />
          <div class="sum-row">
            <span class="count ok">{facts.length}</span> facts listed
          </div>
          <div class="sticky-cta"><button data-primary class="btn primary block" onClick={save}>
            <Icon name="check" size={16} /> Save drill
          </button></div>
        </Card>
      )}
      </div></div>
    </div>
  );
}
