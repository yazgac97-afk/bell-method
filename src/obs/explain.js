// Answer-aware explanations for table questions, built only from the exercise's own data.
// For a wrong number we look for where that number actually is in the table (same column first, nearest row,
// then the same row, then anywhere) and say so; for a wrong choice we show the chosen row's value.
// Nothing here guesses at causes ("you were distracted") — only what the table shows.
import { L, tx } from './core.js';
import { fmtN, parseNum, decimalsOf } from './numfmt.js';

// what a row is called, per table kind: the anchor column and the noun that carries the Turkish case ending
const ANCHOR = {
  orderbook: (key) => (key === 'bsz' || key === 'bid' ? 'bid' : 'ask'),
  fx: () => 'pair', timetable: () => 'train', inventory: () => 'item', ledger: () => 'ref', statement: () => 'line',
};
const UNIT = { bsz: L('lots', 'lot'), asz: L('lots', 'lot') };
const unit1 = (key, lang) => (UNIT[key] ? ` ${UNIT[key][lang]}` : '');

const colOf = (t, key) => t.cols.find((c) => c.key === key);
const dpOf = (t, ri, key) => { const c = colOf(t, key); return t.rowDp && ['bid', 'ask'].includes(key) ? t.rows[ri].dp : (c && c.dp) || 0; };
const same = (t, ri, key, v) => { const x = t.rows[ri][key]; return typeof x === 'number' && Math.abs(x - v) <= 10 ** -dpOf(t, ri, key) / 2 + 1e-9; };
const val = (t, ri, key, lang) => (typeof t.rows[ri][key] === 'number' ? fmtN(t.rows[ri][key], dpOf(t, ri, key), lang) : tx(t.rows[ri][key], lang));

// "the 98,25 price on the row above" — the row's name in a sentence, with the dative ending on the noun
function rowName(t, ri, key, lang) {
  const a = (ANCHOR[t.kind] || (() => null))(key);
  if (!a) return lang === 'tr' ? `${ri + 1}. satıra` : `row ${ri + 1}`;
  const name = val(t, ri, a, lang);
  if (lang === 'tr') return { orderbook: `${name} fiyatına`, fx: `${name} paritesine`, timetable: `${name} trenine`, inventory: `“${name}” ürününe`, ledger: `${name} işlemine`, statement: `“${name}” kalemine` }[t.kind];
  return { orderbook: `the ${name} price`, fx: name, timetable: `train ${name}`, inventory: `“${name}”`, ledger: name, statement: `“${name}”` }[t.kind];
}
const rel = (d, ri, lang) => (lang === 'tr' ? (d === -1 ? 'bir üst satırdaki' : d === 1 ? 'bir alt satırdaki' : `${ri + 1}. satırdaki`) : (d === -1 ? 'on the row above' : d === 1 ? 'on the row below' : `on row ${ri + 1}`));

// returns { text: {en,tr}, near: [[ri,key]...], conf } or null when the table cannot say more than the stored explanation
export function missOf(t, q, raw) {
  if (!t || !t.rows || !q || t.mode === 'change' || t.mode === 'compare') return null;
  if (q.type === 'num') return numMiss(t, q, raw);
  if (q.type === 'mc') return choiceMiss(t, q, raw);
  return null;
}

