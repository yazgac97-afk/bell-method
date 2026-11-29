// Procedural observation scenes with a ground-truth manifest.
// A scene is a list of objects with id, type, colour, position, size, rotation and visible attributes.
// The picture (ObsScene.jsx) is drawn from the manifest and every question and answer below is computed
// from the same manifest, so nothing is ever asked about an object that is not drawn.
import { rng, L, tx, COLORS, cname, levelParams, colorPool, colorChoices } from './core.js';

export const SCENE_KINDS = ['shelf', 'desk', 'street', 'office'];
export const SCENE_NAMES = {
  shelf: L('Bookcase & wall', 'Kitaplık ve duvar'),
  desk: L('Desk from above', 'Yukarıdan masa'),
  street: L('Street front', 'Sokak cephesi'),
  office: L('Open-plan office', 'Açık ofis'),
};

// object vocabulary: names and base sizes (scene units; a scene is 1600 × 1000)
export const OBJ = {
  book: { n: L('book', 'kitap'), w: 34, h: 120 },
  mug: { n: L('mug', 'kupa'), w: 72, h: 70 },
  vase: { n: L('vase', 'vazo'), w: 60, h: 112 },
  candle: { n: L('candle', 'mum'), w: 24, h: 100 },
  lamp: { n: L('lamp', 'lamba'), w: 82, h: 132 },
  plant: { n: L('potted plant', 'saksı bitkisi'), w: 84, h: 112 },
  bottle: { n: L('bottle', 'şişe'), w: 36, h: 122 },
  box: { n: L('box', 'kutu'), w: 92, h: 70 },
  ball: { n: L('ball', 'top'), w: 62, h: 62 },
  apple: { n: L('apple', 'elma'), w: 54, h: 56 },
  globe: { n: L('globe', 'küre'), w: 82, h: 112 },
  frame: { n: L('photo frame', 'fotoğraf çerçevesi'), w: 96, h: 80 },
  clock: { n: L('desk clock', 'masa saati'), w: 76, h: 76 },
  hat: { n: L('hat', 'şapka'), w: 112, h: 58 },
  // desk-only items (seen from above)
  pen: { n: L('pen', 'kalem'), w: 130, h: 18 },
  key: { n: L('key', 'anahtar'), w: 96, h: 36 },
  phone: { n: L('phone', 'telefon'), w: 64, h: 118 },
  glasses: { n: L('glasses', 'gözlük'), w: 110, h: 42 },
  notebook: { n: L('notebook', 'defter'), w: 150, h: 200 },
  coin: { n: L('coin', 'madeni para'), w: 40, h: 40 },
  scissors: { n: L('scissors', 'makas'), w: 110, h: 52 },
  cupd: { n: L('cup', 'fincan'), w: 80, h: 80 },
};
const SHELF_TYPES = ['book', 'mug', 'vase', 'candle', 'lamp', 'plant', 'bottle', 'box', 'ball', 'apple', 'globe', 'frame', 'clock', 'hat'];
const DESK_TYPES = ['pen', 'key', 'phone', 'glasses', 'notebook', 'coin', 'scissors', 'cupd', 'apple', 'clock', 'mug'];
const ON = (t) => OBJ[t].n;
const SHELF_N = [L('top', 'üst'), L('middle', 'orta'), L('bottom', 'alt')];
const DIRS = { 0: L('right', 'sağa'), 90: L('down', 'aşağıya'), 180: L('left', 'sola'), 270: L('up', 'yukarıya') };
const NAMES = ['Ada', 'Bora', 'Cem', 'Deniz', 'Ece', 'Ferit', 'Gül', 'Hakan', 'Irmak', 'Kaan', 'Lale', 'Mert', 'Nil', 'Oya', 'Pelin', 'Rüya', 'Selim', 'Tuna', 'Umut', 'Vera', 'Yusuf', 'Zeynep'];
const LOOKNAMES = [['Ece', 'Ebru', 'Eda', 'Esra'], ['Mert', 'Mete', 'Meltem', 'Mehmet'], ['Selin', 'Selim', 'Seren', 'Sena']];
const SHOPS = ['BAKERY', 'PHARMACY', 'BOOKS', 'CAFÉ', 'FLORIST', 'TAILOR', 'OPTICIAN', 'BARBER', 'BUTCHER', 'TOYS', 'HARDWARE', 'GROCER'];

// Turkish genitive with vowel harmony: Ada → Ada'nın, Cem → Cem'in, Umut → Umut'un
export function trGen(name) {
  const V = 'aıoueiöüAIOUEİÖÜ';
  const vs = [...name].filter((ch) => V.includes(ch));
  const last = (vs[vs.length - 1] || 'e').toLowerCase();
  const h = { a: 'ı', ı: 'ı', o: 'u', u: 'u', e: 'i', i: 'i', ö: 'ü', ü: 'ü' }[last] || 'i';
  return V.includes(name[name.length - 1]) ? `${name}'n${h}n` : `${name}'${h}n`;
}

const rectOf = (o) => ({ x: o.x - o.w / 2, y: o.y - o.h / 2, w: o.w, h: o.h });
export const rectsOf = (scene, ids) => ids.map((id) => scene.objects.find((o) => o.id === id)).filter(Boolean).map(rectOf);

