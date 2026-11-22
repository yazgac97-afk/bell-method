import { useStore } from '../store.js';
import { Card, Header, go } from '../components/ui.jsx';
import { RankCard } from '../components/Extras.jsx';
import { DRILLS, CATS, workoutFor } from './Gym.jsx';
import { BADGES, BADGE_XP, bestStars, totalStars, questStatus, CHEST_XP } from '../game.js';
import { currentPosition } from './Home.jsx';

export function QuestCard({ compact }) {
  const s = useStore();
  const pos = currentPosition(s);
  const today = new Date().toISOString().slice(0, 10);
  const qs = questStatus(s, pos, workoutFor(today));
  const done = qs.filter((q) => q.done).length;
  const chest = ((s.quests || {})[today] || []).includes('chest');
  return (
    <Card class="quests">
      <div class="row-between">
        <div class="kicker brass">Daily quests · {done}/3</div>
        <span class={`chest ${chest ? 'open' : ''}`} title={`All 3 = +${CHEST_XP} XP`}>{chest ? '🧰' : '🔒'} +{CHEST_XP}</span>
      </div>
      {qs.map((q) => (
        <div class={`quest ${q.done ? 'done' : ''}`}>
          <span class="q-ic">{q.done ? '✓' : '◇'}</span>
          <div class="q-mid">
            <span>{q.text}</span>
            <div class="q-bar"><i style={{ width: `${(q.have / q.need) * 100}%` }} /></div>
          </div>
          <span class="q-xp">{q.need > 1 ? `${q.have}/${q.need} · ` : ''}+{q.xp}</span>
        </div>
      ))}
      {!compact && <p class="small muted" style={{ margin: '8px 0 0' }}>New quests every day. Finish all three to open the chest.</p>}
    </Card>
  );
}

export default function Trophies() {
  const s = useStore();
  const bs = bestStars(s);
  const got = s.badges || {};
  const nGot = BADGES.filter((b) => got[b.id]).length;
  return (
    <div class="screen">
      <Header back kicker="Your progress" title="Trophies" />
      <RankCard full />
      <QuestCard />
      <Card>
        <div class="row-between">
          <div class="kicker">Badges · {nGot}/{BADGES.length} · +{BADGE_XP} XP each</div>
        </div>
        <div class="badges">
          {BADGES.map((b) => (
            <div class={`badge ${got[b.id] ? 'got' : ''}`} title={b.hint}>
              <span class="b-ic">{b.icon}</span>
              <b>{b.name}</b>
              <span class="b-hint">{got[b.id] ? new Date(got[b.id]).toLocaleDateString(s.settings.lang === 'tr' ? 'tr-TR' : 'en-GB') : b.hint}</span>
            </div>
          ))}
        </div>
      </Card>
      <Card>
        <div class="kicker">Stars · {totalStars(s)}/{DRILLS.length * 9}</div>
        {CATS.map(([cid, cname]) => (
          <div class="star-sec">
            <div class="small muted" style={{ margin: '10px 0 4px' }}>{cname}</div>
            {DRILLS.filter((d) => d.cat === cid).map((d) => {
              const b = bs[d.id] || [0, 0, 0];
              return (
                <div class="star-row" onClick={() => go(`/gym/${d.id}`)}>
                  <span>{d.icon} {d.name}</span>
                  <span class="card-stars">{b.map((x) => <span>{'★'.repeat(x)}<i>{'★'.repeat(3 - x)}</i></span>)}</span>
                </div>
              );
            })}
          </div>
        ))}
      </Card>
    </div>
  );
}
