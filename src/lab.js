// "Saha" (field lab): live clip reading, case files, skill tree and analytics with spaced repetition.
// Everything runs on the real-person clips in videos.js and the book cards in okuma.js.
import { update } from './store.js';
import { CLIPS } from './videos.js';
import { CARDS, isLearned, srsOf, topicOf, shuffle } from './okuma.js';

const DAY = 864e5;
const BOX = [0, 1, 2, 4, 8, 16, 35];
const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };

export const lab = (s) => s.lab || { log: [], srs: {}, cases: {}, best: 0 };

// ---------- skill tree ----------
export const BRANCHES = [
  { id: 'yuz', name: 'Face reading', ic: '☺', topics: ['yuz', 'duygu', 'dudak', 'gozler', 'nlp'], blurb: 'Expressions, micro-expressions, gaze' },
  { id: 'beden', name: 'Body language', ic: '✋', topics: ['eller', 'yuze-el', 'bas', 'kollar', 'bacak'], blurb: 'Hands, arms, legs, head' },
  { id: 'statu', name: 'Status and space', ic: '♜', topics: ['durus', 'bolge', 'oturma', 'nesneler'], blurb: 'Posture, distance, table, objects' },
  { id: 'stres', name: 'Lies and stress', ic: '⚠', topics: ['temel', 'yalan', 'dil'], blurb: 'Baseline, deviations, words' },
  { id: 'cekim', name: 'Attraction and rapport', ic: '♡', topics: ['flort', 'ayna'], blurb: 'Interest, courtship, mirroring' },
  { id: 'etki', name: 'Profile and influence', ic: '⌘', topics: ['profil', 'ihtiyac', 'elicit'], blurb: 'Needs, profile, elicitation' },
];
export const branchOfTopic = (t) => BRANCHES.find((b) => b.topics.includes(t)) || BRANCHES[1];
export const TIERS = [[0, 'Novice'], [20, 'Apprentice'], [45, 'Journeyman'], [70, 'Expert'], [90, 'Master']];
export const tierOf = (m) => { let i = 0; while (i + 1 < TIERS.length && m >= TIERS[i + 1][0]) i++; return { i, name: TIERS[i][1], next: TIERS[i + 1] ? TIERS[i + 1][0] : null }; };

// every answered clip: the lab log plus the older video-test log
export function answers(s) {
  const a = (lab(s).log || []).map((r) => ({ t: r.t, k: r.k, ok: r.ok, ms: r.ms }));
  const b = ((s.videoTest || {}).log || []).map((r) => ({ t: r.t, k: r.k, ok: !!r.right }));
  return [...b, ...a];
}
const CLIP_T = Object.fromEntries(CLIPS.map((c) => [c.k, c.t]));

export function topicPerf(s) {
  const out = {};
  for (const r of answers(s)) {
    const t = CLIP_T[r.k]; if (!t) continue;
    const o = out[t] || (out[t] = { n: 0, r: 0, ms: 0, msn: 0 });
    o.n++; if (r.ok) o.r++; if (r.ms) { o.ms += r.ms; o.msn++; }
  }
  return out;
}

// mastery 0..100 for one topic: half card knowledge, half clip reading accuracy (shrunk toward 0 while n is small)
export function topicMastery(s, t, perf = topicPerf(s)) {
  const cards = CARDS.filter((c) => c.topic === t);
  const cardPart = cards.length ? cards.filter((c) => isLearned(srsOf(s, c.id))).length / cards.length : 0;
  const p = perf[t];
  const hasClips = CLIPS.some((c) => c.t === t);
  const clipPart = p ? ((p.r + 0.5) / (p.n + 1)) * Math.min(1, p.n / 8) : 0;
  const m = hasClips ? (cards.length ? 0.45 * cardPart + 0.55 * clipPart : clipPart) : cardPart;
  return Math.round(m * 100);
}