// ---------------------------------------------------------------- generators
function shelfScene(r, p) {
  const objects = [];
  const W = 1600, H = 1000;
  const boards = [450, 710, 970];
  const n = Math.max(6, Math.min(30, p.objects));
  const cols = colorPool(r, p, p.lookalike ? 8 : 6);
  const types = r.sample(SHELF_TYPES, Math.min(SHELF_TYPES.length, 5 + Math.floor(p.level / 3)));
  let id = 0;
  for (let s = 0; s < 3; s++) {
    const count = Math.round(n / 3) + (s < n % 3 ? 1 : 0);
    // lay items out left → right with room to spare
    const items = [];
    for (let i = 0; i < count; i++) {
      const type = r.pick(types);
      const size = p.small && r.chance(0.3) ? 0.68 : r.chance(0.2) ? 1.18 : 1;
      items.push({ type, w: OBJ[type].w * size, h: OBJ[type].h * size, size });
    }
    const totalW = items.reduce((a, b) => a + b.w, 0);
    const span = 1340;
    const gap = Math.max(10, (span - totalW) / (count + 1));
    let x = 130 + gap;
    items.forEach((it, i) => {
      if (x + it.w > 1480) return; // never overflow the case
      const color = r.pick(cols);
      const o = { id: `o${id++}`, type: it.type, color, x: x + it.w / 2, y: boards[s] - 12 - it.h / 2, w: it.w, h: it.h, size: it.size, shelf: s, order: i, rot: 0 };
      if (it.type === 'book') o.color2 = r.pick(cols);
      if (it.type === 'clock') o.time = [r.int(1, 12), r.pick([0, 15, 30, 45])];
      if (it.type === 'candle') o.lit = r.chance(0.5);
      objects.push(o);
      x += it.w + gap;
    });
    // re-number order after possible overflow
    objects.filter((o) => o.shelf === s).forEach((o, i) => (o.order = i));
  }
  // wall: one wall clock and one or two pictures
  const wallClock = { id: `o${id++}`, type: 'wallclock', color: r.pick(['black', 'brown', 'white', 'navy']), x: r.int(300, 1300), y: 150, w: 130, h: 130, time: [r.int(1, 12), r.pick([0, 15, 30, 45, 5, 50])], wall: true };
  objects.push(wallClock);
  const pics = r.int(1, 2);
  for (let i = 0; i < pics; i++) {
    let px; let tries = 0;
    do { px = r.int(200, 1400); tries++; } while (tries < 20 && objects.some((o) => o.wall && Math.abs(o.x - px) < 260));
    objects.push({ id: `o${id++}`, type: 'picture', color: r.pick(cols), color2: r.pick(cols), x: px, y: 150, w: 180, h: 130, wall: true, motif: r.pick(['sun', 'boat', 'tree', 'house']) });
  }
  return { W, H, bg: { kind: 'shelf', boards }, objects };
}

function deskScene(r, p) {
  const W = 1600, H = 1000;
  const objects = [];
  const n = Math.max(5, Math.min(24, Math.round(p.objects * 0.7)));
  const cols = colorPool(r, p, p.lookalike ? 8 : 6);
  // fewer, larger objects at low levels; a denser grid as the level rises
  const gx = n <= 11 ? 4 : n <= 17 ? 5 : 6, gy = n <= 11 ? 3 : 4;
  const scale = n <= 11 ? 1.45 : n <= 17 ? 1.2 : 1;
  const cwid = 1440 / gx, chei = 860 / gy;
  const cells = r.sample([...Array(gx * gy).keys()], Math.min(n, gx * gy));
  let id = 0;
  cells.forEach((c) => {
    const cx = c % gx, cy = Math.floor(c / gx);
    const type = r.pick(DESK_TYPES);
    const fitK = Math.min(1, (cwid * 0.8) / (OBJ[type].w * scale), (chei * 0.8) / (OBJ[type].h * scale), (cwid * 0.8) / (OBJ[type].h * scale));
    const size = (p.small && r.chance(0.3) ? 0.7 : 1) * scale * fitK;
    const rot = ['pen', 'key', 'phone', 'scissors', 'glasses'].includes(type) ? r.pick([0, 90, 180, 270]) : 0;
    const vertical = rot === 90 || rot === 270;
    const w0 = OBJ[type].w * size, h0 = OBJ[type].h * size;
    const o = {
      id: `o${id++}`, type, color: r.pick(cols), size, rot,
      x: 80 + cwid * (cx + 0.5) + r.int(-18, 18), y: 70 + chei * (cy + 0.5) + r.int(-14, 14),
      w: vertical ? h0 : w0, h: vertical ? w0 : h0, w0, h0, gx: cx, gy: cy,
    };
    if (type === 'clock') o.time = [r.int(1, 12), r.pick([0, 15, 30, 45])];
    if (type === 'coin') o.value = r.pick([1, 5, 10, 25, 50]);
    if (type === 'notebook') o.label = String(r.int(1, 9));
    objects.push(o);
  });
  return { W, H, bg: { kind: 'desk', gx, gy }, objects };
}