function numMiss(t, q, raw) {
  const v = parseNum(raw);
  if (!Number.isFinite(v)) return null;
  // "at which level was the largest bid size?" — say what the chosen level held
  if (t.kind === 'orderbook' && (q.fam === 'max' || q.fam === 'min') && (q.cells || []).length) {
    const key = q.cells[0][1], ri = Math.round(v) - 1;
    if (!(ri >= 0 && ri < t.rows.length) || ri !== v - 1) return null;
    const right = q.cells[0][0];
    return { conf: 'other-row', near: [[ri, key]], text: L(`Level ${ri + 1} had ${val(t, ri, key, 'en')}${unit1(key, 'en')}; level ${right + 1} had ${val(t, right, key, 'en')}${unit1(key, 'en')}.`, `${ri + 1}. kademede ${val(t, ri, key, 'tr')}${unit1(key, 'tr')} vardı; ${right + 1}. kademede ${val(t, right, key, 'tr')}${unit1(key, 'tr')}.`) };
  }
  // only value-recall questions point at a cell; counts and calculations keep their own worked explanation
  if (!['cell', 'missing', 'reconstruct', 'row'].includes(q.fam)) return null;
  const cells = q.cells || [];
  const target = cells.find(([ri, key]) => same(t, ri, key, q.answer)) || null;
  const keyT = target ? target[1] : cells.length ? cells[cells.length - 1][1] : null;
  const riT = target ? target[0] : cells.length ? cells[0][0] : 0;
  const numCols = t.cols.filter((c) => c.type === 'num' && c.key !== 'lvl').map((c) => c.key);
  const hits = [];
  t.rows.forEach((_, ri) => numCols.forEach((key) => { if (same(t, ri, key, v) && !(target && ri === target[0] && key === target[1])) hits.push([ri, key]); }));
  const rank = ([ri, key]) => (key === keyT ? Math.abs(ri - riT) : ri === riT ? 100 : 1000 + Math.abs(ri - riT));
  hits.sort((a, b) => rank(a) - rank(b));
  const answerText = (lang) => `${fmtN(q.answer, q.dp ?? 0, lang)}${keyT ? unit1(keyT, lang) : ''}`;
  const yours = (lang, key, ri) => `${key != null ? val(t, ri, key, lang) : fmtN(v, 0, lang)}${key ? unit1(key, lang) : ''}`;
  const lead = (lang) => (lang === 'tr' ? `Doğru cevap ${answerText(lang)}.` : `The correct answer is ${answerText(lang)}.`);
  if (!hits.length) {
    const vText = (lang) => fmtN(v, decimalsOf(v), lang) + (keyT ? unit1(keyT, lang) : '');
    return { conf: 'absent', near: [], text: L(`${lead('en')} ${vText('en')} does not appear anywhere in the table.`, `${lead('tr')} ${vText('tr')} tabloda hiçbir hücrede yoktu.`) };
  }
  const [ri, key] = hits[0];
  const a = (ANCHOR[t.kind] || (() => null))(key);
  if (key === keyT) {
    const d = ri - riT;
    const near = a && a !== key ? [[ri, a], [ri, key]] : [[ri, key]];
    return {
      conf: Math.abs(d) === 1 ? 'adjacent-row' : 'same-column',
      near,
      text: L(`${lead('en')} ${yours('en', key, ri)} belonged to ${rowName(t, ri, key, 'en')} ${rel(d, ri, 'en')}.`, `${lead('tr')} ${yours('tr', key, ri)} ${rel(d, ri, 'tr')} ${rowName(t, ri, key, 'tr')} aitti.`),
    };
  }
  const col = colOf(t, key);
  if (ri === riT) return {
    conf: 'same-row', near: [[ri, key]],
    text: L(`${lead('en')} ${yours('en', key, ri)} was the “${tx(col.label, 'en')}” value on the same row.`, `${lead('tr')} ${yours('tr', key, ri)} aynı satırdaki “${tx(col.label, 'tr')}” sütununun değeriydi.`),
  };
  return {
    conf: 'elsewhere', near: [[ri, key]],
    text: L(`${lead('en')} ${yours('en', key, ri)} was in the “${tx(col.label, 'en')}” column of row ${ri + 1}.`, `${lead('tr')} ${yours('tr', key, ri)} ${ri + 1}. satırın “${tx(col.label, 'tr')}” sütunundaydı.`),
  };
}

function choiceMiss(t, q, chosen) {
  if (chosen == null || chosen === q.answer) return null;
  const cells = q.cells || [];
  if (!cells.length) return null;
  const textCols = t.cols.filter((c) => c.type === 'text').map((c) => c.key);
  const rowOfKey = (k) => { for (const c of textCols) { const i = t.rows.findIndex((r) => r[c] === k); if (i >= 0) return [i, c]; } return null; };
  const mine = rowOfKey(chosen), right = rowOfKey(q.answer);
  if (!mine) return null;
  const valueKey = cells[0][1];
  const label = (k) => { const c = q.choices.find((x) => x.key === k); return c ? c.label : L(String(k), String(k)); };
  if (valueKey === mine[1] || !colOf(t, valueKey) || colOf(t, valueKey).type === 'text') {
    // the question was about a row (e.g. "which pair was in row 4?"): say where the chosen one really was
    return { conf: 'row', near: [[mine[0], mine[1]]], text: L(`You chose ${tx(label(chosen), 'en')}, which was on row ${mine[0] + 1}.`, `Seçtiğin ${tx(label(chosen), 'tr')} ${mine[0] + 1}. satırdaydı.`) };
  }
  const col = colOf(t, valueKey);
  const rv = right ? right[0] : cells[0][0];
  return {
    conf: 'other-row', near: [[mine[0], valueKey]],
    text: L(`You chose ${tx(label(chosen), 'en')}: ${tx(col.label, 'en')} ${val(t, mine[0], valueKey, 'en')}. The correct answer, ${tx(label(q.answer), 'en')}, had ${val(t, rv, valueKey, 'en')}.`,
      `Seçtiğin ${tx(label(chosen), 'tr')}: ${tx(col.label, 'tr')} ${val(t, mine[0], valueKey, 'tr')}. Doğru cevap ${tx(label(q.answer), 'tr')}: ${val(t, rv, valueKey, 'tr')}.`),
  };
}
