import { useState } from 'preact/hooks';
import {
  useStore, update, uid, dayRec, setSpecial, fmtDate, workDate, allReads, brier, hitRate,
} from '../store.js';
import { getModule, CORE, TAGS, tagLabel } from '../modules/index.js';
import { Card, Header, Icon, Timer, FactList, Hypotheses, go, toast } from '../components/ui.jsx';
import PaintingView from '../components/PaintingView.jsx';
import { ExtrasCard } from '../components/Extras.jsx';

export default function Day({ week, n }) {
  const s = useStore();
  const mod = getModule(week);
  if (!mod) return <div class="screen"><Header back title="Not found" /></div>;
  const day = mod.days[n - 1];
  const rec = dayRec(s, week, n);
  const date = workDate(s, week, n);

  return (
    <div class="screen">
      <Header back kicker={`Week ${week} · Day ${n}` + (rec.doneOn || rec.at ? ` · ${fmtDate(rec.doneOn || rec.at)}` : '')} title={day.title} />

      <Card class="assign">
        <div class="kicker brass">Today's assignment</div>
        <p>{day.assignment}</p>
        {day.painting && (
          <div class="day-thumb" onClick={() => go(`/drill/painting/${week}/${n}`)}>
            <PaintingView p={day.painting} compact />
            <div class="muted small" style={{ marginTop: 6 }}>
              Today's painting: <i>{day.painting.title}</i> — {day.painting.artist}
            </div>
          </div>
        )}
        {day.focus && day.focus !== 'Other' && (
          <div class="muted small">
            Focus tag: <span class="tag">{tagLabel(day.focus)}</span>
          </div>
        )}
      </Card>

      <Special day={day} week={week} n={n} rec={rec} s={s} date={date} />

      <div class="sec-h">
        <span class="kicker">Daily core · <span class="req-badge">required</span></span>
        <h2>The four drills</h2>
      </div>
      <div class="checklist">
        {CORE.map((c) => (
          <Card class={`check-row ${rec.core[c.key] ? 'done' : ''}`} onClick={() => go(`/drill/${c.route}/${week}/${n}`)}>
            <span class="cb">{rec.core[c.key] && <Icon name="check" size={16} />}</span>
            <div class="cr-mid">
              <b>{c.label}</b>
              <span class="muted small">{c.mins} min</span>
            </div>
            <Icon name="chevron" />
          </Card>
        ))}
      </div>

      <div class="sec-h">
        <span class="kicker">On your own time</span>
        <h2>Optional extras</h2>
      </div>
      <ExtrasCard week={week} n={n} />

      <Card class="row-card warm" onClick={() => go('/gym')}>
        <div>
          <div class="kicker brass">Optional · Gym</div>
          <b>Today's 3-game workout (~10 min)</b>
        </div>
        <Icon name="chevron" />
      </Card>
    </div>
  );
}

function DoneButton({ week, n, rec, label = 'Mark assignment done' }) {
  const done = !!rec.special.done;
  return (
    <button
      class={`btn ${done ? 'ghost' : 'primary'} block`}
      onClick={() => {
        setSpecial(week, n, { done: !done });
        toast(done ? 'Marked not done' : 'Assignment done');
      }}
    >
      {done ? (
        <>
          <Icon name="check" size={16} /> Done — tap to undo
        </>
      ) : (
        label
      )}
    </button>
  );
}

function Special({ day, week, n, rec, s, date }) {
  const sp = day.special;
  if (sp.type === 'test') return <TestCard sp={sp} week={week} n={n} rec={rec} s={s} date={date} />;
  if (sp.type === 'focusRule') return <FocusRule sp={sp} week={week} n={n} rec={rec} s={s} date={date} />;
  if (sp.type === 'baseline') return <BaselineCard week={week} n={n} rec={rec} s={s} date={date} />;
  if (sp.type === 'space') return <SpaceCard sp={sp} week={week} n={n} rec={rec} s={s} date={date} />;
  return null;
}

