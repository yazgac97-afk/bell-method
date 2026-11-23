// 10.0 question engine: one structured model for every question in the app, layered
// explanations, reasoning-error classification and spaced review of mistakes.
//
// Structured question (all optional except id, question, format):
// { id, module, topic, skill, difficulty 1-5, context, question, evidence[], format: 'mcq'|'open'|'numeric',
//   options: [{ t, ok, why, err }], expected, alternatives[], explanation: { short, principle, misconception,
//   remember, detail }, followUp: { q, a }, rubric: [{ k, label }], source: { ref, cards[] }, origin }
import { getState, update } from '../store.js';
import { LINKS } from './links.js';
import { REWRITES as RW1 } from './rewrites.js';
import { RW2 } from './rewrites2.js';
import { RW3 } from './rewrites3.js';
import { RW4 } from './rewrites4.js';
// RW3 only rebalances option wording/length; it is merged field-by-field over the earlier rewrite.
const REWRITES = { ...RW2, ...RW1 };
for (const R of [RW3, RW4]) for (const [id, r] of Object.entries(R)) REWRITES[id] = { ...(REWRITES[id] || {}), ...r };

// ---- reasoning-error categories (wrong-answer feedback) ----
export const ERR = {
  recall: { l: 'Did not know the fact', fix: 'Re-read the source card, then answer it again tomorrow.' },
  overgeneralization: { l: 'One cue, big conclusion', fix: 'A single behaviour rarely means one thing. Look for a cluster and the context.' },
  context: { l: 'Ignored the context', fix: 'Ask first: cold? tired? culture? baseline? Then interpret.' },
  'base-rate': { l: 'Ignored the base rate', fix: 'Start from how common the thing is before the clue (the prior).' },
  'fact-vs-interpretation': { l: 'Treated an interpretation as a fact', fix: 'Separate what you saw from what you concluded.' },
  certainty: { l: 'Too certain', fix: 'Behaviour is evidence, not proof. Prefer “may”, “suggests”, “check by…”.' },
  misread: { l: 'Misread the question', fix: 'Read the question once more and underline what it actually asks.' },
  confusion: { l: 'Confused two similar ideas', fix: 'Compare the two side by side and note the one feature that separates them.' },
};
const ABSOLUTE = /\b(kesinlikle|her zaman|asla|mutlaka|kesin|hiçbir zaman|definitely|always|never|proves)\b/i;

// deterministic per-attempt shuffle: removes the answer-position bias of the original bank
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export function orderFor(id, n, attempt = 0) {
  let x = hash(id + ':' + attempt) || 1;
  const o = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; x >>>= 0; const j = x % (i + 1); [o[i], o[j]] = [o[j], o[i]]; }
  return o;
}

const SKILL = { temel: 'foundations', yuz: 'face', goz: 'eyes', el: 'hands', kol: 'arms', bacak: 'legs', bolge: 'space', kume: 'clusters', yalan: 'deception', flort: 'attraction' };

/** Five difficulty levels shared by book items, generated items and the picker. */
export const LEVELS = [
  { n: 1, l: 'Recall', d: 'Remember a fact or a term from the book.' },
  { n: 2, l: 'Concept', d: 'Explain what a cue or idea means.' },
  { n: 3, l: 'Apply', d: 'Read one situation with the book’s rule.' },
  { n: 4, l: 'Judge', d: 'Weigh context or rule out an over-confident reading.' },
  { n: 5, l: 'Expert', d: 'Several cues, context and a caution at once.' },
];
const words = (s) => (s || '').trim().split(/\s+/).filter(Boolean).length;
/** Transparent heuristic: stand-alone recall < concept < one-cue scene < scene that needs judgement. */
export function levelOf(q, rw = {}, opts = q.opts, a = q.a) {
  if (!(rw.scene || q.scene)) return words(rw.q || q.q) <= 10 && words(opts[a]) <= 4 ? 1 : 2;
  const errs = Object.values(rw.err || {});
  let n = 3;
  if (errs.includes('context') || errs.includes('certainty')) n++;
  if (rw.caution) n++;
  if (words(rw.scene || q.scene) > 22) n++; // longer scenes carry more cues to weigh
  return Math.min(5, n);
}

