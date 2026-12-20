// Structured, seeded tables and the questions computed from them.
// Tables are rendered as real HTML tables (sharp at any zoom), and every answer is derived from the
// generated data — each question also lists the exact cells that prove it.
// All financial figures are simulated training data, not market data.
import { rng, L, tx, levelParams } from './core.js';
import { fmtN, tn } from './numfmt.js';

// numbers in generated sentences follow the training language (TR 1.200 / 98,30 · EN 1,200 / 98.30)
const E = tn('en'), T = tn('tr');
const fE = (v, dp) => fmtN(v, dp, 'en'), fT = (v, dp) => fmtN(v, dp, 'tr');

export const TABLE_KINDS = ['fx', 'orderbook', 'timetable', 'inventory', 'statement', 'ledger'];
export const TABLE_NAMES = {
  fx: L('Currency quotes', 'Döviz kotasyonları'),
  orderbook: L('Order book', 'Emir defteri'),
  timetable: L('Train timetable', 'Tren tarifesi'),
  inventory: L('Warehouse inventory', 'Depo envanteri'),
  statement: L('Quarterly income statement', 'Çeyreklik gelir tablosu'),
  ledger: L('Transaction ledger', 'İşlem defteri'),
};

const round = (v, dp) => Math.round(v * 10 ** dp) / 10 ** dp;
const f = (v, dp) => (dp ? Number(v).toFixed(dp) : String(Math.round(v)));
const hm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const col = (key, en, tr, type = 'text', dp = 0) => ({ key, label: L(en, tr), type, dp });
const cellText = (t, ri, key, lang = 'en') => { const c = t.cols.find((x) => x.key === key); const v = t.rows[ri][key]; return c.type === 'num' ? fmtN(v, c.dp, lang) : c.type === 'time' ? hm(v) : v && typeof v === 'object' ? tx(v, lang) : String(v); };
export { cellText };

// ------------------------------------------------------------- generators
function fx(r, p) {
  const all = [['EUR/USD', 1.08, 4], ['GBP/USD', 1.27, 4], ['USD/JPY', 151.2, 2], ['USD/CHF', 0.88, 4], ['AUD/USD', 0.66, 4], ['USD/CAD', 1.37, 4], ['USD/TRY', 34.6, 4], ['EUR/TRY', 37.4, 4], ['EUR/GBP', 0.85, 4], ['NZD/USD', 0.60, 4], ['USD/SEK', 10.6, 4], ['USD/NOK', 10.9, 4], ['EUR/JPY', 163.4, 2], ['GBP/TRY', 43.9, 4], ['USD/MXN', 17.1, 4], ['USD/ZAR', 18.3, 4]];
  const n = Math.min(all.length, Math.max(4, p.rows));
  const pairs = r.sample(all, n);
  const dpFor = (d) => (p.level < 5 ? Math.min(d, 2) : d);
  const rows = pairs.map(([pair, mid, d]) => {
    const dp = dpFor(d);
    const m = mid * (1 + (r.next() - 0.5) * 0.04);
    const spread = round(mid * (0.00005 + r.next() * 0.0004), dp) || 10 ** -dp;
    const bid = round(m - spread / 2, dp), ask = round(bid + Math.max(spread, 10 ** -dp), dp);
    return { pair, bid, ask, chg: round((r.next() - 0.5) * 2.4, 2), dp };
  });
  const cols = [col('pair', 'Pair', 'Parite'), col('bid', 'Bid', 'Alış', 'num', 4), col('ask', 'Ask', 'Satış', 'num', 4), col('chg', 'Change %', 'Değişim %', 'num', 2)];
  // per-row decimals are shown through a custom formatter
  return { cols, rows, rowDp: true };
}

function orderbook(r, p) {
  const lv = Math.max(4, Math.min(10, Math.round(p.rows * 0.6)));
  const tick = p.level < 7 ? 0.05 : 0.01;
  const mid = round(20 + r.next() * 180, 2);
  const bestBid = round(Math.floor(mid / tick) * tick, 2), bestAsk = round(bestBid + tick * r.int(1, 3), 2);
  const rows = [];
  for (let i = 0; i < lv; i++) rows.push({ lvl: i + 1, bsz: r.int(1, 60) * (p.level < 5 ? 10 : 1) * 10, bid: round(bestBid - i * tick, 2), ask: round(bestAsk + i * tick, 2), asz: r.int(1, 60) * (p.level < 5 ? 10 : 1) * 10 });
  const cols = [col('lvl', 'Level', 'Kademe', 'num'), col('bsz', 'Bid size', 'Alış lot', 'num'), col('bid', 'Bid', 'Alış', 'num', 2), col('ask', 'Ask', 'Satış', 'num', 2), col('asz', 'Ask size', 'Satış lot', 'num')];
  return { cols, rows, tick };
}