function TestCard({ sp, week, n, rec, s, date }) {
  const existing = s.tests.find((t) => t.kind === sp.kind);
  const [count, setCount] = useState(existing ? existing.count : '');
  const [notes, setNotes] = useState(existing ? existing.notes : '');
  const pre = s.tests.find((t) => t.kind === 'pre');
  const saveTest = () => {
    update((st) => {
      st.tests = st.tests.filter((t) => t.kind !== sp.kind);
      st.tests.push({ id: uid(), kind: sp.kind, date, count: +count || 0, notes });
    });
    setSpecial(week, n, { done: true });
    toast('Test saved');
  };
  return (
    <Card>
      <div class="kicker brass">{sp.kind === 'pre' ? 'Pre-test' : sp.kind === 'post' ? 'Post-test' : `Week ${sp.kind.slice(4)} test`} · {sp.minutes} minutes</div>
      <p class="small muted">
        Pick a photo of a stranger in a street scene ({sp.kind !== 'pre' ? 'a new one, not Day 1’s' : 'any news or street photo'}). Start the timer and write every observation on paper or in the notes box. Then enter your count.
      </p>
      <Timer seconds={sp.minutes * 60} label="Observation window" />
      <label class="lbl">Observations written</label>
      <input type="number" inputMode="numeric" value={count} onInput={(e) => setCount(e.currentTarget.value)} placeholder="e.g. 18" />
      <label class="lbl">Notes (optional)</label>
      <textarea rows="3" value={notes} onInput={(e) => setNotes(e.currentTarget.value)} placeholder="Your observations or what you noticed about your process" />
      <button class="btn primary block" onClick={saveTest}>
        Save {sp.kind === 'pre' ? 'baseline' : 'post-test'}
      </button>
      {sp.report && <WeekReport s={s} week={week} n={n} rec={rec} pre={pre} post={existing} />}
    </Card>
  );
}

function WeekReport({ s, week, n, rec, pre, post }) {
  const reads = allReads(s);
  const b = brier(reads);
  const hr = hitRate(reads);
  const ps = s.paintings.filter((p) => p.week === week).sort((a, b) => a.day - b.day);
  const [lessons, setLessons] = useState(rec.special.lessons || ['', '', '']);
  return (
    <div class="report">
      <div class="sec-h">
        <span class="kicker">Week report</span>
        <h2>How you did</h2>
      </div>
      <div class="report-grid">
        <div>
          <span class="stat-v">{pre ? pre.count : '—'} → {post ? post.count : '—'}</span>
          <span class="stat-l">Observations (pre → post)</span>
        </div>
        <div>
          <span class="stat-v">{b == null ? '—' : b.toFixed(3)}</span>
          <span class="stat-l">Brier ({reads.length} reads; 0.25 = coin flip)</span>
        </div>
        <div>
          <span class="stat-v">{hr == null ? '—' : Math.round(hr * 100) + '%'}</span>
          <span class="stat-l">Hit rate</span>
        </div>
        <div>
          <span class="stat-v">
            {ps.length ? ps[0].facts.length : '—'} → {ps.length ? ps[ps.length - 1].facts.length : '—'}
          </span>
          <span class="stat-l">Painting facts, first → last</span>
        </div>
      </div>
      <label class="lbl">Three lessons for next week</label>
      {lessons.map((l, i) => (
        <input
          value={l}
          placeholder={`Lesson ${i + 1}`}
          onInput={(e) => {
            const v = [...lessons];
            v[i] = e.currentTarget.value;
            setLessons(v);
          }}
        />
      ))}
      <button
        class="btn ghost block"
        onClick={() => {
          setSpecial(week, n, { lessons });
          toast('Lessons saved');
        }}
      >
        Save lessons
      </button>
    </div>
  );
}