// explicit, checkable mastery criteria for one topic (shown on the skill tree)
export const CRITERIA = { cards: 0.8, minN: 10, last: 10, acc: 0.8, fresh: 14 };
export function topicCriteria(s, t, now = Date.now()) {
  const cards = CARDS.filter((c) => c.topic === t);
  const learned = cards.filter((c) => isLearned(srsOf(s, c.id))).length;
  const rows = answers(s).filter((r) => CLIP_T[r.k] === t).sort((a, b) => (a.t < b.t ? -1 : 1));
  const hasClips = CLIPS.some((c) => c.t === t);
  const last = rows.slice(-CRITERIA.last);
  const acc = last.length ? last.filter((r) => r.ok).length / last.length : 0;
  const lastT = rows.length ? new Date(rows[rows.length - 1].t).getTime() : 0;
  const days = lastT ? Math.floor((now - lastT) / 86400000) : null;
  const out = [];
  if (cards.length) out.push({ id: 'cards', label: `Book cards learned ≥ ${CRITERIA.cards * 100}%`, val: `${learned}/${cards.length}`, ok: learned / cards.length >= CRITERIA.cards });
  if (hasClips) {
    out.push({ id: 'n', label: `At least ${CRITERIA.minN} clip answers`, val: String(rows.length), ok: rows.length >= CRITERIA.minN });
    out.push({ id: 'acc', label: `Hits in the last ${CRITERIA.last} answers ≥ ${CRITERIA.acc * 100}%`, val: last.length ? `${Math.round(acc * 100)}%` : '—', ok: last.length >= CRITERIA.last && acc >= CRITERIA.acc });
    out.push({ id: 'fresh', label: `Practised within the last ${CRITERIA.fresh} days`, val: days == null ? '—' : `${days} days ago`, ok: days != null && days <= CRITERIA.fresh });
  }
  return { list: out, mastered: out.length > 0 && out.every((c) => c.ok), met: out.filter((c) => c.ok).length };
}

export function branchMastery(s, perf = topicPerf(s)) {
  return BRANCHES.map((b) => {
    const ms = b.topics.map((t) => topicMastery(s, t, perf));
    return { ...b, m: Math.round(ms.reduce((a, x) => a + x, 0) / ms.length), nodes: b.topics.map((t, i) => ({ t, m: ms[i], name: topicOf(t)[1], ic: topicOf(t)[2], open: i === 0 || ms[i - 1] >= 20 || ms[i] > 0 })) };
  });
}

// ---------- spaced repetition for clips ----------
export function logAnswer(k, ok, ms, mode) {
  update((s) => {
    s.lab = { ...lab(s) };
    s.lab.log = [...(s.lab.log || []), { t: new Date().toISOString(), k, ok, ms: ms || 0, mode }].slice(-3000);
    const r = (s.lab.srs || {})[k] || { b: 0, n: 0 };
    const b = ok ? Math.min(BOX.length - 1, r.b + 1) : 1;
    s.lab.srs = { ...(s.lab.srs || {}), [k]: { b, n: r.n + 1, due: ok ? today0() + BOX[b] * DAY : Date.now() + 10 * 60e3 } };
  });
}
export const dueClips = (s) => { const now = Date.now(), srs = lab(s).srs || {}; return CLIPS.filter((c) => srs[c.k] && srs[c.k].due <= now); };

export function weakTopics(s, n = 5) {
  const perf = topicPerf(s);
  const topics = [...new Set(CLIPS.map((c) => c.t))];
  return topics.map((t) => ({ t, m: topicMastery(s, t, perf), p: perf[t] }))
    .sort((a, b) => (a.p ? 0 : 1) - (b.p ? 0 : 1) || a.m - b.m).slice(0, n);
}

// smart review queue: due clips, then unseen/weak-topic clips
export function reviewQueue(s, n = 12, topic) {
  const srs = lab(s).srs || {};
  const pool = topic ? CLIPS.filter((c) => c.t === topic) : CLIPS;
  const due = shuffle(pool.filter((c) => srs[c.k] && srs[c.k].due <= Date.now()));
  const weak = topic ? [topic] : weakTopics(s, 4).map((w) => w.t);
  const fresh = shuffle(pool.filter((c) => !srs[c.k] && weak.includes(c.t)));
  const rest = shuffle(pool.filter((c) => !due.includes(c) && !fresh.includes(c)));
  return [...due, ...fresh, ...rest].slice(0, n);
}

