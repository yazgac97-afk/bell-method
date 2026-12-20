// 11.1 home: the Bell Method day comes first again — today's painting, today's
// assignment and the four daily drills on one calm page, with the week at a glance
// and a few optional extras underneath. Everything links to the existing day/drill routes.
import { useStore, update, dayRec, fmtDate, streak, todayISO } from '../store.js';
import { MODULES, getModule, CORE, tagLabel } from '../modules/index.js';
import { Icon, go } from '../components/ui.jsx';
import PaintingView from '../components/PaintingView.jsx';
import { currentPosition } from './Home.jsx';
import { workoutFor, DRILLS } from './Gym.jsx';
import { dueCards } from '../okuma.js';
import { CARDS } from '../okuma_data.js';
import { dueClips, nextCase, CASES, lab } from '../lab.js';
import { duePredictions } from '../calib.js';
import { getSession, startSession } from '../obs/session.js';
import { buildPlan, PLAN_MINUTES } from '../plan.js';

// short timed Observation Lab sessions offered on Today (the same list feeds the command palette)
export const QUICK = [
  { id: 'ob5', label: 'Order book · 5 min', cfg: { fam: 'table', kind: 'orderbook', mode: 'recall', minutes: 5 } },
  { id: 'fx5', label: 'FX quotes · 5 min', cfg: { fam: 'table', kind: 'fx', mode: 'recall', minutes: 5 } },
  { id: 'sc5', label: 'Scene · 5 min', cfg: { fam: 'scene', mode: 'recall', minutes: 5 } },
];
export const startQuick = (id) => { const x = QUICK.find((q) => q.id === id); if (!x) return; startSession(x.cfg); go('/obs/run'); };

const ICON = { painting: 'frame', people: 'person', predict: 'target', review: 'moon' };
const WHY = {
  painting: 'Facts first, then the story, then the museum notes',
  people: 'Ten facts about real people you saw today',
  predict: 'Write a forecast you can check later',
  review: 'Five minutes: what did you notice, what was wrong',
};

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? 'Good night, detective' : h < 12 ? 'Good morning, detective' : h < 18 ? 'Good afternoon, detective' : 'Good evening, detective';
}

function specialText(sp) {
  if (!sp) return null;
  if (sp.type === 'test') return sp.kind === 'pre' ? `Pre-test · ${sp.minutes} min` : `Post-test and week report · ${sp.minutes} min`;
  if (sp.type === 'focusRule') return `Focus rule: at least ${sp.min} “${tagLabel(sp.tag)}” facts per person`;
  if (sp.type === 'baseline') return 'Baseline profile of one person';
  if (sp.type === 'space') return `Space survey: ${sp.facts} facts, ${sp.inferences} inferences`;
  return null;
}

function Ring({ done, total }) {
  const r = 26, c = 2 * Math.PI * r, f = total ? done / total : 0;
  return (
    <div class="td-ring" role="img" aria-label={`${done} of ${total} daily drills done`}>
      <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
        <circle cx="32" cy="32" r={r} class="td-ring-bg" />
        <circle cx="32" cy="32" r={r} class="td-ring-fg" style={{ strokeDasharray: `${c * f} ${c}` }} transform="rotate(-90 32 32)" />
      </svg>
      <span><b>{done}</b>/{total}</span>
    </div>
  );
}

