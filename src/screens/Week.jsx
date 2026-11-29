// Weeks & days as a curriculum: module header with progress, then each day with its
// focus, painting, assignment summary, status and date. Click opens the day page.
import { useStore, dayRec, fmtDate, dateForDay } from '../store.js';
import { currentPosition } from './Home.jsx';
import { MODULES, CORE, tagLabel } from '../modules/index.js';
import { Header, Icon, go } from '../components/ui.jsx';

export default function Week() {
  const s = useStore();
  const pos = currentPosition(s);
  const posIdx = (pos.week - 1) * 7 + (pos.n - 1);
  return (
    <div class="screen wk">
      <Header kicker="Program" title="Weeks & days" />
      {MODULES.map((m) => {
        const rows = m.days.map((d) => {
          const rec = dayRec(s, m.week, d.n);
          const n = CORE.filter((c) => rec.core[c.key]).length + (rec.special.done ? 1 : 0);
          // the date a day was actually worked on; older records fall back to the calendar date
          const date = rec.doneOn || rec.at || (n > 0 ? dateForDay(s.settings.startDate, m.week, d.n) : null);
          const idx = (m.week - 1) * 7 + (d.n - 1);
          return { d, n, date, isToday: idx === posIdx && !pos.after, past: idx < posIdx };
        });
        const full = rows.filter((r) => r.n === 5).length;
        const current = m.week === pos.week;
        return (
          <details class="wk-mod" open={current || undefined}>
            <summary class="wk-mh">
              <div><div class="sg-eyebrow">Week {m.week}</div><h2>{m.title}</h2><p class="muted">{m.subtitle}</p></div>
              <div class="wk-prog"><span class="num">{full}/{m.days.length}</span><small>days complete</small>
                <div class="cc-bar" role="progressbar" aria-valuemin="0" aria-valuemax={m.days.length} aria-valuenow={full} aria-label={`Week ${m.week} progress`}><i style={{ width: `${(full / m.days.length) * 100}%` }} /></div></div>
            </summary>
            <ol class="wk-days">
              {rows.map(({ d, n, date, isToday, past }) => {
                const st = n === 5 ? 'Done' : n > 0 ? 'In progress' : isToday ? 'Today' : past ? 'Not done' : 'Upcoming';
                return (
                  <li>
                    <button class={`wk-day ${isToday ? 'today' : ''} ${n === 5 ? 'done' : ''}`} onClick={() => go(`/day/${m.week}/${d.n}`)} aria-current={isToday ? 'date' : undefined}>
                      <span class="wk-n">{n === 5 ? <Icon name="check" size={18} /> : d.n}</span>
                      <span class="wk-body">
                        <span class="wk-title"><b>{d.title}</b>{d.focus && d.focus !== 'Other' && <span class="sg-badge">{tagLabel(d.focus)}</span>}</span>
                        {d.painting && <span class="wk-sub">{d.painting.title} — {d.painting.artist}</span>}
                        {d.assignment && <span class="wk-ass">{d.assignment}</span>}
                      </span>
                      <span class="wk-side">
                        <span class={`sg-badge ${n === 5 ? 'ok' : isToday ? 'info' : n > 0 ? 'warn' : ''}`}>{st}</span>
                        <span class="dots" aria-label={`${n} of 5 tasks`}>{[0, 1, 2, 3, 4].map((i) => <i class={i < n ? 'on' : ''} />)}</span>
                        {date && <span class="muted small">{fmtDate(date)}</span>}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </details>
        );
      })}
      <p class="muted small">The programme moves one day at a time with you: if you miss a day, nothing is skipped. New weeks arrive with updates and keep all your logs.</p>
    </div>
  );
}