function streetScene(r, p) {
  const W = 1600, H = 1000;
  const objects = [];
  const nb = Math.max(3, Math.min(8, 3 + Math.floor(p.level / 3)));
  const bw = 1500 / nb;
  const cols = colorPool(r, p, p.lookalike ? 8 : 7);
  const start = r.int(1, 60) * (r.chance(0.5) ? 1 : 2);
  const step = r.pick([1, 2]);
  let id = 0;
  const shops = r.sample(SHOPS, nb);
  for (let i = 0; i < nb; i++) {
    const hgt = r.int(380, 620);
    const b = {
      id: `o${id++}`, type: 'building', color: r.pick(['#c9b79c', '#b8c4cf', '#d6c7b4', '#a9b7a3', '#cfb2a6', '#bfb8d0']),
      door: r.pick(cols), num: start + i * step, windows: r.int(1, Math.min(9, 2 + Math.floor(p.level / 2))),
      x: 50 + bw * i + bw / 2, y: 820 - hgt / 2, w: bw - 14, h: hgt, idx: i,
      sign: r.chance(p.level < 5 ? 0.6 : 0.8) ? shops[i] : null, awning: r.chance(0.5) ? r.pick(cols) : null,
    };
    objects.push(b);
  }
  // cars parked in front of some buildings
  const nc = Math.max(1, Math.min(nb, Math.round(nb * (0.4 + r.next() * 0.5))));
  r.sample([...Array(nb).keys()], nc).forEach((i) => {
    objects.push({ id: `o${id++}`, type: 'car', color: r.pick(cols), x: 50 + bw * i + bw / 2, y: 900, w: Math.min(230, bw - 30), h: 92, at: i });
  });
  // street lamps and people silhouettes as distractors / count targets
  const lamps = r.int(1, 3);
  for (let k = 0; k < lamps; k++) objects.push({ id: `o${id++}`, type: 'streetlamp', color: 'black', x: 50 + bw * r.int(0, nb - 1) + (r.chance(0.5) ? 8 : bw - 8), y: 690, w: 30, h: 300 });
  const people = r.int(0, Math.min(6, 1 + Math.floor(p.level / 3)));
  for (let k = 0; k < people; k++) objects.push({ id: `o${id++}`, type: 'person', color: r.pick(cols), x: r.int(80, 1520), y: 790, w: 40, h: 120 });
  return { W, H, bg: { kind: 'street' }, objects };
}

function officeScene(r, p) {
  const W = 1600, H = 1000;
  const rows = p.level < 6 ? 2 : 3;
  const colsN = p.level < 4 ? 2 : p.level < 10 ? 3 : 4;
  const cols = colorPool(r, p, p.lookalike ? 8 : 6);
  const names = p.lookalike ? [...new Set(r.shuffle([...r.pick(LOOKNAMES), ...r.sample(NAMES, 14)]))] : r.sample(NAMES, rows * colsN);
  const objects = [];
  let id = 0;
  const dw = 1500 / colsN, dh = 900 / rows;
  for (let ry = 0; ry < rows; ry++) for (let cx = 0; cx < colsN; cx++) {
    const k = ry * colsN + cx;
    objects.push({
      id: `o${id++}`, type: 'desk', color: '#9c7b58', x: 50 + dw * cx + dw / 2, y: 60 + dh * ry + dh / 2, w: dw - 40, h: dh - 40,
      row: ry, col: cx, name: names[k % names.length], monitor: r.chance(0.6), mug: r.chance(0.6) ? r.pick(cols) : null,
      plant: r.chance(0.35), papers: r.int(0, 3), chair: r.pick(cols),
    });
  }
  return { W, H, bg: { kind: 'office', rows, cols: colsN }, objects };
}

const GEN = { shelf: shelfScene, desk: deskScene, street: streetScene, office: officeScene };

// ---------------------------------------------------------------- question builders
const Q = {
  mc: (fam, q, choices, answer, explain, evidence) => ({ type: 'mc', fam, q, choices, answer, explain, evidence }),
  num: (fam, q, answer, explain, evidence, tol = 0) => ({ type: 'num', fam, q, answer, tol, explain, evidence }),
  order: (fam, q, items, explain, evidence) => ({ type: 'order', fam, q, items, answer: items.map((i) => i.key), explain, evidence }),
  tap: (fam, q, targets, explain) => ({ type: 'tap', fam, q, targets, answer: targets.map((t) => t.id), explain, evidence: targets.map((t) => t.id) }),
};
const desc = (o) => L(`${tx(cname(o.color), 'en')} ${tx(ON(o.type), 'en')}`, `${tx(cname(o.color), 'tr')} ${tx(ON(o.type), 'tr')}`);
const timeStr = (t) => `${t[0]}:${String(t[1]).padStart(2, '0')}`;
function timeChoices(r, t) {
  const opts = new Set([timeStr(t)]);
  const alt = [[t[0] % 12 + 1, t[1]], [t[1] === 0 ? 12 : Math.max(1, Math.round(t[1] / 5)), (t[0] * 5) % 60], [t[0], (t[1] + 30) % 60], [(t[0] + 10) % 12 + 1, t[1]], [t[0], (t[1] + 15) % 60]];
  for (const a of r.shuffle(alt)) { if (opts.size >= 4) break; opts.add(timeStr([a[0] || 12, a[1]])); }
  return r.shuffle([...opts]).map((s) => ({ key: s, label: s }));
}
const typeChoice = (t) => ({ key: t, label: ON(t) });

