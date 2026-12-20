// 11.7 Flexible practice plan for the time the user has today (5–60 min). It is separate from the Bell
// programme day: the Bell day keeps its own drills and progress; the plan picks extra practice from what
// is due or weakest, in a fixed priority order, and never counts towards finishing a Bell day.
import { duePredictions } from './calib.js';
import { dueCards } from './okuma.js';
import { CARDS } from './okuma.js';
import { dueClips, nextCase } from './lab.js';
import { skillAdvice } from './obs/advice.js';

export const PLAN_MINUTES = [5, 10, 20, 30, 45, 60];

export function buildPlan(s, minutes) {
  const cand = [];
  const dueP = duePredictions(s).length, dueC = dueCards(s, CARDS).length, dueV = dueClips(s).length;
  const adv = skillAdvice(s.obs);
  if (dueP) cand.push({ id: 'pred', min: 2, label: { en: `Resolve ${dueP} due prediction${dueP === 1 ? '' : 's'}`, tr: `Vadesi gelen ${dueP} tahmini sonuçlandır` }, route: '/calib' });
  if ((adv.kind === 'conf' || adv.kind === 'tpl') && adv.tpl) cand.push({ id: 'skill', min: 3, label: { en: 'Same skill from your mistakes · 3 min', tr: 'Hatalarındaki beceri · 3 dk' }, obs: { drill: { from: adv.from, tpl: adv.tpl, n: 3 }, minutes: 3 } });
  if (dueC) cand.push({ id: 'cards', min: 5, label: { en: `Card reviews (${dueC} due)`, tr: `Kart tekrarı (${dueC} vadesi geldi)` }, route: '/okuma/study/all/all' });
  cand.push({ id: 'ob5', min: 5, label: { en: 'Order book · 5 min', tr: 'Emir defteri · 5 dk' }, obs: { fam: 'table', kind: 'orderbook', mode: 'recall', minutes: 5 } });
  if (dueV) cand.push({ id: 'clips', min: 5, label: { en: `Clip reviews (${dueV} due)`, tr: `Klip tekrarı (${dueV} vadesi geldi)` }, route: '/lab/review' });
  cand.push({ id: 'bayes', min: 5, label: { en: 'Bayes practice · 5 min', tr: 'Bayes alıştırması · 5 dk' }, route: '/bayes/practice' });
  cand.push({ id: 'sc5', min: 5, label: { en: 'Scene · 5 min', tr: 'Sahne · 5 dk' }, obs: { fam: 'scene', mode: 'recall', minutes: 5 } });
  const nc = nextCase(s);
  if (nc) cand.push({ id: 'case', min: 10, label: { en: `Case #${String(nc.no).padStart(2, '0')} · 10 min`, tr: `Vaka #${String(nc.no).padStart(2, '0')} · 10 dk` }, route: `/lab/case/${nc.id}` });
  cand.push({ id: 'gym', min: 10, label: { en: 'Observation Gym workout · 10 min', tr: 'Gözlem Salonu antrenmanı · 10 dk' }, route: '/gym' });
  cand.push({ id: 'studio', min: 15, label: { en: 'Art Studio painting · 15 min', tr: 'Sanat Atölyesi tablosu · 15 dk' }, route: '/studio' });
  cand.push({ id: 'fx5', min: 5, label: { en: 'FX quotes · 5 min', tr: 'Döviz kotasyonları · 5 dk' }, obs: { fam: 'table', kind: 'fx', mode: 'recall', minutes: 5 } });
  // take items in priority order while they fit; never exceed the time chosen
  const out = []; let left = minutes;
  for (const c of cand) if (c.min <= left) { out.push(c); left -= c.min; }
  return { items: out, used: minutes - left, minutes };
}
