import { useStore, dayRec, fmtDate, dateForDay, todayISO } from '../store.js';
import { MODULES, CORE } from '../modules/index.js';
import { Card, Header, Icon, go } from '../components/ui.jsx';

export default function Week() {
  const s = useStore();
  const today = todayISO();
  return (
    <div class="screen">
      <Header kicker="Program" title="Weeks & days" />
      {MODULES.map((m) => (
        <section>
          <div class="sec-h">
            <span class="kicker">Week {m.week}</span>
            <h2>{m.title}</h2>
            <span class="muted small">{m.subtitle}</span>
          </div>
          <div class="day-list">
            {m.days.map((d) => {
              const rec = dayRec(s, m.week, d.n);
              const n = CORE.filter((c) => rec.core[c.key]).length + (rec.special.done ? 1 : 0);
              const date = dateForDay(s.settings.startDate, m.week, d.n);
              const isToday = date === today;
              return (
                <Card class={`day-row ${isToday ? 'today' : ''}`} onClick={() => go(`/day/${m.week}/${d.n}`)}>
                  <div class={`day-num ${n === 5 ? 'full' : ''}`}>{n === 5 ? <Icon name="check" size={18} /> : d.n}</div>
                  <div class="day-mid">
                    <b>{d.title}</b>
                    <span class="muted small">
                      {fmtDate(date)}
                      {isToday ? ' · today' : ''}
                    </span>
                  </div>
                  <div class="dots">
                    {[0, 1, 2, 3, 4].map((i) => (
                      <i class={i < n ? 'on' : ''} />
                    ))}
                  </div>
                </Card>
              );
            })}
          </div>
        </section>
      ))}
      <Card class="note">New modules are added weekly. Each update keeps all your logs.</Card>
    </div>
  );
}