function shelfQuestions(sc, r, p) {
  const out = [];
  const objs = sc.objects.filter((o) => o.shelf != null);
  const byType = {};
  objs.forEach((o) => (byType[o.type] = byType[o.type] || []).push(o));
  const present = Object.keys(byType);
  // count
  const ct = r.pick(present);
  out.push(Q.num('count', L(`How many ${tx(ON(ct), 'en')}s were on the bookcase in total?`, `Kitaplıkta toplam kaç ${tx(ON(ct), 'tr')} vardı?`), byType[ct].length,
    L(`There were ${byType[ct].length} — they are outlined in the picture.`, `${byType[ct].length} tane vardı — resimde işaretlendi.`), byType[ct].map((o) => o.id)));
  // colour of an object that is unique by type on its shelf
  const uniq = objs.filter((o) => objs.filter((x) => x.type === o.type && x.shelf === o.shelf).length === 1);
  if (uniq.length) {
    const o = r.pick(uniq);
    out.push(Q.mc('color', L(`What colour was the ${tx(ON(o.type), 'en')} on the ${tx(SHELF_N[o.shelf], 'en')} shelf?`, `${tx(SHELF_N[o.shelf], 'tr')[0].toUpperCase() + tx(SHELF_N[o.shelf], 'tr').slice(1)} raftaki ${tx(ON(o.type), 'tr')} ne renkti?`),
      colorChoices(r, o.color, p).map((c) => ({ key: c, label: cname(c), swatch: COLORS[c].hex })), o.color,
      L(`It was ${tx(cname(o.color), 'en')}.`, `${tx(cname(o.color), 'tr')} renkteydi.`), [o.id]));
  }
  // immediately to the right / left
  const pairs = objs.filter((o) => objs.some((x) => x.shelf === o.shelf && x.order === o.order + 1));
  const uniqDesc = (o) => objs.filter((x) => x.type === o.type && x.color === o.color).length === 1;
  const cands = pairs.filter(uniqDesc);
  if (cands.length) {
    const o = r.pick(cands);
    const right = objs.find((x) => x.shelf === o.shelf && x.order === o.order + 1);
    const opts = r.shuffle([right.type, ...r.sample(present.filter((t) => t !== right.type), 3)]);
    out.push(Q.mc('relative', L(`Which object stood immediately to the right of the ${tx(desc(o), 'en')}?`, `${tx(desc(o), 'tr')[0].toUpperCase() + tx(desc(o), 'tr').slice(1)} hemen sağında hangi nesne duruyordu?`),
      opts.map(typeChoice), right.type, L(`The ${tx(desc(right), 'en')} stood right next to it on the ${tx(SHELF_N[o.shelf], 'en')} shelf.`, `${tx(SHELF_N[o.shelf], 'tr')} rafta hemen yanında ${tx(desc(right), 'tr')} duruyordu.`), [o.id, right.id]));
  }
  // which shelf
  const single = present.filter((t) => byType[t].length === 1);
  if (single.length) {
    const t = r.pick(single), o = byType[t][0];
    out.push(Q.mc('position', L(`On which shelf was the ${tx(ON(t), 'en')}?`, `${tx(ON(t), 'tr')[0].toUpperCase() + tx(ON(t), 'tr').slice(1)} hangi raftaydı?`), SHELF_N.map((n, i) => ({ key: String(i), label: n })), String(o.shelf),
      L(`On the ${tx(SHELF_N[o.shelf], 'en')} shelf.`, `${tx(SHELF_N[o.shelf], 'tr')} rafta.`), [o.id]));
  }
  // which was not there
  const absent = SHELF_TYPES.filter((t) => !present.includes(t));
  if (absent.length && present.length >= 3) {
    const no = r.pick(absent);
    const opts = r.shuffle([no, ...r.sample(present, 3)]);
    out.push(Q.mc('missing', L('Which of these objects was NOT in the picture?', 'Bu nesnelerden hangisi resimde YOKTU?'), opts.map(typeChoice), no,
      L(`There was no ${tx(ON(no), 'en')}. The other three are outlined.`, `${tx(ON(no), 'tr')} yoktu. Diğer üçü işaretlendi.`), opts.filter((t) => t !== no).map((t) => byType[t][0].id)));
  }
  // wall clock time
  const wc = sc.objects.find((o) => o.type === 'wallclock');
  if (wc) out.push(Q.mc('numeric', L('What time did the wall clock show?', 'Duvar saati kaçı gösteriyordu?'), timeChoices(r, wc.time), timeStr(wc.time),
    L(`Short hand near ${wc.time[0]}, long hand on ${wc.time[1] / 5 || 12}: ${timeStr(wc.time)}.`, `Akrep ${wc.time[0]} civarında, yelkovan ${wc.time[1] / 5 || 12} üzerinde: ${timeStr(wc.time)}.`), [wc.id]));
  // background picture motif
  const pic = sc.objects.find((o) => o.type === 'picture');
  if (pic) {
    const MOT = { sun: L('a sun', 'güneş'), boat: L('a boat', 'tekne'), tree: L('a tree', 'ağaç'), house: L('a house', 'ev') };
    out.push(Q.mc('background', L('What was shown in a picture on the wall?', 'Duvardaki bir tabloda ne vardı?'), r.shuffle(Object.keys(MOT)).map((k) => ({ key: k, label: MOT[k] })), pic.motif,
      L(`The picture showed ${tx(MOT[pic.motif], 'en')}.`, `Tabloda ${tx(MOT[pic.motif], 'tr')} vardı.`), [pic.id]));
  }
  // order of a short shelf (levels 5+)
  if (p.level >= 5) {
    const s = r.int(0, 2);
    const row = objs.filter((o) => o.shelf === s).sort((a, b) => a.order - b.order).slice(0, Math.min(6, 3 + Math.floor(p.level / 5)));
    if (row.length >= 3 && new Set(row.map((o) => o.type + o.color)).size === row.length) {
      out.push(Q.order('sequence', L(`Put the first ${row.length} objects on the ${tx(SHELF_N[s], 'en')} shelf in order, left to right.`, `${tx(SHELF_N[s], 'tr')} raftaki ilk ${row.length} nesneyi soldan sağa sırala.`),
        row.map((o) => ({ key: o.id, label: desc(o) })), L('The correct order is outlined left to right.', 'Doğru sıra soldan sağa işaretlendi.'), row.map((o) => o.id)));
    }
  }
  // lit candles
  const cand = objs.filter((o) => o.type === 'candle');
  if (cand.length >= 2) out.push(Q.num('count', L('How many candles were lit?', 'Kaç mum yanıyordu?'), cand.filter((c) => c.lit).length,
    L(`${cand.filter((c) => c.lit).length} of the ${cand.length} candles had a flame.`, `${cand.length} mumun ${cand.filter((c) => c.lit).length} tanesinde alev vardı.`), cand.filter((c) => c.lit).map((c) => c.id)));
  return out;
}