function FocusRule({ sp, week, n, rec, s, date }) {
  const todays = s.people.filter((p) => p.week === week && p.day === n);
  return (
    <Card>
      <div class="kicker brass">Focus rule · {tagLabel(sp.tag)}</div>
      <p class="small muted">
        In today's people log, tag at least {sp.min} facts per person as <span class="tag">{tagLabel(sp.tag)}</span>. The People log pre-selects this tag for you today.
      </p>
      {todays.length === 0 ? (
        <div class="empty small">No people logged today yet.</div>
      ) : (
        <div class="mini-list">
          {todays.map((p) => {
            const k = (p.facts || []).filter((f) => f.tag === sp.tag).length;
            return (
              <div class="mini-row">
                <span>{p.descriptor}</span>
                <span class={`count ${k >= sp.min ? 'ok' : ''}`}>
                  {k}/{sp.min} {sp.tag.toLowerCase()}
                </span>
              </div>
            );
          })}
        </div>
      )}
      <button class="btn ghost block" onClick={() => go(`/drill/people/${week}/${n}`)}>
        <Icon name="person" size={16} /> Open people log
      </button>
      <DoneButton week={week} n={n} rec={rec} />
    </Card>
  );
}

function BaselineCard({ week, n, rec, s, date }) {
  const ex = s.baselines[0];
  const [f, setF] = useState(
    ex || { person: '', sitting: '', talking: '', pace: '', reactions: '', other: '' }
  );
  const fields = [
    ['person', 'Who (a descriptor, not a full name)', 'e.g. colleague at the desk'],
    ['sitting', 'How they normally sit and stand', 'posture, where hands rest, leg position'],
    ['talking', 'How they normally talk', 'speed, volume, eye contact, filler words'],
    ['pace', 'Pace and energy', 'walk, typing, how fast they reply'],
    ['reactions', 'Typical reactions', 'to good news, bad news, being interrupted'],
    ['other', 'Anything else habitual', 'habits, tics, routines'],
  ];
  return (
    <Card>
      <div class="kicker brass">Baseline profile</div>
      {fields.map(([k, l, ph]) => (
        <>
          <label class="lbl">{l}</label>
          <textarea rows="2" value={f[k]} placeholder={ph} onInput={(e) => setF({ ...f, [k]: e.currentTarget.value })} />
        </>
      ))}
      <button
        class="btn primary block"
        onClick={() => {
          update((st) => {
            st.baselines = [{ ...f, id: f.id || uid(), date }];
          });
          setSpecial(week, n, { done: true });
          toast('Baseline saved');
        }}
      >
        Save baseline
      </button>
    </Card>
  );
}

function SpaceCard({ sp, week, n, rec, s, date }) {
  const ex = s.spaces.find((x) => x.date === date);
  const [name, setName] = useState(ex ? ex.name : '');
  const [facts, setFacts] = useState(ex ? ex.facts : []);
  const [infs, setInfs] = useState(ex ? ex.inferences : []);
  return (
    <Card>
      <div class="kicker brass">Space study</div>
      <label class="lbl">Which space?</label>
      <input value={name} placeholder="e.g. a friend's car, a meeting room" onInput={(e) => setName(e.currentTarget.value)} />
      <label class="lbl">Facts (aim for {sp.facts})</label>
      <FactList items={facts} onChange={setFacts} min={sp.facts} />
      <label class="lbl">Inferences about the owner ({sp.inferences})</label>
      <Hypotheses
        items={infs}
        onChange={setInfs}
        locked={facts.length < sp.facts}
        lockedMsg={`Facts before stories: list ${sp.facts - facts.length} more fact${sp.facts - facts.length === 1 ? '' : 's'} to unlock inferences.`}
        placeholder="Inference, e.g. owner has young kids"
      />
      <button
        class="btn primary block"
        onClick={() => {
          update((st) => {
            st.spaces = st.spaces.filter((x) => x.date !== date);
            st.spaces.push({ id: uid(), date, week, day: n, name, facts, inferences: infs });
          });
          if (facts.length >= sp.facts && infs.length >= sp.inferences) setSpecial(week, n, { done: true });
          toast('Space saved');
        }}
      >
        Save space study
      </button>
    </Card>
  );
}