function timetable(r, p) {
  const cities = ['Ankara', 'İzmir', 'Konya', 'Eskişehir', 'Bursa', 'Sivas', 'Kayseri', 'Adana', 'Edirne', 'Samsun', 'Karaman', 'Bilecik', 'Kütahya', 'Afyon', 'Malatya'];
  const n = Math.max(4, Math.min(14, p.rows));
  let t = r.int(5 * 60, 8 * 60);
  const rows = [];
  for (let i = 0; i < n; i++) {
    t += r.int(7, 45);
    const dur = r.int(45, 420);
    rows.push({ train: `${r.pick(['YHT', 'IC', 'R'])} ${r.int(100, 999)}`, to: r.pick(cities), dep: t, arr: t + dur, plat: r.int(1, p.level < 6 ? 4 : 12) });
  }
  const cols = [col('train', 'Train', 'Tren'), col('to', 'To', 'Varış yeri'), col('dep', 'Dep.', 'Kalkış', 'time'), col('arr', 'Arr.', 'Varış', 'time'), col('plat', 'Pl.', 'Peron', 'num')];
  return { cols, rows };
}

function inventory(r, p) {
  const items = ['Bolts M6', 'Bolts M8', 'Washers', 'Hinges', 'Cable 2 m', 'Cable 5 m', 'Fuses 10 A', 'Fuses 16 A', 'LED bulbs', 'Switches', 'Sockets', 'Tape', 'Glue', 'Brackets', 'Screws 4 mm', 'Screws 5 mm', 'Gloves', 'Masks'];
  const n = Math.max(4, Math.min(16, p.rows));
  const names = r.sample(items, n);
  const rows = names.map((name) => ({ sku: `${r.pick(['A', 'B', 'C', 'K'])}-${r.int(1000, 9999)}`, item: name, qty: r.int(0, 480), loc: `${r.pick(['R', 'S', 'T'])}${r.int(1, 9)}`, price: round(0.5 + r.next() * 40, 2) }));
  const cols = [col('sku', 'SKU', 'Stok kodu'), col('item', 'Item', 'Ürün'), col('qty', 'Qty', 'Adet', 'num'), col('loc', 'Bin', 'Raf'), col('price', 'Unit price', 'Birim fiyat', 'num', 2)];
  if (p.level >= 8) { rows.forEach((x) => (x.value = round(x.qty * x.price, 2))); cols.push(col('value', 'Value', 'Değer', 'num', 2)); }
  return { cols, rows };
}

function statement(r, p) {
  const nq = p.level < 6 ? 3 : 4;
  const qk = ['q1', 'q2', 'q3', 'q4'].slice(0, nq);
  const base = r.int(400, 2400);
  const rev = qk.map(() => base + r.int(-200, 400));
  const cogsPct = 0.45 + r.next() * 0.2;
  const cogs = rev.map((v) => Math.round(v * (cogsPct + (r.next() - 0.5) * 0.04)));
  const gp = rev.map((v, i) => v - cogs[i]);
  const opex = rev.map((v) => Math.round(v * (0.15 + r.next() * 0.1)));
  const ebit = gp.map((v, i) => v - opex[i]);
  const intr = qk.map(() => r.int(5, 60));
  const tax = ebit.map((v, i) => Math.max(0, Math.round((v - intr[i]) * 0.2)));
  const net = ebit.map((v, i) => v - intr[i] - tax[i]);
  const lines = [['rev', 'Revenue', 'Hasılat', rev], ['cogs', 'Cost of sales', 'Satışların maliyeti', cogs], ['gp', 'Gross profit', 'Brüt kâr', gp], ['opex', 'Operating expenses', 'Faaliyet giderleri', opex], ['ebit', 'Operating profit', 'Faaliyet kârı', ebit], ['int', 'Interest', 'Faiz', intr], ['tax', 'Tax', 'Vergi', tax], ['net', 'Net profit', 'Net kâr', net]];
  const rows = lines.map(([id, en, trn, vals]) => { const o = { id, line: L(en, trn) }; qk.forEach((k, i) => (o[k] = vals[i])); return o; });
  const cols = [col('line', 'Line (thousand TL)', 'Kalem (bin TL)'), ...qk.map((k, i) => col(k, `Q${i + 1}`, `${i + 1}. Çeyrek`, 'num'))];
  return { cols, rows, qk };
}