function deskQuestions(sc, r, p) {
  const out = [];
  const objs = sc.objects;
  const byType = {};
  objs.forEach((o) => (byType[o.type] = byType[o.type] || []).push(o));
  const present = Object.keys(byType);
  const ct = r.pick(present);
  out.push(Q.num('count', L(`How many ${tx(ON(ct), 'en')} items were on the desk?`, `Masada kaç ${tx(ON(ct), 'tr')} vardı?`), byType[ct].length,
    L(`${byType[ct].length}.`, `${byType[ct].length} tane.`), byType[ct].map((o) => o.id)));
  const singles = present.filter((t) => byType[t].length === 1);
  if (singles.length) {
    const o = byType[r.pick(singles)][0];
    out.push(Q.mc('color', L(`What colour was the ${tx(ON(o.type), 'en')}?`, `${tx(ON(o.type), 'tr')[0].toUpperCase() + tx(ON(o.type), 'tr').slice(1)} ne renkti?`), colorChoices(r, o.color, p).map((c) => ({ key: c, label: cname(c), swatch: COLORS[c].hex })), o.color,
      L(`${tx(cname(o.color), 'en')}.`, `${tx(cname(o.color), 'tr')}.`), [o.id]));
  }
  const rotated = objs.filter((o) => ['pen', 'key', 'scissors'].includes(o.type) && byType[o.type].length === 1);
  if (rotated.length) {
    const o = r.pick(rotated);
    out.push(Q.mc('orientation', L(`Which way did the tip of the ${tx(ON(o.type), 'en')} point?`, `${tx(ON(o.type), 'tr')[0].toUpperCase() + tx(ON(o.type), 'tr').slice(1)} ucu hangi yönü gösteriyordu?`), [0, 90, 180, 270].map((d) => ({ key: String(d), label: DIRS[d] })), String(o.rot),
      L(`It pointed ${tx(DIRS[o.rot], 'en').replace('to the ', '')}.`, `${tx(DIRS[o.rot], 'tr')} bakıyordu.`), [o.id]));
  }
  // nearest the top-left corner
  const tl = [...objs].sort((a, b) => (a.x + a.y) - (b.x + b.y));
  if (tl.length >= 4 && (tl[1].x + tl[1].y) - (tl[0].x + tl[0].y) > 60) {
    const opts = r.shuffle([tl[0], ...r.sample(tl.slice(2), 3)]);
    if (new Set(opts.map((o) => o.type)).size === 4) out.push(Q.mc('position', L('Which object was closest to the top-left corner of the desk?', 'Masanın sol üst köşesine en yakın nesne hangisiydi?'), opts.map((o) => typeChoice(o.type)), tl[0].type,
      L(`The ${tx(desc(tl[0]), 'en')}.`, `${tx(desc(tl[0]), 'tr')[0].toUpperCase() + tx(desc(tl[0]), 'tr').slice(1)}.`), [tl[0].id]));
  }
  // right neighbour on the grid
  const nb = objs.filter((o) => objs.some((x) => x.gy === o.gy && x.gx === o.gx + 1) && objs.filter((y) => y.type === o.type).length === 1);
  if (nb.length) {
    const o = r.pick(nb), rt = objs.find((x) => x.gy === o.gy && x.gx === o.gx + 1);
    const opts = r.shuffle([rt.type, ...r.sample(present.filter((t) => t !== rt.type), 3)]);
    out.push(Q.mc('relative', L(`What lay directly to the right of the ${tx(ON(o.type), 'en')}?`, `${tx(ON(o.type), 'tr')[0].toUpperCase() + tx(ON(o.type), 'tr').slice(1)} hemen sağında ne vardı?`), opts.map(typeChoice), rt.type,
      L(`The ${tx(desc(rt), 'en')}.`, `${tx(desc(rt), 'tr')[0].toUpperCase() + tx(desc(rt), 'tr').slice(1)}.`), [o.id, rt.id]));
  }
  const coins = byType.coin || [];
  if (coins.length) out.push(Q.num('numeric', L('What was the total of the numbers printed on the coins?', 'Madeni paraların üzerindeki sayıların toplamı neydi?'), coins.reduce((a, c) => a + c.value, 0),
    L(`${coins.map((c) => c.value).join(' + ')} = ${coins.reduce((a, c) => a + c.value, 0)}.`, `${coins.map((c) => c.value).join(' + ')} = ${coins.reduce((a, c) => a + c.value, 0)}.`), coins.map((c) => c.id)));
  out.push(Q.num('count', L('How many objects were on the desk in total?', 'Masada toplam kaç nesne vardı?'), objs.length, L(`${objs.length} objects.`, `${objs.length} nesne.`), objs.map((o) => o.id)));
  const clk = (byType.clock || [])[0];
  if (clk) out.push(Q.mc('numeric', L('What time did the desk clock show?', 'Masa saati kaçı gösteriyordu?'), timeChoices(r, clk.time), timeStr(clk.time), L(`${timeStr(clk.time)}.`, `${timeStr(clk.time)}.`), [clk.id]));
  const absent = DESK_TYPES.filter((t) => !present.includes(t));
  if (absent.length && present.length >= 2) {
    const no = r.pick(absent), opts = r.shuffle([no, ...r.sample(present, Math.min(3, present.length))]);
    out.push(Q.mc('missing', L('Which of these was NOT on the desk?', 'Bunlardan hangisi masada YOKTU?'), opts.map(typeChoice), no, L(`No ${tx(ON(no), 'en')} was on the desk.`, `Masada ${tx(ON(no), 'tr')} yoktu.`), opts.filter((t) => t !== no).map((t) => byType[t][0].id)));
  }
  return out;
}

