// "Reading people" module: book-based cards with spaced repetition, tests and scenarios.
import { update } from './store.js';
import { CARDS, QUIZ, SCEN } from './okuma_data.js';

export { CARDS, QUIZ, SCEN };

export const BOOKS = {
  pease: { name: 'Pease · Beden Dili', short: 'Pease' },
  etkili: { name: 'Etkili Beden Dili', short: 'Etkili' },
  '6mx': { name: 'Hughes · Six-Minute X-Ray', short: 'Hughes' },
  nlp: { name: 'NLP göz hareketleri', short: 'NLP' },
  pb: { name: "DiCarlo · Pandora's Box", short: 'DiCarlo' },
  ekman: { name: 'Paul Ekman · Yüz, duygu ve yalan', short: 'Ekman' },
};

// display order + Turkish titles (content is Turkish)
export const TOPICS = [
  ['temel', 'Temel ilkeler', '◎', 'Baz çizgisi, kümeler, bağlam ve uyum'],
  ['yuz', 'Yüz ve mimikler', '☺', 'İfadeler, mikro ifadeler, kaşlar'],
  ['dudak', 'Dudaklar ve gülümseme', '◡', 'Dudak hareketleri, ağız, gülümseme türleri'],
  ['gozler', 'Gözler ve bakış', '◉', 'Göz teması, bakış türleri, göz kırpma'],
  ['nlp', 'NLP göz hareketleri', '↗', 'Göz erişim ipuçları, göz evi, GHT ve bilimsel durumu'],
  ['bas', 'Baş ve boyun', '⌒', 'Baş eğme, sallama, boyun'],
  ['eller', 'Eller ve avuçlar', '✋', 'Avuçlar, el hareketleri, parmaklar'],
  ['yuze-el', 'Eli yüze götürme', '☝', 'Ağız, burun, göz, kulak, boyun dokunuşları'],
  ['kollar', 'Kollar ve engeller', '⨯', 'Kol kavuşturma ve kol bariyerleri'],
  ['bacak', 'Bacaklar ve ayaklar', '⫽', 'Bacak bacak üstüne, ayak yönü'],
  ['durus', 'Duruş ve statü', '▮', 'Beden yönü, eğilme, yaslanma, statü'],
  ['bolge', 'Bölgeler ve mesafe', '◌', 'Kişisel alan, sahiplenme'],
  ['oturma', 'Masa ve oturma', '⊓', 'Oturma düzeni, iktidar oyunları'],
  ['ayna', 'Ayna ve uyum', '⇋', 'Taklit, uyum kurma'],
  ['flort', 'Flört ve ilgi', '♡', 'İlgi ve kur işaretleri'],
  ['nesneler', 'Nesneler ve eşyalar', '◐', 'Sigara, gözlük, eşyalar'],
  ['duygu', 'Duygular', '♒', 'Duyguların deneyimi, tetikleyicileri ve yönetimi (Ekman)'],
  ['yalan', 'Yalan ve stres', '⚠', 'Aldatma, stres ve rahatsızlık işaretleri'],
  ['dil', 'Sözler ve dil', '❝', 'Kelimeler, zamirler, sıfatlar, ses'],
  ['ihtiyac', 'İhtiyaç ve karar haritası', '⌘', 'Motivasyon ve karar verme'],
  ['profil', 'Profilleme', '⊞', 'Kontrol odağı, duyusal tercih, çeyrek, pusula'],
  ['elicit', 'Bilgi alma', '?', 'Soru sormadan bilgi almak'],
];
// 11.0: English names for the 22 topics (the book content stays Turkish); used in English mode.
export const TOPIC_EN = {
  temel: ['Basic principles', 'Baseline, clusters, context and congruence'],
  yuz: ['Face and expressions', 'Expressions, micro-expressions, eyebrows'],
  dudak: ['Lips and smiles', 'Lip movements, mouth, kinds of smile'],
  gozler: ['Eyes and gaze', 'Eye contact, kinds of gaze, blinking'],
  nlp: ['NLP eye movements', 'Eye-accessing cues, eye home, the claim and its scientific status'],
  bas: ['Head and neck', 'Head tilts, nods, neck'],
  eller: ['Hands and palms', 'Palms, hand gestures, fingers'],
  'yuze-el': ['Hand to face', 'Touching the mouth, nose, eyes, ears, neck'],
  kollar: ['Arms and barriers', 'Crossed arms and arm barriers'],
  bacak: ['Legs and feet', 'Crossed legs, foot direction'],
  durus: ['Posture and status', 'Body orientation, leaning, status'],
  bolge: ['Zones and distance', 'Personal space, territory'],
  oturma: ['Table and seating', 'Seating arrangements, power plays'],
  ayna: ['Mirroring and rapport', 'Imitation, building rapport'],
  flort: ['Flirting and interest', 'Signals of interest and courtship'],
  nesneler: ['Objects and props', 'Cigarettes, glasses, belongings'],
  duygu: ['Emotions', 'Experiencing, triggering and managing emotions (Ekman)'],
  yalan: ['Lies and stress', 'Signs of deception, stress and discomfort'],
  dil: ['Words and language', 'Words, pronouns, adjectives, voice'],
  ihtiyac: ['Needs and decision map', 'Motivation and decision-making'],
  profil: ['Profiling', 'Locus of control, sensory preference, quadrant, compass'],
  elicit: ['Elicitation', 'Getting information without asking questions'],
};
let _lang = () => 'tr';
export function setTopicLang(f) { _lang = f; }
export const topicOf = (k) => {
  const t = TOPICS.find((x) => x[0] === k) || [k, k, '·', ''];
  const en = _lang() === 'en' && TOPIC_EN[k];
  return en ? [t[0], en[0], t[2], en[1]] : t;
};