function ledger(r, p) {
  const cps = ['Atlas Ltd', 'Boğaz AŞ', 'Kuzey Lojistik', 'Ege Gıda', 'Delta Yazılım', 'Mavi Tekstil', 'Ova Tarım', 'Kent Enerji', 'Anka Sigorta', 'Lale Turizm'];
  const n = Math.max(5, Math.min(16, p.rows));
  const used = r.sample(cps, Math.min(cps.length, 3 + Math.floor(p.level / 3)));
  let day = r.int(1, 5);
  const rows = [];
  for (let i = 0; i < n; i++) {
    day += r.int(0, 2);
    rows.push({ date: `${String(Math.min(28, day)).padStart(2, '0')}.${String(r.int(1, 12)).padStart(2, '0')}`, ref: `TX${r.int(10000, 99999)}`, cp: r.pick(used), amt: round((r.chance(0.3) ? -1 : 1) * (100 + r.next() * 9900), p.level < 6 ? 0 : 2), ccy: r.pick(p.level < 7 ? ['TRY'] : ['TRY', 'USD', 'EUR']) });
  }
  const cols = [col('date', 'Date', 'Tarih'), col('ref', 'Ref.', 'Ref.'), col('cp', 'Counterparty', 'Karşı taraf'), col('amt', 'Amount', 'Tutar', 'num', p.level < 6 ? 0 : 2), col('ccy', 'Ccy', 'Döviz')];
  return { cols, rows };
}

const GEN = { fx, orderbook, timetable, inventory, statement, ledger };

// ------------------------------------------------------------- question helpers
const mc = (fam, q, choices, answer, explain, cells) => ({ type: 'mc', fam, q, choices, answer, explain, cells });
const num = (fam, q, answer, explain, cells, tol = 0) => ({ type: 'num', fam, q, answer, tol, explain, cells });
// cells matching a condition; when nothing matches, the whole column is the evidence ("none of these")
const where = (t, key, pred) => { const m = t.rows.map((x, k) => (pred(x) ? [k, key] : null)).filter(Boolean); return m.length ? m : t.rows.map((_, k) => [k, key]); };
const strC = (arr) => arr.map((s) => ({ key: String(s), label: String(s) }));
const lbl = (t, key) => t.cols.find((c) => c.key === key).label;
const fmt = (t, ri, key, lang = 'en') => (t.rowDp && ['bid', 'ask'].includes(key) ? fmtN(t.rows[ri][key], t.rows[ri].dp, lang) : cellText(t, ri, key, lang));
export const colDp = (t, ri, key) => { const c = t.cols.find((x) => x.key === key); return t.rowDp && ['bid', 'ask'].includes(key) ? t.rows[ri].dp : (c && c.dp) || 0; };

