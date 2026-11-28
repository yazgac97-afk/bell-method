import { tr } from '../i18n.js';
import { useStore, dayNumber, dayRec, allReads, brier, hitRate, streak, fmtDate, dateForDay } from '../store.js';
import { MODULES, CORE, getModule } from '../modules/index.js';
import { Card, Header, Icon, Ring, go } from '../components/ui.jsx';
import { nextUp } from '../components/Palette.jsx';
import { DRILLS, drillStats, Spark, workoutFor } from './Gym.jsx';
import { ExtrasCard } from '../components/Extras.jsx';
import { extrasFor, exRec, xpBreakdown, rankOf } from '../extras.js';
import { questStatus, totalStars } from '../game.js';
import { CARDS, dueCards, srsOf, isLearned } from '../okuma.js';
import { useState } from 'preact/hooks';
import { Radar, rankTR } from './Lab.jsx';
import { Still } from './Videos.jsx';
import { CLIPS } from '../videos.js';
import { topicOf } from '../okuma.js';
import { branchMastery, nextCase, dueClips, weakTopics, answers, lab, CASES, caseRec } from '../lab.js';

export function currentPosition(s) {
  const d = dayNumber(s.settings.startDate);
  const maxWeek = MODULES[MODULES.length - 1].week;
  if (d < 1) return { week: 1, n: 1, before: true };
  const week = Math.min(Math.ceil(d / 7), maxWeek);
  const n = week < Math.ceil(d / 7) ? 7 : ((d - 1) % 7) + 1;
  return { week, n, after: Math.ceil(d / 7) > maxWeek };
}

function specialLabel(sp) {
  if (!sp) return 'Day special';
  if (sp.type === 'test') return sp.kind === 'pre' ? 'Pre-test' : 'Post-test and week report';
  if (sp.type === 'focusRule') return `Focus rule: ${sp.tag}`;
  if (sp.type === 'baseline') return 'Baseline profile';
  if (sp.type === 'space') return 'Space survey';
  return 'Day special';
}

function Row({ n, done, title, meta, onClick, accent }) {
  return (
    <button class={`ag-row ${done ? 'done' : ''} ${accent ? 'accent' : ''}`} onClick={onClick}>
      <span class="ag-n">{done ? <Icon name="check" size={15} /> : n}</span>
      <span class="ag-t">{title}</span>
      {meta && <span class="ag-m">{meta}</span>}
      <Icon name="chevron" size={18} />
    </button>
  );
}

function greet() {
  const h = new Date().getHours();
  return h < 5 ? 'Good night, detective' : h < 12 ? 'Good morning, detective' : h < 18 ? 'Good afternoon, detective' : 'Good evening, detective';
}

function Dash({ s, xp, rank, st }) {
  const br = branchMastery(s);
  const nc = nextCase(s);
  const due = dueClips(s).length;
  const weak = weakTopics(s, 1)[0];
  const all = answers(s);
  const acc = all.length ? Math.round((all.filter((r) => r.ok).length / all.length) * 100) : null;
  const solved = CASES.filter((c) => (caseRec(s, c.id) || {}).stars >= 1).length;
  const fresh = CLIPS.slice(-4).reverse();
  return (
    <section class="dash">
      <div class="dossier dash-hero">
        <div class="dz-tab">DOSYA · {String(xp).padStart(5, '0')}</div>
        <div class="dh-l">
          <div class="hd-row">
            <span class="seal" style={{ width: 70, height: 70, fontSize: 22 }}><span>{rank.icon}</span></span>
            <div class="hd-mid">
              <span class="kicker mono">Rank</span>
              <b class="hd-rank">{rankTR(rank.name)}</b>
              <span class="mbar gold"><i style={{ width: `${Math.round(rank.frac * 100)}%` }} /></span>
              <span class="small muted">{xp} XP{rank.next ? <> · <span>{`${rank.next - xp} to ${rankTR(rank.nextName)}`}</span></> : ''}</span>
            </div>
          </div>
          <div class="kpis">
            <div><b>{st}<em class="flame">🔥</em></b><span>Seri</span></div>
            <div><b>{acc == null ? '—' : acc + '%'}</b><span>Okuma</span></div>
            <div><b>{solved}/{CASES.length}</b><span>Vaka</span></div>
            <div><b>{lab(s).best || 0}</b><span>Rekor</span></div>
          </div>
        </div>
        <button class="dh-r" onClick={() => go("/lab/tree")} title="Skill tree"><Radar data={br.map((b) => ({ ...b, short: tr(b.name).split(' ')[0] }))} size={230} /></button>
      </div>
      <div class="lab-grid">
        <button class="mission m-case" onClick={() => go('/lab/case/' + nc.id)}>
          <span class="ms-ic">✉</span>
          <span class="ms-k mono"><span>Today’s case</span> · #{String(nc.no).padStart(2, '0')}</span>
          <b>{nc.title}</b>
          <small>{nc.place}</small>
        </button>
        <button class="mission m-live" onClick={() => go('/lab/test')}>
          <span class="ms-ic">◉</span>
          <span class="ms-k mono">Live reading</span>
          <b>10 clips · 15 s</b>
          <small>{`Record ${lab(s).best || 0}`}</small>
        </button>
        <button class="mission m-rev" onClick={() => go('/lab/review')}>
          <span class="ms-ic">↻</span>
          <span class="ms-k mono">Smart review</span>
          <b>{due ? `${due} clips waiting` : 'Review round'}</b>
          <small>Due + weak areas</small>
        </button>
        <button class="mission m-tree" onClick={() => go(weak ? '/lab/review/' + weak.t : '/lab/tree')}>
          <span class="ms-ic">⚑</span>
          <span class="ms-k mono">Weak spot</span>
          <b>{weak ? topicOf(weak.t)[1] : '—'}</b>
          <small>{`Mastery ${weak ? weak.m : 0}% · practise`}</small>
        </button>
      </div>
      <button class="continue gz-cta" data-primary onClick={() => go('/bakis')}>
        <span class="c-l"><span class="c-k">Gaze lab</span><span class="c-t">Can you read the eyes? Is she attracted?</span></span>
        <span class="c-go"><Icon name="eye" size={22} /></span>
      </button>
      <div class="ag-h"><h3>New in the archive</h3><button class="link-btn" onClick={() => go('/videos')}>{`${CLIPS.length} clips →`}</button></div>
      <div class="fresh">
        {fresh.map((c) => <button class="fr-tile" onClick={() => go('/videos')}><Still clip={c} /><span>{c.n}</span></button>)}
      </div>
    </section>
  );
}