function streetQuestions(sc, r, p) {
  const out = [];
  const bs = sc.objects.filter((o) => o.type === 'building');
  const cars = sc.objects.filter((o) => o.type === 'car');
  const uniqDoor = bs.filter((b) => bs.filter((x) => x.door === b.door).length === 1);
  if (uniqDoor.length) {
    const b = r.pick(uniqDoor);
    out.push(Q.num('numeric', L(`What house number was on the building with the ${tx(cname(b.door), 'en')} door?`, `${tx(cname(b.door), 'tr')[0].toUpperCase() + tx(cname(b.door), 'tr').slice(1)} kapılı binanın numarası kaçtı?`), b.num,
      L(`Number ${b.num}.`, `${b.num} numara.`), [b.id]));
    const b2 = r.pick(uniqDoor);
    out.push(Q.num('count', L(`How many windows did the building with the ${tx(cname(b2.door), 'en')} door have?`, `${tx(cname(b2.door), 'tr')[0].toUpperCase() + tx(cname(b2.door), 'tr').slice(1)} kapılı binanın kaç penceresi vardı?`), b2.windows,
      L(`${b2.windows}.`, `${b2.windows}.`), [b2.id]));
  }
  out.push(Q.num('count', L('How many cars were parked in the street?', 'Sokakta kaç araba park etmişti?'), cars.length, L(`${cars.length}.`, `${cars.length}.`), cars.map((c) => c.id)));
  if (cars.length) {
    const c = r.pick(cars), b = bs[c.at];
    out.push(Q.mc('color', L(`What colour was the car parked in front of number ${b.num}?`, `${b.num} numaranın önüne park etmiş araba ne renkti?`), colorChoices(r, c.color, p).map((k) => ({ key: k, label: cname(k), swatch: COLORS[k].hex })), c.color,
      L(`${tx(cname(c.color), 'en')}.`, `${tx(cname(c.color), 'tr')}.`), [c.id, b.id]));
  }
  const signed = bs.filter((b) => b.sign);
  if (signed.length) {
    const b = r.pick(signed);
    const opts = r.shuffle([b.sign, ...r.sample(SHOPS.filter((s) => s !== b.sign), 3)]);
    out.push(Q.mc('identify', L(`Which shop sign hung on number ${b.num}?`, `${b.num} numarada hangi dükkân tabelası vardı?`), opts.map((s) => ({ key: s, label: s })), b.sign, L(`${b.sign}.`, `${b.sign}.`), [b.id]));
  }
  if (bs.length >= 3) {
    out.push(Q.order('sequence', L('Put the door colours in order, left to right.', 'Kapı renklerini soldan sağa sırala.'), bs.slice(0, Math.min(bs.length, 3 + Math.floor(p.level / 6))).map((b) => ({ key: b.id, label: cname(b.door), swatch: COLORS[b.door].hex })),
      L('Left to right as outlined.', 'Soldan sağa işaretlendiği gibi.'), bs.map((b) => b.id)));
  }
  const people = sc.objects.filter((o) => o.type === 'person');
  out.push(Q.num('count', L('How many people were on the pavement?', 'Kaldırımda kaç kişi vardı?'), people.length, L(`${people.length}.`, `${people.length}.`), people.map((o) => o.id)));
  return out;
}