/** Book question (okuma_data QUIZ / SCEN) -> structured question, with authored rewrites applied. */
export function fromBook(q) {
  const rw = REWRITES[q.id] || {};
  const opts = rw.opts || q.opts;
  const a = rw.a != null ? rw.a : q.a;
  const wrong = rw.wrong || q.wrong || {};
  return {
    id: q.id,
    module: 'book:' + q.book,
    topic: q.topic,
    skill: SKILL[q.topic] || q.topic,
    difficulty: rw.difficulty || q.difficulty || levelOf(q, rw, opts, a),
    context: rw.scene || q.scene || null,
    question: rw.q || q.q,
    format: 'mcq',
    options: opts.map((t, i) => ({ t, ok: i === a, why: wrong[i] || null, err: (rw.err || {})[i] || null })),
    explanation: {
      short: rw.why || q.why,
      principle: rw.principle || null,
      misconception: rw.mis || null,
      remember: rw.remember || q.remember || null,
      caution: rw.caution || null,
    },
    followUp: rw.follow || null,
    source: { ref: q.src, cards: q.cardIds || LINKS[q.id] || [] },
    origin: q.origin || (rw.q || rw.opts ? 'rewritten' : 'book'),
    rewritten: !!(rw.opts || rw.wrong || rw.q),
  };
}

/** Category for a wrong pick: authored tag first, then transparent heuristics. */
export function classify(sq, pickIdx) {
  const o = sq.options[pickIdx];
  if (!o || o.ok) return null;
  if (o.err) return o.err;
  if (ABSOLUTE.test(o.t)) return 'certainty';
  if (sq.context) return 'context';
  return 'recall';
}

// ---- review scheduling (Leitner boxes) ----
const GAP = [1, 3, 7, 16, 35];
const day = (d = 0) => { const t = new Date(); t.setHours(12, 0, 0, 0); t.setDate(t.getDate() + d); return t.toISOString().slice(0, 10); };
export function qa(s) { return s.qa || { log: [], rev: {}, ai: {}, gen: [] }; }

export function record(sq, { pick, ok, cat, conf, attempt }) {
  update((st) => {
    const q = (st.qa = st.qa || { log: [], rev: {}, ai: {}, gen: [] });
    q.log = [...(q.log || []), { id: sq.id, t: new Date().toISOString(), ok, cat: cat || null, conf: conf ?? null, pick: sq.options[pick] ? sq.options[pick].t : null, attempt: attempt || 0 }].slice(-4000);
    q.rev = q.rev || {};
    const r = q.rev[sq.id];
    if (!ok && !attempt) q.rev[sq.id] = { box: 0, due: day(1), cat: cat || null, n: ((r && r.n) || 0) + 1 };
    else if (ok && r && !attempt) {
      const box = Math.min(GAP.length - 1, r.box + 1);
      if (r.box >= GAP.length - 1) delete q.rev[sq.id]; else q.rev[sq.id] = { ...r, box, due: day(GAP[box]) };
    }
  });
}
export function saveForReview(sq) {
  update((st) => {
    const q = (st.qa = st.qa || { log: [], rev: {}, ai: {}, gen: [] });
    q.rev = q.rev || {};
    if (!q.rev[sq.id]) q.rev[sq.id] = { box: 0, due: day(1), cat: null, n: 0, saved: true };
  });
}
export function dueIds(s) {
  const r = qa(s).rev || {};
  const today = day(0);
  return Object.entries(r).filter(([, v]) => v.due <= today).map(([k]) => k);
}
export function errStats(s) {
  const c = {};
  for (const x of qa(s).log || []) if (!x.ok && x.cat && !x.attempt) c[x.cat] = (c[x.cat] || 0) + 1;
  return Object.entries(c).sort((a, b) => b[1] - a[1]);
}
export { getState };