export default function Home() {
  const s = useStore();
  const pos = currentPosition(s);
  const mod = getModule(pos.week);
  const day = mod.days[pos.n - 1];
  const rec = dayRec(s, pos.week, pos.n);
  const coreDone = CORE.filter((c) => rec.core[c.key]).length;
  const done = coreDone + (rec.special.done ? 1 : 0);
  const total = CORE.length + 1;
  const exList = extrasFor(s, pos.week, pos.n);
  const exDone = exList.filter((e) => (exRec(s, pos.week, pos.n).done || {})[e.id]).length;
  const reads = allReads(s);
  const b = brier(reads);
  const hr = hitRate(reads);
  const st = streak(s);
  const openReads = s.predictions.filter((p) => p.outcome == null).length + s.people.reduce((a, p) => a + (p.hypotheses || []).filter((h) => h.result == null).length, 0);
  const today = new Date().toISOString().slice(0, 10);
  const playedT = (id) => ((s.gym || {})[id] || []).some((x) => x.t.slice(0, 10) === today);
  const wo = workoutFor(today);
  const woDone = wo.filter(playedT).length;
  const woNext = wo.find((id) => !playedT(id)) || wo[0];
  const qs = questStatus(s, pos, wo);
  const qDone = qs.filter((q) => q.done).length;
  const { total: xp } = xpBreakdown(s);
  const rank = rankOf(xp);
  const nu = nextUp();
  const [showEx, setShowEx] = useState(false);
  const dayPath = `/day/${pos.week}/${pos.n}`;

  return (
    <div class="screen home">
      <Header
        kicker={`Panel · ${fmtDate(new Date().toISOString().slice(0, 10))}`}
        title={greet()}
        actions={
          <>
            <button class="icon-btn" aria-label="Quick actions" title="Quick actions (Ctrl+K)" onClick={() => window.dispatchEvent(new Event('bm:palette'))}><Icon name="search" /></button>
            <button class="icon-btn" aria-label="Settings" title="Settings (S)" onClick={() => go('/settings')}><Icon name="gear" /></button>
          </>
        }
      />
      <Dash s={s} xp={xp} rank={rank} st={st} />

      {pos.before && <Card class="note">Your program starts {fmtDate(s.settings.startDate)}. You can preview Day 1 now.</Card>}
      {pos.after && <Card class="note">You've finished every module installed. Next week's module arrives with the next update.</Card>}

      <div class="home-cols"><div class="col-a">
      <section class="today" onClick={() => go(dayPath)}>
        <div class="today-date">Day {pos.n} · {fmtDate(dateForDay(s.settings.startDate, pos.week, pos.n))}</div>
        <h2 class="today-title">{day.title}</h2>
        <p class="today-task clamp2">{day.assignment}</p>
        <div class="seg-rail" role="img" aria-label={`${done} of ${total} required done`}>
          {Array.from({ length: total }, (_, i) => <i class={i < done ? 'on' : ''} />)}
        </div>
        <div class="rail-cap"><span>{done}/{total} required</span><span>{exDone}/{exList.length} extras · {woDone}/3 gym</span></div>
      </section>

      <button class="continue" data-primary onClick={() => go(nu.path)}>
        <span class="c-l">
          <span class="c-k">{done >= total ? 'Up next' : 'Continue'}</span>
          <span class="c-t">{nu.label}</span>
        </span>
        <span class="c-go"><Icon name="chevron" size={22} /></span>
      </button>

      <div class="ag-h"><h3>Required today</h3><span>{done}/{total}</span></div>
      <div class="agenda">
        {CORE.map((c, i) => (
          <Row n={i + 1} done={rec.core[c.key]} title={c.label} meta={`${c.mins} min`} onClick={() => go(`/drill/${c.route}/${pos.week}/${pos.n}`)} />
        ))}
        <Row n={CORE.length + 1} done={rec.special.done} title={specialLabel(day.special)} meta="today's page" onClick={() => go(dayPath)} />
      </div>

      </div><div class="col-b">
      <div class="ag-h"><h3>Optional</h3><span>pick any</span></div>
      <div class="agenda">
        <button class={`ag-row ${woDone >= 3 ? 'done' : ''}`} onClick={() => go(woDone < 3 ? `/gym/${woNext}/w` : '/gym')}>
          <span class="ag-n ic">{woDone >= 3 ? <Icon name="check" size={15} /> : <Icon name="gym" size={16} />}</span>
          <span class="ag-t">Gym workout<small>{woDone < 3 ? `Next: ${DRILLS.find((d) => d.id === woNext).name}` : 'Done for today'}</small></span>
          <span class="ag-m">{woDone}/3</span>
          <Icon name="chevron" size={18} />
        </button>
        <button class={`ag-row ${exDone && exDone >= exList.length ? 'done' : ''}`} onClick={() => setShowEx(!showEx)} aria-expanded={showEx}>
          <span class="ag-n ic">{exDone && exDone >= exList.length ? <Icon name="check" size={15} /> : '✦'}</span>
          <span class="ag-t">Field extras<small>{exList.slice(0, 2).map((e) => e.title).join(', ')}…</small></span>
          <span class="ag-m">{exDone}/{exList.length}</span>
          <span class={`ag-caret ${showEx ? 'open' : ''}`}><Icon name="chevron" size={18} /></span>
        </button>
        {showEx && <div class="ag-inline"><ExtrasCard week={pos.week} n={pos.n} /></div>}
        <button class={`ag-row ${qDone >= 3 ? 'done' : ''}`} onClick={() => go('/trophies')}>
          <span class="ag-n ic">{qDone >= 3 ? <Icon name="check" size={15} /> : '◇'}</span>
          <span class="ag-t">Daily quests<small>{(qs.find((q) => !q.done) || qs[0]).text}</small></span>
          <span class="ag-m">{qDone}/3</span>
          <Icon name="chevron" size={18} />
        </button>
        <button class="ag-row" onClick={() => go('/okuma/study/all/all')}>
          <span class="ag-n ic"><Icon name="eye" size={15} /></span>
          <span class="ag-t">Reading people cards<small>{dueCards(s, CARDS).length} due · {CARDS.filter((c) => isLearned(srsOf(s, c.id))).length} learned</small></span>
          <span class="ag-m">{dueCards(s, CARDS).length || ''}</span>
          <Icon name="chevron" size={18} />
        </button>
        {openReads > 0 && (
          <button class="ag-row" onClick={() => go('/logs/open')}>
            <span class="ag-n ic">?</span>
            <span class="ag-t">Open reads<small>Resolve them as you learn the answers.</small></span>
            <span class="ag-m">{openReads}</span>
            <Icon name="chevron" size={18} />
          </button>
        )}
      </div>


      <div class="mini-stats">
        <button onClick={() => go('/stats')}><b>{b == null ? '—' : b.toFixed(2)}</b><span>Brier</span></button>
        <button onClick={() => go('/stats')}><b>{hr == null ? '—' : Math.round(hr * 100) + '%'}</b><span>Hit rate</span></button>
        <button onClick={() => go('/stats')}><b>{st}</b><span>Day streak</span></button>
        <button onClick={() => go('/trophies')}><b>{totalStars(s)}</b><span>Stars</span></button>
      </div>

      <blockquote class="motto">
        “The vast importance of little distinctions, the endless significance of trifles.”
        <cite>Dr Joseph Bell, 1894 interview</cite>
      </blockquote>
      </div></div>
    </div>
  );
}