function qFx(t, r, p) {
  const out = [], R = t.rows;
  const i = r.int(0, R.length - 1);
  out.push(num('cell', L(`What was the ask (selling) quote for ${E(R[i].pair)}?`, `${T(R[i].pair)} için satış kotasyonu neydi?`), R[i].ask, L(`${E(R[i].pair)} ask = ${fmt(t, i, 'ask')}.`, `${T(R[i].pair)} satış = ${fmt(t, i, 'ask', 'tr')}.`), [[i, 'ask']], 10 ** -R[i].dp / 2));
  const mx = R.reduce((a, b, k) => (b.chg > R[a].chg ? k : a), 0), mn = R.reduce((a, b, k) => (b.chg < R[a].chg ? k : a), 0);
  out.push(mc('max', L('Which pair rose the most?', 'En çok yükselen parite hangisiydi?'), strC(r.shuffle([R[mx].pair, ...r.sample(R.filter((_, k) => k !== mx).map((x) => x.pair), Math.min(3, R.length - 1))])), R[mx].pair, L(`${E(R[mx].pair)}: ${fE(R[mx].chg, 2)} %, the highest in the change column.`, `${T(R[mx].pair)}: %${fT(R[mx].chg, 2)}, değişim sütunundaki en yüksek değer.`), [[mx, 'chg']]));
  out.push(mc('min', L('Which pair fell the most?', 'En çok düşen parite hangisiydi?'), strC(r.shuffle([R[mn].pair, ...r.sample(R.filter((_, k) => k !== mn).map((x) => x.pair), Math.min(3, R.length - 1))])), R[mn].pair, L(`${E(R[mn].pair)}: ${fE(R[mn].chg, 2)} %.`, `${T(R[mn].pair)}: %${fT(R[mn].chg, 2)}.`), [[mn, 'chg']]));
  const neg = R.filter((x) => x.chg < 0).length;
  out.push(num('count', L('How many pairs had a negative change?', 'Kaç paritenin değişimi negatifti?'), neg, L(`${E(neg)} rows have a minus sign in the change column.`, `Değişim sütununda ${T(neg)} satırda eksi işareti var.`), where(t, 'chg', (x) => x.chg < 0)));
  if (p.multistep) {
    const j = r.int(0, R.length - 1), sp = round(R[j].ask - R[j].bid, R[j].dp);
    out.push(num('calc', L(`What was the spread (ask − bid) of ${E(R[j].pair)}?`, `${T(R[j].pair)} makası (satış − alış) neydi?`), sp, L(`${fmt(t, j, 'ask')} − ${fmt(t, j, 'bid')} = ${fE(sp, R[j].dp)}.`, `${fmt(t, j, 'ask', 'tr')} − ${fmt(t, j, 'bid', 'tr')} = ${fT(sp, R[j].dp)}.`), [[j, 'bid'], [j, 'ask']], 10 ** -R[j].dp / 2));
  }
  const k2 = r.int(0, R.length - 1);
  out.push(mc('row', L(`Which pair was listed in row ${E(k2 + 1)}?`, `${T(k2 + 1)}. satırda hangi parite vardı?`), strC(r.shuffle([R[k2].pair, ...r.sample(R.filter((_, k) => k !== k2).map((x) => x.pair), Math.min(3, R.length - 1))])), R[k2].pair, L(`Row ${E(k2 + 1)}: ${E(R[k2].pair)}.`, `${T(k2 + 1)}. satır: ${T(R[k2].pair)}.`), [[k2, 'pair']]));
  return out;
}
function qBook(t, r, p) {
  const out = [], R = t.rows;
  out.push(num('cell', L('What was the best bid price?', 'En iyi alış fiyatı neydi?'), R[0].bid, L(`Level 1 bid = ${fE(R[0].bid, 2)}.`, `1. kademe alış = ${fT(R[0].bid, 2)}.`), [[0, 'bid']], 0.001));
  out.push(num('calc', L('What was the spread between the best ask and the best bid?', 'En iyi satış ile en iyi alış arasındaki makas neydi?'), round(R[0].ask - R[0].bid, 2), L(`${fE(R[0].ask, 2)} − ${fE(R[0].bid, 2)} = ${fE(R[0].ask - R[0].bid, 2)}.`, `${fT(R[0].ask, 2)} − ${fT(R[0].bid, 2)} = ${fT(R[0].ask - R[0].bid, 2)}.`), [[0, 'bid'], [0, 'ask']], 0.001));
  const i = r.int(0, R.length - 1);
  out.push(num('cell', L(`What size was offered at ${fE(R[i].ask, 2)}?`, `${fT(R[i].ask, 2)} fiyatında kaç lot satışta bekliyordu?`), R[i].asz, L(`${E(R[i].asz)} lots at level ${E(i + 1)}.`, `${T(i + 1)}. kademede ${T(R[i].asz)} lot.`), [[i, 'ask'], [i, 'asz']]));
  const mx = R.reduce((a, b, k) => (b.bsz > R[a].bsz ? k : a), 0);
  if (R.filter((x) => x.bsz === R[mx].bsz).length === 1) out.push(num('max', L('At which level was the largest bid size?', 'En büyük alış lotu hangi kademedeydi?'), mx + 1, L(`Level ${E(mx + 1)}: ${E(R[mx].bsz)} lots.`, `${T(mx + 1)}. kademe: ${T(R[mx].bsz)} lot.`), [[mx, 'bsz']]));
  if (p.multistep) {
    const k = Math.min(3, R.length);
    const s = R.slice(0, k).reduce((a, b) => a + b.bsz, 0);
    out.push(num('calc', L(`What was the total bid size on the top ${E(k)} levels?`, `İlk ${T(k)} kademedeki toplam alış lotu neydi?`), s, L(`${R.slice(0, k).map((x) => E(x.bsz)).join(' + ')} = ${E(s)}.`, `${R.slice(0, k).map((x) => T(x.bsz)).join(' + ')} = ${T(s)}.`), R.slice(0, k).map((_, j) => [j, 'bsz'])));
  }
  return out;
}
function qTime(t, r, p) {
  const out = [], R = t.rows;
  const i = r.int(0, R.length - 1);
  out.push(mc('cell', L(`When did ${E(R[i].train)} depart?`, `${T(R[i].train)} kaçta kalktı?`), strC(r.shuffle([hm(R[i].dep), hm(R[i].dep + 10), hm(R[i].dep - 15), hm(R[i].arr)].filter((v, k, a) => a.indexOf(v) === k))), hm(R[i].dep), L(`${E(R[i].train)} departed at ${hm(R[i].dep)}.`, `${T(R[i].train)} ${hm(R[i].dep)}'de kalktı.`), [[i, 'train'], [i, 'dep']]));
  const j = r.int(0, R.length - 1);
  out.push(num('cell', L(`From which platform did ${E(R[j].train)} leave?`, `${T(R[j].train)} hangi perondan kalktı?`), R[j].plat, L(`Platform ${E(R[j].plat)}.`, `${T(R[j].plat)}. peron.`), [[j, 'plat']]));
  const dest = R.filter((x) => R.filter((y) => y.to === x.to).length === 1);
  if (dest.length) {
    const d = r.pick(dest), di = R.indexOf(d);
    out.push(mc('row', L(`Which train went to ${E(d.to)}?`, `${T(d.to)} yönüne hangi tren gitti?`), strC(r.shuffle([d.train, ...r.sample(R.filter((x) => x !== d).map((x) => x.train), Math.min(3, R.length - 1))])), d.train, L(`${E(d.train)} → ${E(d.to)}.`, `${T(d.train)} → ${T(d.to)}.`), [[di, 'train'], [di, 'to']]));
  }
  const k = r.int(0, R.length - 1);
  out.push(num('calc', L(`How many minutes did the journey of ${E(R[k].train)} take?`, `${T(R[k].train)} yolculuğu kaç dakika sürdü?`), R[k].arr - R[k].dep, L(`${hm(R[k].arr)} − ${hm(R[k].dep)} = ${E(R[k].arr - R[k].dep)} min.`, `${hm(R[k].arr)} − ${hm(R[k].dep)} = ${T(R[k].arr - R[k].dep)} dk.`), [[k, 'dep'], [k, 'arr']]));
  const longest = R.reduce((a, b, m) => (b.arr - b.dep > R[a].arr - R[a].dep ? m : a), 0);
  if (p.multistep) out.push(mc('max', L('Which train had the longest journey?', 'En uzun yolculuk hangi trenindi?'), strC(r.shuffle([R[longest].train, ...r.sample(R.filter((_, m) => m !== longest).map((x) => x.train), Math.min(3, R.length - 1))])), R[longest].train, L(`${E(R[longest].train)}: ${E(R[longest].arr - R[longest].dep)} min.`, `${T(R[longest].train)}: ${T(R[longest].arr - R[longest].dep)} dk.`), [[longest, 'dep'], [longest, 'arr']]));
  const pl = r.int(1, Math.max(...R.map((x) => x.plat)));
  const onP = R.filter((x) => x.plat === pl).length;
  out.push(num('count', L(`How many trains left from platform ${E(pl)}?`, `${T(pl)}. perondan kaç tren kalktı?`), onP, L(`${E(onP)}.`, `${T(onP)}.`), where(t, 'plat', (x) => x.plat === pl)));
  return out;
}
function qInv(t, r, p) {
  const out = [], R = t.rows;
  const i = r.int(0, R.length - 1);
  out.push(num('cell', L(`How many "${E(R[i].item)}" were in stock?`, `Stokta kaç adet "${T(R[i].item)}" vardı?`), R[i].qty, L(`${E(R[i].qty)}.`, `${T(R[i].qty)}.`), [[i, 'item'], [i, 'qty']]));
  const mn = R.reduce((a, b, k) => (b.qty < R[a].qty ? k : a), 0);
  if (R.filter((x) => x.qty === R[mn].qty).length === 1) out.push(mc('min', L('Which item had the lowest stock?', 'Stoğu en düşük ürün hangisiydi?'), strC(r.shuffle([R[mn].item, ...r.sample(R.filter((_, k) => k !== mn).map((x) => x.item), Math.min(3, R.length - 1))])), R[mn].item, L(`${E(R[mn].item)}: ${E(R[mn].qty)}.`, `${T(R[mn].item)}: ${T(R[mn].qty)}.`), [[mn, 'qty']]));
  const j = r.int(0, R.length - 1);
  out.push(mc('cell', L(`In which bin was "${E(R[j].item)}" stored?`, `"${T(R[j].item)}" hangi raftaydı?`), strC(r.shuffle([R[j].loc, ...r.sample([...new Set(R.map((x) => x.loc))].filter((x) => x !== R[j].loc), 3)])), R[j].loc, L(`Bin ${E(R[j].loc)}.`, `${T(R[j].loc)} rafı.`), [[j, 'loc']]));
  const k = r.int(0, R.length - 1);
  out.push(num('calc', L(`What was the stock value of "${E(R[k].item)}" (qty × unit price)?`, `"${T(R[k].item)}" stok değeri neydi (adet × birim fiyat)?`), round(R[k].qty * R[k].price, 2), L(`${E(R[k].qty)} × ${fE(R[k].price, 2)} = ${fE(R[k].qty * R[k].price, 2)}.`, `${T(R[k].qty)} × ${fT(R[k].price, 2)} = ${fT(R[k].qty * R[k].price, 2)}.`), [[k, 'qty'], [k, 'price']], 0.01));
  const z = R.filter((x) => x.qty === 0).length;
  if (p.level >= 6) out.push(num('count', L('How many items had more than 300 in stock?', 'Kaç üründe stok 300\'den fazlaydı?'), R.filter((x) => x.qty > 300).length, L(`${E(R.filter((x) => x.qty > 300).length)}.`, `${T(R.filter((x) => x.qty > 300).length)}.`), where(t, 'qty', (x) => x.qty > 300)));
  void z;
  return out;
}
function qStat(t, r, p) {
  const out = [], R = t.rows, qk = t.qk;
  const row = (id) => R.findIndex((x) => x.id === id);
  const ri = row('rev');
  const best = qk.reduce((a, b) => (R[ri][b] > R[ri][a] ? b : a), qk[0]);
  out.push(mc('max', L('In which quarter was revenue highest?', 'Hasılat hangi çeyrekte en yüksekti?'), qk.map((k, i) => ({ key: k, label: L(`Q${E(i + 1)}`, `${T(i + 1)}. Çeyrek`) })), best, L(`Q${E(qk.indexOf(best) + 1)}: ${E(R[ri][best])}.`, `${T(qk.indexOf(best) + 1)}. Çeyrek: ${T(R[ri][best])}.`), [[ri, best]]));
  const q = r.pick(qk), li = r.pick(['gp', 'ebit', 'net', 'opex']), lr = row(li);
  out.push(num('cell', L(`What was ${tx(R[lr].line, 'en').toLowerCase()} in Q${E(qk.indexOf(q) + 1)}?`, `${T(qk.indexOf(q) + 1)}. çeyrekte ${tx(R[lr].line, 'tr').toLowerCase()} neydi?`), R[lr][q], L(`${E(R[lr][q])} thousand TL.`, `${T(R[lr][q])} bin TL.`), [[lr, q]]));
  const a = qk[0], b = qk[qk.length - 1], nr = row('net');
  out.push(num('calc', L(`By how much did net profit change from Q1 to Q${E(qk.length)}?`, `Net kâr 1. çeyrekten ${T(qk.length)}. çeyreğe ne kadar değişti?`), R[nr][b] - R[nr][a], L(`${E(R[nr][b])} − ${E(R[nr][a])} = ${E(R[nr][b] - R[nr][a])}.`, `${T(R[nr][b])} − ${T(R[nr][a])} = ${T(R[nr][b] - R[nr][a])}.`), [[nr, a], [nr, b]]));
  if (p.multistep) {
    const qq = r.pick(qk), gm = round((R[row('gp')][qq] / R[ri][qq]) * 100, 1);
    out.push(num('calc', L(`What was the gross margin in Q${E(qk.indexOf(qq) + 1)} (gross profit ÷ revenue, %, one decimal)?`, `${T(qk.indexOf(qq) + 1)}. çeyrekte brüt marj neydi (brüt kâr ÷ hasılat, %, bir ondalık)?`), gm, L(`${E(R[row('gp')][qq])} ÷ ${E(R[ri][qq])} = ${fE(gm, 1)} %.`, `${T(R[row('gp')][qq])} ÷ ${T(R[ri][qq])} = %${fT(gm, 1)}.`), [[row('gp'), qq], [ri, qq]], 0.15));
  }
  return out;
}
function qLedger(t, r, p) {
  const out = [], R = t.rows;
  const i = r.int(0, R.length - 1);
  const cA = t.cols.find((c) => c.key === 'amt');
  out.push(num('cell', L(`What was the amount of ${E(R[i].ref)}?`, `${T(R[i].ref)} işleminin tutarı neydi?`), R[i].amt, L(`${fE(R[i].amt, cA.dp)} ${E(R[i].ccy)}.`, `${fT(R[i].amt, cA.dp)} ${T(R[i].ccy)}.`), [[i, 'ref'], [i, 'amt']], cA.dp ? 0.005 : 0));
  const cps = [...new Set(R.map((x) => x.cp))];
  const cp = r.pick(cps), n = R.filter((x) => x.cp === cp).length;
  out.push(num('count', L(`How many transactions were with ${E(cp)}?`, `${T(cp)} ile kaç işlem vardı?`), n, L(`${E(n)}.`, `${T(n)}.`), where(t, 'cp', (x) => x.cp === cp)));
  const mx = R.reduce((a, b, k) => (b.amt > R[a].amt ? k : a), 0);
  out.push(mc('max', L('Which reference had the largest positive amount?', 'En büyük pozitif tutar hangi referanstaydı?'), strC(r.shuffle([R[mx].ref, ...r.sample(R.filter((_, k) => k !== mx).map((x) => x.ref), Math.min(3, R.length - 1))])), R[mx].ref, L(`${E(R[mx].ref)}: ${fE(R[mx].amt, cA.dp)}.`, `${T(R[mx].ref)}: ${fT(R[mx].amt, cA.dp)}.`), [[mx, 'amt']]));
  const neg = R.filter((x) => x.amt < 0).length;
  out.push(num('count', L('How many outgoing (negative) payments were there?', 'Kaç giden (negatif) ödeme vardı?'), neg, L(`${E(neg)}.`, `${T(neg)}.`), where(t, 'amt', (x) => x.amt < 0)));
  const j = r.int(0, R.length - 1);
  out.push(mc('cell', L(`Who was the counterparty of ${E(R[j].ref)}?`, `${T(R[j].ref)} işleminin karşı tarafı kimdi?`), strC(r.shuffle([R[j].cp, ...r.sample(cps.filter((c) => c !== R[j].cp), Math.min(3, cps.length - 1))])), R[j].cp, L(`${E(R[j].cp)}.`, `${T(R[j].cp)}.`), [[j, 'cp']]));
  return out;
}
const QG = { fx: qFx, orderbook: qBook, timetable: qTime, inventory: qInv, statement: qStat, ledger: qLedger };