function officeQuestions(sc, r, p) {
  const out = [];
  const ds = sc.objects.filter((o) => o.type === 'desk');
  // rows are named as they appear in the picture: top / (middle) / bottom
  const rowN = [L('top', 'üst'), L('middle', 'orta'), L('bottom', 'alt')];
  const rowName = (d) => (sc.bg.rows === 2 ? [L('top', 'üst'), L('bottom', 'alt')][d.row] : rowN[d.row]);
  const d = r.pick(ds);
  const opts = r.shuffle([d.name, ...r.sample(ds.map((x) => x.name).filter((n) => n !== d.name), Math.min(3, ds.length - 1))]);
  out.push(Q.mc('identify', L(`Whose name was on desk ${d.col + 1} (from the left) in the ${tx(rowName(d), 'en')} row?`, `${tx(rowName(d), 'tr')[0].toUpperCase() + tx(rowName(d), 'tr').slice(1)} sırada soldan ${d.col + 1}. masada kimin adı vardı?`), opts.map((n) => ({ key: n, label: n })), d.name,
    L(`${d.name}.`, `${d.name}.`), [d.id]));
  const on = ds.filter((x) => x.monitor);
  out.push(Q.num('count', L('How many monitors were switched on?', 'Kaç monitör açıktı?'), on.length, L(`${on.length} screens were lit.`, `${on.length} ekran açıktı.`), on.map((x) => x.id)));
  const mugs = ds.filter((x) => x.mug && ds.filter((y) => y.mug === x.mug).length === 1);
  if (mugs.length) {
    const m = r.pick(mugs);
    const o2 = r.shuffle([m.name, ...r.sample(ds.map((x) => x.name).filter((n) => n !== m.name), Math.min(3, ds.length - 1))]);
    out.push(Q.mc('relative', L(`Whose desk had the ${tx(cname(m.mug), 'en')} mug?`, `${tx(cname(m.mug), 'tr')[0].toUpperCase() + tx(cname(m.mug), 'tr').slice(1)} kupa kimin masasındaydı?`), o2.map((n) => ({ key: n, label: n })), m.name, L(`${m.name}'s desk.`, `${trGen(m.name)} masasında.`), [m.id]));
  }
  const plants = ds.filter((x) => x.plant);
  out.push(Q.num('count', L('How many desks had a plant?', 'Kaç masada bitki vardı?'), plants.length, L(`${plants.length}.`, `${plants.length}.`), plants.map((x) => x.id)));
  const pd = r.pick(ds);
  out.push(Q.num('count', L(`How many sheets of paper lay on ${pd.name}'s desk?`, `${trGen(pd.name)} masasında kaç kâğıt vardı?`), pd.papers, L(`${pd.papers}.`, `${pd.papers}.`), [pd.id]));
  const cm = r.pick(ds);
  out.push(Q.mc('color', L(`What colour was ${cm.name}'s chair?`, `${trGen(cm.name)} sandalyesi ne renkti?`), colorChoices(r, cm.chair, p).map((k) => ({ key: k, label: cname(k), swatch: COLORS[k].hex })), cm.chair, L(`${tx(cname(cm.chair), 'en')}.`, `${tx(cname(cm.chair), 'tr')}.`), [cm.id]));
  return out;
}

const QGEN = { shelf: shelfQuestions, desk: deskQuestions, street: streetQuestions, office: officeQuestions };