export default function Today() {
  const s = useStore();
  const pos = currentPosition(s);
  const { week, n } = pos;
  const mod = getModule(week);
  const day = mod.days[n - 1];
  const rec = dayRec(s, week, n);
  const done = CORE.filter((c) => rec.core[c.key]).length;
  const pRec = s.paintings.find((p) => p.week === week && p.day === n);
  const sp = specialText(day.special);
  const st = streak(s);
  const lastWeek = MODULES[MODULES.length - 1].week;
  // extras
  const wo = workoutFor(new Date().toISOString().slice(0, 10)).map((id) => DRILLS.find((d) => d.id === id)).filter(Boolean);
  const dueC = dueCards(s, CARDS).length, dueV = dueClips(s).length, dueP = duePredictions(s).length;
  const nc = nextCase(s);
  const next = CORE.find((c) => !rec.core[c.key]);
  const goDrill = (c) => go(`/drill/${c.route}/${week}/${n}`);
  // the one main action: an unfinished lab session, then the painting, then the next daily drill
  const run = getSession();
  const main = run && run.phase !== 'done' && run.phase !== 'summary' ? { label: 'Continue the observation session', sub: 'Your answers so far are kept', icon: 'play', act: () => go('/obs/run') }
    : day.painting && !pRec ? { label: 'Start: painting drill', sub: '15 min · today\'s painting', icon: 'play', act: () => go(`/drill/painting/${week}/${n}`) }
    : next ? { label: `Start: ${next.label}`, sub: `${next.mins} min · ${WHY[next.key]}`, icon: 'play', act: () => goDrill(next) }
    : { label: 'Start: Order book · 5 min', sub: 'All daily drills are done — a short extra session', icon: 'play', act: () => startQuick('ob5') };

  return (
    <div class="screen td">
      <header class="td-head">
        <div class="td-head-t">
          <span class="kicker">{`Week ${week} · Day ${n}`} · {fmtDate(todayISO())}</span>
          <h1>{greeting()}</h1>
          <p class="muted">{mod.title} — {mod.subtitle}{st > 0 && <> · <span class="td-streak">{`${st}-day streak`}</span></>}</p>
        </div>
        <Ring done={done} total={CORE.length} />
      </header>

      <section class="td-start" aria-label="Start">
        <button class="btn primary td-main" data-primary="true" onClick={main.act}>
          <Icon name={main.icon} size={18} /><span><b>{main.label}</b><small>{main.sub}</small></span>
        </button>
        <div class="td-quick" role="group" aria-label="Quick sessions">
          {QUICK.map((x) => <button class="btn ghost sm" onClick={() => startQuick(x.id)}><Icon name="timer" size={14} /> {x.label}</button>)}
        </div>
      </section>

      <PlanCard s={s} />

      {pos.before && <p class="sg-state small">The programme starts on your start date; until then you can try Day 1. You can change the date in Settings → Training.</p>}
      {pos.behind > 0 && !pos.after && <p class="small muted td-behind"><Icon name="info" size={14} /> {`You are ${pos.behind} day${pos.behind === 1 ? '' : 's'} behind the calendar — that is fine: the programme waits for you and no day is skipped.`}</p>}
      {pos.after && <p class="sg-state small">{`You have finished all ${lastWeek} weeks of the programme. Today repeats the last day — open any earlier day from Weeks & days, or practise a painting in the Art Studio.`}</p>}

      {day.painting && (
        <section class="td-hero" aria-label="Today's painting">
          <div class="td-hero-img">
            <PaintingView p={day.painting} compact />
          </div>
          <div class="td-hero-b">
            <span class="kicker brass">Today's painting</span>
            <h2 class="td-p-title">{day.painting.title}</h2>
            <p class="muted small">{day.painting.artist} · {day.painting.year} · {day.painting.museum}</p>
            {day.paintingQuestion && <blockquote class="td-q">{day.paintingQuestion}</blockquote>}
            {pRec ? (
              <div class="td-hero-done">
                <span class="sg-badge ok"><Icon name="check" size={12} /> Painting drill done</span>
                <span class="small muted">{`${pRec.facts.length} facts · ${(pRec.caught || []).length}/${pRec.notesTotal || 0} museum details caught`}</span>
              </div>
            ) : null}
            <button class="btn ghost td-cta" onClick={() => go(`/drill/painting/${week}/${n}`)}>
              <Icon name={pRec ? 'edit' : 'play'} size={16} /> {pRec ? 'Open the drill again' : 'Start the painting drill · 15 min'}
            </button>
          </div>
        </section>
      )}

      <div class="td-grid">
        <section class="td-card" aria-label="Daily drills">
          <div class="td-card-h"><h3>The four daily drills</h3><span class="small muted">{`${done}/4 · about 40 min`}</span></div>
          <div class="td-drills">
            {CORE.map((c) => {
              const ok = !!rec.core[c.key];
              return (
                <button class={`td-drill ${ok ? 'done' : ''} ${next === c ? 'next' : ''}`} onClick={() => goDrill(c)}>
                  <span class="td-drill-ic">{ok ? <Icon name="check" size={16} /> : <Icon name={ICON[c.key]} size={16} />}</span>
                  <span class="td-drill-t"><b>{c.label}</b><small>{WHY[c.key]}</small></span>
                  <span class="td-drill-m small muted">{`${c.mins} min`}</span>
                  <Icon name="chevron" size={16} />
                </button>
              );
            })}
          </div>
          {next ? <button class="btn ghost block" onClick={() => goDrill(next)}>{`Next: ${next.label}`}</button>
            : <p class="small td-alldone"><Icon name="check" size={14} /> All four drills are done today. Well observed.</p>}
        </section>

        <section class="td-card" aria-label="Today's assignment">
          <div class="td-card-h"><h3>{`Today: ${day.title}`}</h3>{rec.special.done && <span class="sg-badge ok">Done</span>}</div>
          <p class="td-assign">{day.assignment}</p>
          {sp && <p class="small td-special"><Icon name="info" size={14} /> {sp}</p>}
          <button class="btn ghost block" onClick={() => go(`/day/${week}/${n}`)}>Open today's page <Icon name="chevron" size={16} /></button>
        </section>
      </div>

      <section class="td-week" aria-label="This week">
        <div class="td-card-h"><h3>{`Week ${week} · ${mod.title}`}</h3><button class="link-btn" onClick={() => go('/week')}>All weeks</button></div>
        <div class="td-days">
          {mod.days.map((d, i) => {
            const r = dayRec(s, week, i + 1);
            const k = CORE.filter((c) => r.core[c.key]).length;
            return (
              <button class={`td-day ${i + 1 === n ? 'cur' : ''} ${k === 4 ? 'full' : ''}`} onClick={() => go(`/day/${week}/${i + 1}`)} aria-current={i + 1 === n ? 'step' : undefined}>
                <span class="td-day-n"><span class="sr-only">Day </span>{i + 1}</span>
                <span class="td-day-t">{d.title}</span>
                <span class="td-dots" aria-hidden="true">{CORE.map((c) => <i class={r.core[c.key] ? 'on' : ''} />)}</span>
                <span class="sr-only">{`, ${k}/4`}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section class="td-extra" aria-label="Optional extras">
        <h3 class="td-extra-h">Optional extras</h3>
        <div class="td-tiles">
          <button class="td-tile" onClick={() => go('/obs')}><Icon name="lens" size={18} /><b>Observation Lab</b><small>{(s.obs && s.obs.history && s.obs.history.length) ? `Level ${(s.obs.settings && s.obs.settings.level) || 3} · ${s.obs.history.length} done` : 'Endless scenes and tables'}</small></button>
          <button class="td-tile" onClick={() => go('/gym')}><Icon name="gym" size={18} /><b>Gym workout</b><small>{wo.length ? wo.map((d) => d.name).join(' · ') : 'Three short games'}</small></button>
          <button class="td-tile" onClick={() => go(nc ? `/lab/case/${nc.id}` : '/lab/cases')}><Icon name="folder" size={18} /><b>{nc ? `Case #${String(nc.no).padStart(2, '0')}` : 'Case files'}</b><small>{nc ? nc.title : `${CASES.length} cases`}</small></button>
          <button class="td-tile" onClick={() => go('/lab/test')}><Icon name="video" size={18} /><b>Live reading</b><small>{`10 clips · record ${lab(s).best || 0}`}</small></button>
          <button class="td-tile" onClick={() => go(dueC ? '/okuma/study/all/all' : dueV ? '/lab/review' : dueP ? '/calib' : '/okuma')}><Icon name="history" size={18} /><b>Reviews</b><small>{dueC + dueV + dueP ? `Due — cards ${dueC} · clips ${dueV} · predictions ${dueP}` : 'Nothing due'}</small></button>
        </div>
        <button class="link-btn td-overview" onClick={() => go('/cc')}>Overview, progress and all reviews <Icon name="chevron" size={14} /></button>
      </section>
    </div>
  );
}

// 11.7 flexible practice for the time available today; separate from the Bell programme day
function PlanCard({ s }) {
  const minutes = (s.settings || {}).planMin || null;
  const today = todayISO();
  const done = ((s.planDone || {})[today]) || [];
  const plan = minutes ? buildPlan(s, minutes) : null;
  const tr = (s.settings || {}).lang === 'tr';
  const L = (x) => (tr ? x.tr : x.en);
  const launch = (it) => {
    update((st) => { st.planDone = { [today]: [...new Set([...((st.planDone || {})[today] || []), it.id])] }; });
    if (it.obs) { startSession(it.obs); go('/obs/run'); } else go(it.route);
  };
  return (
    <section class="td-plan" aria-labelledby="td-plan-h">
      <div class="td-plan-h"><b id="td-plan-h">How much time do you have today?</b>
        <div class="seg-group" role="group" aria-label="Minutes">{PLAN_MINUTES.map((m) => <button class={`chip ${minutes === m ? 'on' : ''}`} aria-pressed={minutes === m} onClick={() => update((st) => { st.settings.planMin = minutes === m ? null : m; })}>{`${m} min`}</button>)}</div>
      </div>
      {plan && (
        <>
          <ol class="td-plan-list">
            {plan.items.map((it) => (
              <li class={done.includes(it.id) ? 'done' : ''}>
                <button class="row-link" onClick={() => launch(it)}><span data-notr>{L(it.label)}</span><small data-notr>{done.includes(it.id) ? (tr ? 'başlatıldı ✓' : 'started ✓') : `${it.min} ${tr ? 'dk' : 'min'}`}</small></button>
              </li>
            ))}
          </ol>
          <p class="small muted" data-notr>{tr ? `Plan ${plan.used} / ${plan.minutes} dakika. Bu ek pratik; Bell programındaki günün ilerlemesini değiştirmez.` : `Plan ${plan.used} / ${plan.minutes} minutes. This is extra practice; it does not change your Bell programme day.`}</p>
        </>
      )}
    </section>
  );
}