// four answer options: same-topic look-alikes first, then others
export function optionsFor(c, n = 4) {
  const same = shuffle(CLIPS.filter((x) => x.t === c.t && x.n !== c.n));
  const other = shuffle(CLIPS.filter((x) => x.t !== c.t && x.n !== c.n));
  const opts = [];
  for (const x of [...same.slice(0, 2), ...other]) { if (opts.length >= n - 1) break; if (!opts.some((o) => o.n === x.n)) opts.push(x); }
  return shuffle([c, ...opts]);
}

export function saveBest(score) { update((s) => { s.lab = { ...lab(s) }; if (score > (s.lab.best || 0)) s.lab.best = score; s.lab.runs = (s.lab.runs || 0) + 1; }); }

// ---------- case files ----------
export const VERDICTS = {
  stres: 'Stres altında — bir şey saklıyor',
  ilgi: 'İlgi ve çekim duyuyor',
  statu: 'Statü kuruyor, alanı sahipleniyor',
  savunma: 'Savunmada, kendini kapatıyor',
  duygu: 'Yoğun bir duygu yaşıyor',
  etki: 'Karşısındakini okuyup yönlendiriyor',
};
const THEME_TOPICS = {
  stres: ['yuze-el', 'yalan', 'temel'],
  ilgi: ['flort', 'dudak', 'ayna'],
  statu: ['durus', 'oturma', 'bolge'],
  savunma: ['kollar', 'bacak'],
  duygu: ['yuz', 'duygu', 'gozler'],
  etki: ['profil', 'elicit', 'ihtiyac', 'nlp'],
};
export const CASES = [
  { id: 'c01', theme: 'stres', title: 'Sessiz Garson', place: 'Beyoğlu, bir meyhane — 23:40', brief: 'Kasadan 3.000 TL eksik çıktı. Vardiyadaki garson sorulara kısa cevaplar veriyor. Patron, onun rahat mı yoksa gergin mi olduğunu bilmek istiyor.' },
  { id: 'c02', theme: 'ilgi', title: 'İlk Buluşma', place: 'Karaköy, rıhtımda bir kafe — 20:15', brief: 'Arkadaşın, karşısındakinin gerçekten ilgilenip ilgilenmediğini çözemiyor. Masadan gelen görüntüleri incele.' },
  { id: 'c03', theme: 'statu', title: 'Yönetim Kurulu', place: 'Levent, 28. kat toplantı odası — 09:00', brief: 'Yeni ortak ilk toplantısında. Odadaki dengeyi değiştirmeye mi geldi, yoksa uyum mu arıyor?' },
  { id: 'c04', theme: 'savunma', title: 'Pazarlık Masası', place: 'Maslak, bir ofis — 15:30', brief: 'Karşı taraf fiyat teklifini dinledi. Sözle "düşünürüz" diyor; bedeni ne diyor?' },
  { id: 'c05', theme: 'duygu', title: 'Hastane Koridoru', place: 'Şişli, bekleme salonu — 04:10', brief: 'Bir ziyaretçi doktordan haber bekliyor. Yüzü, söylemediklerini ele veriyor mu?' },
  { id: 'c06', theme: 'etki', title: 'Satış Görüşmesi', place: 'Nişantaşı, bir showroom — 17:00', brief: 'Satış danışmanı müşteriyle konuşuyor. Sadece ürün mü anlatıyor, yoksa müşteriyi mi okuyor?' },
  { id: 'c07', theme: 'stres', title: 'Sorgu Odası', place: 'Emniyet, 2 numaralı oda — 11:20', brief: 'Tanık olay gecesini üçüncü kez anlatıyor. Baz çizgisinden ne zaman sapıyor?' },
  { id: 'c08', theme: 'ilgi', title: 'Kokteyl Partisi', place: 'Bebek, yalı terası — 22:00', brief: 'İki misafir uzun süredir aynı köşede konuşuyor. Bu sadece nezaket mi?' },
  { id: 'c09', theme: 'statu', title: 'Yeni Müdür', place: 'Ataşehir, açık ofis — 10:30', brief: 'Departmana yeni bir müdür geldi. İlk gününde ekibe nasıl bir mesaj veriyor?' },
  { id: 'c10', theme: 'savunma', title: 'Aile Yemeği', place: 'Kadıköy, bir ev — 19:45', brief: 'Konu evlilik planlarına gelince masadaki biri sessizleşti. Ne hissediyor?' },
  { id: 'c11', theme: 'duygu', title: 'Veda Konuşması', place: 'Galata, bir restoran — 21:30', brief: 'Emekli olan ortak veda konuşmasını dinliyor. Gülümsüyor ama gözleri başka bir şey söylüyor olabilir.' },
  { id: 'c12', theme: 'etki', title: 'Dolandırıcı', place: 'Sirkeci, bir otel lobisi — 13:00', brief: 'Bir "yatırım danışmanı" yaşlı bir çifte fırsat anlatıyor. Kim kimi okuyor?' },
].map((c, i) => ({ ...c, no: i + 1, verdict: VERDICTS[c.theme] }));

