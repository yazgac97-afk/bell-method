// Content inventory for Sherlock Gym — counts every collection from the real data (nothing hard-coded)
// and checks the links between them (clip → card, card → book/topic, question → answer, programme → notes).
// Usage: node tools/inventory.mjs            → report, exit code 1 if a link is broken
//        node tools/inventory.mjs --json     → the same as JSON
import fs from 'node:fs';
import { CARDS, QUIZ, SCEN } from '../src/okuma_data.js';
import { BOOKS, TOPICS } from '../src/okuma.js';
import { CLIPS } from '../src/videos.js';
import { CASES as LAB_CASES } from '../src/lab.js';
import { MODULES } from '../src/modules/index.js';
import { SCENE_KINDS } from '../src/obs/scene.js';
import { TABLE_KINDS } from '../src/obs/tables.js';
import { gazeClips, nlpClips } from '../src/gaze.js';

const src = (p) => fs.readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8');
// JSX screens cannot be imported in node; read their constant tables from the source text
const gymSrc = src('screens/Gym.jsx');
const games = [...gymSrc.matchAll(/\{ id: '([a-z]+)', cat: '([a-z]+)', name: (?:'([^']+)'|"([^"]+)")/g)].map((m) => ({ id: m[1], name: m[3] || m[4] }));
const famStart = gymSrc.indexOf('export const FAMILIES');
const famBlock = gymSrc.slice(famStart, gymSrc.indexOf('];', famStart));
const families = [...famBlock.matchAll(/\['([a-z]+)', '([^']+)', \[([^\]]*)\]\]/g)].map((m) => ({ id: m[1], name: m[2], games: m[3].split(',').map((x) => x.trim().replace(/'/g, '')).filter(Boolean) }));
const bayesSrc = src('screens/Bayes.jsx');
const lesStart = bayesSrc.indexOf('const LESSONS');
const lessons = [...bayesSrc.slice(lesStart, bayesSrc.indexOf('];', lesStart)).matchAll(/^\s*\{ id: '([^']+)'/gm)].map((m) => m[1]);

const problems = [];
const cardIds = new Set(CARDS.map((c) => c.id));
if (cardIds.size !== CARDS.length) problems.push(`duplicate card ids: ${CARDS.length - cardIds.size}`);
const qIds = new Set([...QUIZ, ...SCEN].map((q) => q.id));
if (qIds.size !== QUIZ.length + SCEN.length) problems.push(`duplicate question ids: ${QUIZ.length + SCEN.length - qIds.size}`);
const topicIds = new Set(TOPICS.map((t) => t[0]));
const byBook = {};
for (const c of CARDS) {
  byBook[c.book] = (byBook[c.book] || 0) + 1;
  if (!BOOKS[c.book]) problems.push(`card ${c.id}: unknown book ${c.book}`);
  if (!topicIds.has(c.topic)) problems.push(`card ${c.id}: unknown topic ${c.topic}`);
}
for (const q of [...QUIZ, ...SCEN]) {
  if (!BOOKS[q.book]) problems.push(`question ${q.id}: unknown book ${q.book}`);
  if (!Array.isArray(q.opts) || q.a == null || q.a < 0 || q.a >= q.opts.length) problems.push(`question ${q.id}: answer index out of range`);
}
let clipLinks = 0;
const seenClip = new Set();
for (const c of CLIPS) {
  const key = `${c.k}:${c.p}`;
  if (seenClip.has(key)) problems.push(`duplicate clip ${c.k}`);
  seenClip.add(key);
  for (const id of c.c || []) { clipLinks++; if (!cardIds.has(id)) problems.push(`clip ${c.k}: links to missing card ${id}`); }
}
const cardsWithClip = new Set(CLIPS.flatMap((c) => c.c || []));
const ekmanCards = CARDS.filter((c) => c.book === 'ekman').map((c) => c.id);
const days = MODULES.flatMap((m) => m.days.map((d) => ({ w: m.week, ...d })));
for (const d of days) {
  if (!d.painting || !d.painting.file) problems.push(`week ${d.w} day ${d.n}: no painting file`);
  if (!d.notes || !(d.notes.points || []).length) problems.push(`week ${d.w} day ${d.n}: no museum notes`);
}
const gamesNotInFamily = games.filter((g) => !families.some((f) => f.games.includes(g.id)));
if (gamesNotInFamily.length) problems.push(`games without a family: ${gamesNotInFamily.map((g) => g.id).join(', ')}`);

export const inventory = {
  programme: { weeks: MODULES.length, days: days.length, paintings: new Set(days.map((d) => d.painting.file)).size, tests: days.filter((d) => d.special && d.special.type === 'test').map((d) => `w${d.w}d${d.n}:${d.special.kind}`), studioWorks: days.filter((d) => d.painting && d.notes).length },
  observationLab: { scenes: SCENE_KINDS.length, tables: TABLE_KINDS.length },
  gym: { families: families.length, games: games.length, gamesInFamilies: new Set(families.flatMap((f) => f.games)).size },
  sherlockCases: LAB_CASES.length,
  bayesLessons: lessons.length,
  topics: TOPICS.length,
  cards: CARDS.length, cardsByBook: byBook,
  questions: QUIZ.length + SCEN.length, quiz: QUIZ.length, scenarioQuestions: SCEN.length,
  clips: CLIPS.length, clipCardLinks: clipLinks, cardsWithAClip: cardsWithClip.size, gazeClips: gazeClips().length, nlpClips: nlpClips().length,
  ekman: { cards: ekmanCards.length, cardsLinkedToClips: ekmanCards.filter((id) => cardsWithClip.has(id)).length },
  problems,
};

if (process.argv[1] && process.argv[1].endsWith('inventory.mjs')) {
  if (process.argv.includes('--json')) console.log(JSON.stringify(inventory, null, 1));
  else {
    for (const [k, v] of Object.entries(inventory)) if (k !== 'problems') console.log(`${k}: ${JSON.stringify(v)}`);
    console.log(problems.length ? `PROBLEMS (${problems.length}):\n  ${problems.slice(0, 40).join('\n  ')}` : 'no broken links');
  }
  process.exitCode = problems.length ? 1 : 0;
}