// cells that can be worked out from other cells (for the missing-information mode)
function derivable(t) {
  const out = [];
  if (t.kind === 'statement') {
    const idx = (id) => t.rows.findIndex((x) => x.id === id);
    t.qk.forEach((q) => {
      out.push({ cell: [idx('gp'), q], from: [[idx('rev'), q], [idx('cogs'), q]], rule: L('Gross profit = revenue − cost of sales', 'Brüt kâr = hasılat − satışların maliyeti') });
      out.push({ cell: [idx('ebit'), q], from: [[idx('gp'), q], [idx('opex'), q]], rule: L('Operating profit = gross profit − operating expenses', 'Faaliyet kârı = brüt kâr − faaliyet giderleri') });
      out.push({ cell: [idx('net'), q], from: [[idx('ebit'), q], [idx('int'), q], [idx('tax'), q]], rule: L('Net profit = operating profit − interest − tax', 'Net kâr = faaliyet kârı − faiz − vergi') });
    });
  } else if (t.kind === 'orderbook') {
    t.rows.forEach((_, i) => { if (i > 0) out.push({ cell: [i, 'bid'], from: [[i - 1, 'bid']], rule: L(`Each bid level is one tick (${E(t.tick)}) below the level above`, `Her alış kademesi bir üstünden bir adım (${T(t.tick)}) aşağıdadır`) }); });
  } else if (t.kind === 'inventory' && t.cols.some((c) => c.key === 'value')) {
    t.rows.forEach((_, i) => out.push({ cell: [i, 'value'], from: [[i, 'qty'], [i, 'price']], rule: L('Value = qty × unit price', 'Değer = adet × birim fiyat') }));
  } else if (t.kind === 'timetable') {
    t.rows.forEach((_, i) => out.push({ cell: [i, 'plat'], from: [], rule: L('No rule — recall it from the observation', 'Kural yok — gözlemden hatırla'), memory: true }));
  }
  return out;
}