const DAY = 864e5;
const INTERVALS = [0, 1, 2, 4, 8, 16, 35]; // days per box
const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };

export function ok(s) { return s.okuma || { srs: {}, tests: [] }; }
export function srsOf(s, id) { return ok(s).srs[id]; }
export const isLearned = (r) => r && r.b >= 3;

export function filterCards(scope, book) {
  let list = CARDS;
  if (book && book !== 'all') list = list.filter((c) => c.book === book);
  if (scope && scope !== 'all' && scope !== 'due') list = list.filter((c) => c.topic === scope);
  return list;
}
export function dueCards(s, list) {
  const t = Date.now();
  return list.filter((c) => { const r = srsOf(s, c.id); return r && r.due <= t; });
}
export function newCards(s, list) { return list.filter((c) => !srsOf(s, c.id)); }

// queue: due first, then up to `fresh` new cards, shuffled lightly
export function buildQueue(s, list, fresh = 12) {
  const due = dueCards(s, list).sort((a, b) => srsOf(s, a.id).due - srsOf(s, b.id).due);
  const nw = newCards(s, list).slice(0, Math.max(0, fresh));
  return [...due, ...nw];
}

// rating: 0 = didn't know, 1 = hard, 2 = knew it
export function rate(id, rating) {
  update((s) => {
    s.okuma = s.okuma || { srs: {}, tests: [] };
    const r = s.okuma.srs[id] || { b: 0, n: 0 };
    let b = r.b;
    if (rating === 0) b = 1; else if (rating === 1) b = Math.max(1, b); else b = Math.min(INTERVALS.length - 1, b + 1);
    const days = rating === 0 ? 0 : rating === 1 ? 1 : INTERVALS[b];
    s.okuma.srs[id] = { b, n: (r.n || 0) + 1, due: rating === 0 ? Date.now() + 60e3 : today0() + days * DAY, last: Date.now() };
  });
}

export function saveTest(scope, mode, right, n, wrongIds) {
  update((s) => {
    s.okuma = s.okuma || { srs: {}, tests: [] };
    s.okuma.tests = [...(s.okuma.tests || []), { t: new Date().toISOString(), scope, mode, right, n, wrong: wrongIds }].slice(-300);
  });
}

export function topicStats(s, topic, book) {
  const list = filterCards(topic, book);
  const learned = list.filter((c) => isLearned(srsOf(s, c.id))).length;
  const seen = list.filter((c) => srsOf(s, c.id)).length;
  const due = dueCards(s, list).length;
  return { total: list.length, learned, seen, due };
}

export function okumaXP(s) {
  const o = ok(s);
  const learned = Object.values(o.srs).filter(isLearned).length;
  const right = (o.tests || []).reduce((a, t) => a + t.right, 0);
  return { learned, right, xp: learned * 2 + right * 2 };
}

export function shuffle(a) { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; }
