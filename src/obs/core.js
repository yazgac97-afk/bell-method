// Observation engine — shared helpers: seeded random numbers, bilingual text, colours, difficulty.
// Everything the engine shows is generated from a seed, so an exercise can be rebuilt exactly
// (for answer review, the mistake notebook and revision sessions) without storing the picture.

export function rng(seed) {
  // mulberry32 — small, fast, reproducible
  let a = (seed >>> 0) || 1;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const r = {
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
    shuffle: (arr) => { const a2 = [...arr]; for (let i = a2.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a2[i], a2[j]] = [a2[j], a2[i]]; } return a2; },
    sample: (arr, n) => r.shuffle(arr).slice(0, n),
  };
  return r;
}

// bilingual text: every generated string is a pair, picked at render time
export const L = (en, tr) => ({ en, tr });
export const tx = (v, lang) => (v == null ? '' : typeof v === 'string' || typeof v === 'number' ? String(v) : v[lang] ?? v.en);

export const COLORS = {
  red: { hex: '#d64545', n: L('red', 'kırmızı') },
  orange: { hex: '#e8892b', n: L('orange', 'turuncu') },
  yellow: { hex: '#e3bf3a', n: L('yellow', 'sarı') },
  green: { hex: '#3f9a4f', n: L('green', 'yeşil') },
  teal: { hex: '#2a9d8f', n: L('teal', 'turkuaz') },
  blue: { hex: '#3a6fd8', n: L('blue', 'mavi') },
  navy: { hex: '#25407a', n: L('navy', 'lacivert') },
  purple: { hex: '#7a4fc2', n: L('purple', 'mor') },
  pink: { hex: '#e07aa6', n: L('pink', 'pembe') },
  brown: { hex: '#8a5a35', n: L('brown', 'kahverengi') },
  black: { hex: '#2b2b2b', n: L('black', 'siyah') },
  white: { hex: '#f2f2ee', n: L('white', 'beyaz') },
  grey: { hex: '#8d8f94', n: L('grey', 'gri') },
};
// colours that are easy to tell apart (low levels) and families of look-alikes (high levels)
export const EASY = ['red', 'yellow', 'green', 'blue', 'black', 'white', 'orange', 'purple'];
export const LOOKALIKE = [['blue', 'navy', 'teal', 'purple'], ['red', 'orange', 'pink', 'brown'], ['grey', 'white', 'black', 'navy'], ['green', 'teal', 'yellow', 'brown']];
export const ALLC = Object.keys(COLORS);
export const cname = (c) => COLORS[c].n;

// 20 genuine difficulty levels. Each parameter changes the task itself, never the image quality.
export function levelParams(level) {
  const lv = Math.max(1, Math.min(20, level | 0));
  const t = (lv - 1) / 19; // 0..1
  return {
    level: lv,
    objects: Math.round(6 + t * 30), // objects in a scene
    rows: Math.round(4 + t * 12), // table rows
    cols: lv < 5 ? 3 : lv < 9 ? 4 : lv < 13 ? 5 : 6, // table columns (where the kind allows)
    questions: Math.round(4 + t * 6),
    observe: [60, 60, 50, 45, 45, 40, 35, 30, 30, 30, 25, 25, 20, 20, 20, 15, 15, 15, 10, 10][lv - 1], // default seconds
    lookalike: lv >= 9, // similar colours / names appear
    small: lv >= 5, // small objects mixed in
    changes: Math.min(6, 1 + Math.floor(lv / 4)), // differences in comparison exercises
    subtle: lv >= 13, // subtle changes (shade, rotation, one digit)
    distract: lv >= 13, // an interference task between observation and recall
    decimals: lv < 7 ? 0 : lv < 13 ? 2 : 4, // precision in numeric tables
    anomalies: lv >= 9,
    multistep: lv >= 11,
  };
}

export function colorPool(r, p, n) {
  if (!p.lookalike) return r.sample(EASY, Math.min(n, EASY.length));
  const fam = r.pick(LOOKALIKE);
  const rest = r.sample(ALLC.filter((c) => !fam.includes(c)), Math.max(0, n - fam.length));
  return r.shuffle([...fam, ...rest]).slice(0, n);
}

// distractor choices for a colour question: look-alikes first at higher levels
export function colorChoices(r, correct, p, k = 4) {
  let pool = ALLC.filter((c) => c !== correct);
  if (p.lookalike) {
    const fam = LOOKALIKE.find((f) => f.includes(correct));
    if (fam) pool = [...fam.filter((c) => c !== correct), ...r.shuffle(pool.filter((c) => !fam.includes(c)))];
  } else pool = r.shuffle(pool);
  return r.shuffle([correct, ...pool.slice(0, k - 1)]);
}

export const fmtNum = (v, dp = 0) => (dp ? Number(v).toFixed(dp) : String(Math.round(v)));