// ------------------------------------------------------------- public API
// modes: direct · recall · missing · change · reconstruct
export function makeTable(kind, seed, level, mode = 'recall') {
  const p = levelParams(level);
  const r = rng(seed);
  const base = GEN[kind](r, p);
  const t = { kind, seed, level, mode, ...base };
  t.fmt = (ri, key, lang = 'en') => fmt(t, ri, key, lang);
  if (mode === 'change') {
    const B = JSON.parse(JSON.stringify(base.rows));
    const numCols = t.cols.filter((c) => c.type === 'num' && c.key !== 'lvl');
    const changes = [];
    const used = new Set();
    for (let i = 0; i < p.changes; i++) {
      const ri = r.int(0, B.length - 1), c = r.pick(numCols.length ? numCols : t.cols.slice(1));
      const k = `${ri}:${c.key}`; if (used.has(k)) continue; used.add(k);
      const old = B[ri][c.key];
      if (typeof old === 'number') {
        const dp = t.rowDp && ['bid', 'ask'].includes(c.key) ? B[ri].dp : c.dp;
        const step = 10 ** -dp;
        B[ri][c.key] = round(old + (p.subtle ? step * r.pick([1, -1, 9]) : step * r.int(2, 40) * (r.chance(0.5) ? 1 : -1) + (dp ? 0 : 0)), dp);
        if (B[ri][c.key] === old) B[ri][c.key] = round(old + step, dp);
      } else B[ri][c.key] = old + '*';
      changes.push({ cell: [ri, c.key], from: old, to: B[ri][c.key] });
    }
    const tb = { ...t, rows: B };
    const q = { id: 'q0', type: 'cells', fam: 'change', q: L(`Table B differs from table A in ${E(changes.length)} cell(s). Tap every changed cell in table B.`, `B tablosu A tablosundan ${T(changes.length)} hücrede farklı. B tablosunda değişen her hücreye dokun.`), answer: changes.map((c) => `${c.cell[0]}:${c.cell[1]}`), cells: changes.map((c) => c.cell),
      explain: L(changes.map((c) => `Row ${c.cell[0] + 1}, ${tx(lbl(t, c.cell[1]), 'en')}: ${fmt(t, c.cell[0], c.cell[1])} → ${fmt(tb, c.cell[0], c.cell[1])}.`).join(' '), changes.map((c) => `${c.cell[0] + 1}. satır, ${tx(lbl(t, c.cell[1]), 'tr')}: ${fmt(t, c.cell[0], c.cell[1], 'tr')} → ${fmt(tb, c.cell[0], c.cell[1], 'tr')}.`).join(' ')) };
    tb.fmt = (ri, key, lang = 'en') => fmt(tb, ri, key, lang);
    return { ...t, B: tb, changes, questions: [q] };
  }
  if (mode === 'missing') {
    const cand = derivable(t);
    const k = Math.min(cand.length, 2 + Math.floor(p.level / 5));
    const picks = r.sample(cand.filter((c) => !c.memory) .length ? cand.filter((c) => !c.memory) : cand, k);
    const hidden = picks.map((c) => c.cell);
    const hset = new Set(hidden.map(([a, b]) => `${a}:${b}`));
    // never hide a cell that is needed to work out another hidden cell
    const ok = picks.filter((c) => !c.from.some(([a, b]) => hset.has(`${a}:${b}`)));
    const qs = ok.map((c, i) => {
      const [ri, key] = c.cell;
      const colD = t.cols.find((x) => x.key === key);
      return { id: `q${i}`, type: 'num', fam: c.memory ? 'cell' : 'missing', q: L(`Row ${E(ri + 1)} · ${tx(colD.label, 'en')}: what is the hidden value?`, `${T(ri + 1)}. satır · ${tx(colD.label, 'tr')}: gizli değer nedir?`), answer: t.rows[ri][key], tol: colD.dp ? 10 ** -colD.dp : 0,
        explain: L(`${tx(c.rule, 'en')}: ${fmt(t, ri, key)}.`, `${tx(c.rule, 'tr')}: ${fmt(t, ri, key, 'tr')}.`), cells: [c.cell, ...c.from] };
    });
    return { ...t, hidden: ok.map((c) => c.cell), questions: qs };
  }
  if (mode === 'reconstruct') {
    const ri = r.int(0, t.rows.length - 1);
    const numC = t.cols.filter((c) => c.type === 'num' || c.type === 'time');
    const qs = numC.map((c, i) => ({ id: `q${i}`, type: c.type === 'time' ? 'text' : 'num', fam: 'reconstruct', q: L(`Rebuild row ${E(ri + 1)} (${fmt(t, ri, t.cols[0].key)}) — ${tx(c.label, 'en')}:`, `${T(ri + 1)}. satırı yeniden kur (${fmt(t, ri, t.cols[0].key, 'tr')}) — ${tx(c.label, 'tr')}:`),
      answer: c.type === 'time' ? hm(t.rows[ri][c.key]) : t.rows[ri][c.key], tol: c.dp ? 10 ** -(t.rowDp && ['bid', 'ask'].includes(c.key) ? t.rows[ri].dp : c.dp) / 2 : 0,
      explain: L(`It was ${fmt(t, ri, c.key)}.`, `${fmt(t, ri, c.key, 'tr')} idi.`), cells: [[ri, c.key]] }));
    return { ...t, questions: qs.slice(0, 5) };
  }
  let qs = QG[kind](t, r, p);
  qs = r.shuffle(qs).slice(0, Math.max(3, Math.min(qs.length, p.questions)));
  qs.forEach((q, i) => (q.id = `q${i}`));
  return { ...t, questions: qs };
}