// ---------------------------------------------------------------- change detection
// Builds version B from version A by applying k verified changes; every change is listed with its region.
export function mutate(scA, seed, p) {
  const r = rng(seed ^ 0x9e3779b9);
  const B = JSON.parse(JSON.stringify(scA));
  const changes = [];
  const used = new Set();
  const pickObj = (f) => { const c = B.objects.filter((o) => !used.has(o.id) && f(o)); if (!c.length) return null; const o = r.pick(c); used.add(o.id); return o; };
  const kinds = scA.kind === 'office' ? ['monitor', 'mug', 'plant', 'chair'] : scA.kind === 'street' ? ['door', 'car', 'windows', 'num'] : ['recolor', 'remove', 'swap', 'rotate'];
  const events = () => changes.filter((c) => !c.d.en.startsWith('(')).length;
  for (let tries = 0; events() < p.changes && tries < 60; tries++) {
    const k = r.pick(kinds);
    if (k === 'recolor') {
      const o = pickObj((x) => x.color && !x.wall); if (!o) continue;
      const nc = colorChoices(r, o.color, { lookalike: p.subtle }, 2).find((c) => c !== o.color); const old = o.color; o.color = nc;
      changes.push({ id: o.id, kind: 'color', d: L(`The ${tx(ON(o.type), 'en')} changed from ${tx(cname(old), 'en')} to ${tx(cname(nc), 'en')}.`, `${tx(ON(o.type), 'tr')} ${tx(cname(old), 'tr')} renkten ${tx(cname(nc), 'tr')} renge döndü.`) });
    } else if (k === 'remove') {
      const o = pickObj((x) => !x.wall); if (!o) continue;
      o.hidden = true;
      changes.push({ id: o.id, kind: 'removed', d: L(`The ${tx(desc(o), 'en')} was removed.`, `${tx(desc(o), 'tr')} kaldırıldı.`) });
    } else if (k === 'swap') {
      const a = pickObj((x) => !x.wall && !x.hidden); const b = a && pickObj((x) => !x.wall && !x.hidden && x.type !== a.type && Math.abs(x.w - a.w) < 40 && Math.abs(x.h - a.h) < 50); if (!a || !b) continue;
      [a.x, b.x] = [b.x, a.x]; [a.y, b.y] = [b.y, a.y];
      changes.push({ id: a.id, kind: 'moved', d: L(`The ${tx(desc(a), 'en')} and the ${tx(desc(b), 'en')} swapped places.`, `${tx(desc(a), 'tr')} ile ${tx(desc(b), 'tr')} yer değiştirdi.`) });
      changes.push({ id: b.id, kind: 'moved', d: L('(the other half of the swap)', '(yer değişiminin diğer yarısı)') });
    } else if (k === 'rotate') {
      const o = pickObj((x) => x.rot != null && ['pen', 'key', 'scissors', 'phone', 'glasses'].includes(x.type)); if (!o) continue;
      o.rot = (o.rot + 180) % 360;
      changes.push({ id: o.id, kind: 'rotated', d: L(`The ${tx(ON(o.type), 'en')} was turned round.`, `${tx(ON(o.type), 'tr')} ters çevrildi.`) });
    } else if (k === 'door') {
      const o = pickObj((x) => x.type === 'building'); if (!o) continue;
      const nc = colorChoices(r, o.door, { lookalike: p.subtle }, 2).find((c) => c !== o.door); const old = o.door; o.door = nc;
      changes.push({ id: o.id, kind: 'color', d: L(`Door of number ${o.num}: ${tx(cname(old), 'en')} → ${tx(cname(nc), 'en')}.`, `${o.num} numaranın kapısı: ${tx(cname(old), 'tr')} → ${tx(cname(nc), 'tr')}.`) });
    } else if (k === 'car') {
      const o = pickObj((x) => x.type === 'car'); if (!o) continue;
      o.hidden = true; changes.push({ id: o.id, kind: 'removed', d: L(`The ${tx(cname(o.color), 'en')} car drove away.`, `${tx(cname(o.color), 'tr')} araba gitti.`) });
    } else if (k === 'windows') {
      const o = pickObj((x) => x.type === 'building' && x.windows > 1); if (!o) continue;
      o.windows -= 1; changes.push({ id: o.id, kind: 'changed', d: L(`Number ${o.num} lost a window (${o.windows + 1} → ${o.windows}).`, `${o.num} numaranın bir penceresi eksildi (${o.windows + 1} → ${o.windows}).`) });
    } else if (k === 'num') {
      const o = pickObj((x) => x.type === 'building'); if (!o) continue;
      const old = o.num; o.num = old + (r.chance(0.5) ? 10 : 1); changes.push({ id: o.id, kind: 'changed', d: L(`House number ${old} became ${o.num}.`, `${old} numara ${o.num} oldu.`) });
    } else if (k === 'monitor') {
      const o = pickObj((x) => x.type === 'desk'); if (!o) continue;
      o.monitor = !o.monitor; changes.push({ id: o.id, kind: 'changed', d: L(`${o.name}'s monitor was switched ${o.monitor ? 'on' : 'off'}.`, `${trGen(o.name)} monitörü ${o.monitor ? 'açıldı' : 'kapandı'}.`) });
    } else if (k === 'mug') {
      const o = pickObj((x) => x.type === 'desk' && x.mug); if (!o) continue;
      const old = o.mug; o.mug = null; changes.push({ id: o.id, kind: 'removed', d: L(`The ${tx(cname(old), 'en')} mug disappeared from ${o.name}'s desk.`, `${trGen(o.name)} masasındaki ${tx(cname(old), 'tr')} kupa kayboldu.`) });
    } else if (k === 'plant') {
      const o = pickObj((x) => x.type === 'desk'); if (!o) continue;
      o.plant = !o.plant; changes.push({ id: o.id, kind: o.plant ? 'added' : 'removed', d: L(`A plant was ${o.plant ? 'added to' : 'taken from'} ${o.name}'s desk.`, `${trGen(o.name)} masasına bitki ${o.plant ? 'eklendi' : 'kaldırıldı'}.`) });
    } else if (k === 'chair') {
      const o = pickObj((x) => x.type === 'desk'); if (!o) continue;
      const nc = colorChoices(r, o.chair, { lookalike: p.subtle }, 2).find((c) => c !== o.chair); const old = o.chair; o.chair = nc;
      changes.push({ id: o.id, kind: 'color', d: L(`${o.name}'s chair: ${tx(cname(old), 'en')} → ${tx(cname(nc), 'en')}.`, `${trGen(o.name)} sandalyesi: ${tx(cname(old), 'tr')} → ${tx(cname(nc), 'tr')}.`) });
    }
  }
  return { B, changes };
}

// ---------------------------------------------------------------- public API
// mode: 'recall' (observe, then answer from memory), 'direct' (answer while looking), 'compare' (find what changed)
export function makeScene(kind, seed, level, mode = 'recall') {
  const p = levelParams(level);
  const r = rng(seed);
  const base = GEN[kind](r, p);
  const sc = { kind, seed, level, mode, ...base };
  if (mode === 'compare') {
    const { B, changes } = mutate(sc, seed, p);
    const ids = [...new Set(changes.map((c) => c.id))];
    const targets = ids.map((id) => ({ id }));
    const q = {
      type: 'tap', fam: 'change',
      q: L(`Picture B differs from picture A in ${changes.filter((c) => !/other half/.test(c.d.en)).length} way(s). Tap every changed object in picture B (tap where a removed object used to be).`,
        `B resmi A resminden ${changes.filter((c) => !/other half/.test(c.d.en)).length} noktada farklı. B resminde değişen her nesneye dokun (kaldırılan nesnenin eski yerine dokun).`),
      targets, answer: ids, evidence: ids, changes,
      explain: L(changes.map((c) => c.d.en).filter((s) => !s.startsWith('(')).join(' '), changes.map((c) => c.d.tr).filter((s) => !s.startsWith('(')).join(' ')),
    };
    return { ...sc, B, changes, questions: [q] };
  }
  let qs = QGEN[kind](sc, r, p).filter(Boolean);
  qs = r.shuffle(qs).slice(0, p.questions);
  qs.forEach((q, i) => (q.id = `q${i}`));
  return { ...sc, questions: qs };
}