function seeded(str) { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return () => { h = (Math.imul(h, 1103515245) + 12345) >>> 0; return h / 4294967296; }; }

export function caseClips(cs, n = 4) {
  const rnd = seeded(cs.id);
  const topics = THEME_TOPICS[cs.theme];
  const pool = CLIPS.filter((c) => topics.includes(c.t));
  const out = [];
  const used = new Set();
  let guard = 0;
  while (out.length < Math.min(n, pool.length) && guard++ < 500) {
    const c = pool[Math.floor(rnd() * pool.length)];
    if (used.has(c.n)) continue;
    used.add(c.n); out.push(c);
  }
  return out;
}
export function verdictOptions(cs) {
  const rnd = seeded(cs.id + 'v');
  const others = Object.keys(VERDICTS).filter((k) => k !== cs.theme).sort(() => rnd() - 0.5).slice(0, 3);
  return [cs.theme, ...others].sort(() => rnd() - 0.5).map((k) => ({ k, label: VERDICTS[k] }));
}
export const caseRec = (s, id) => (lab(s).cases || {})[id];
export const caseOpen = (s, i) => i === 0 || (caseRec(s, CASES[i - 1].id) || {}).stars >= 1;
export function saveCase(id, stars, evidence, verdictOk, extra = {}) {
  update((s) => {
    s.lab = { ...lab(s) };
    const prev = (s.lab.cases || {})[id] || {};
    s.lab.cases = { ...(s.lab.cases || {}), [id]: { stars: Math.max(prev.stars || 0, stars), last: stars, ev: evidence, v: verdictOk, n: (prev.n || 0) + 1, t: new Date().toISOString(), ...extra, hist: [...(prev.hist || []), { t: new Date().toISOString(), stars, ...extra }].slice(-30) } };
  });
}
export const nextCase = (s) => CASES.find((c, i) => caseOpen(s, i) && !((caseRec(s, c.id) || {}).stars >= 1)) || CASES.find((c) => ((caseRec(s, c.id) || {}).stars || 0) < 3) || CASES[0];

// ---------- XP ----------
export function labXP(s) {
  const right = (lab(s).log || []).filter((r) => r.ok).length;
  const stars = Object.values(lab(s).cases || {}).reduce((a, c) => a + (c.stars || 0), 0);
  return { right, stars, xp: right * 3 + stars * 15 };
}

// ---------- daily series for analytics ----------
export function daily(s, days = 14) {
  const rows = answers(s);
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today0() - i * DAY);
    const iso = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const day = rows.filter((r) => {
      const x = new Date(r.t); return new Date(x.getTime() - x.getTimezoneOffset() * 60000).toISOString().slice(0, 10) === iso;
    });
    out.push({ iso, n: day.length, r: day.filter((r) => r.ok).length });
  }
  return out;
}
