// Number formatting and parsing for the Observation Lab, in the training language.
// Turkish: 1.200 and 98,30 · English: 1,200 and 98.30. Grouping starts at four digits.

export const decimalsOf = (v) => { const s = String(v); const i = s.indexOf('.'); return i < 0 ? 0 : s.length - i - 1; };

export function fmtN(v, dp = 0, lang = 'en') {
  if (v == null || v === '' || !Number.isFinite(Number(v))) return v == null ? '' : String(v);
  const n = Number(v);
  const s = Math.abs(n).toFixed(dp);
  const [int, dec] = s.split('.');
  const g = lang === 'tr' ? '.' : ',', d = lang === 'tr' ? ',' : '.';
  const grouped = int.length > 3 ? int.replace(/\B(?=(\d{3})+(?!\d))/g, g) : int;
  const sign = n < 0 && Number(s) !== 0 ? '−' : '';
  return sign + grouped + (dec ? d + dec : '');
}

// a number inside a sentence: integers are grouped, other numbers keep their own decimals; text passes through
export const tn = (lang) => (v) => (typeof v === 'number' && Number.isFinite(v) ? fmtN(v, Number.isInteger(v) ? 0 : decimalsOf(v), lang) : v);

// Parse what a person typed. Same rules in both languages:
//  · both separators present → the last one is the decimal mark (1.200,50 · 1,200.50)
//  · one kind only, in groups of exactly three digits (1.200 · 12,500 · 1.250.000) → thousands
//  · otherwise that separator is the decimal mark (98,30 · 98.30 · 1.0812)
// Returns NaN for anything that is not a number (so it can be stored as "invalid", not as wrong).
export function parseNum(v) {
  if (v == null) return NaN;
  if (typeof v === 'number') return v;
  let s = String(v).trim().replace(/[\s\u00a0\u202f']/g, '').replace(/^[−–]/, '-').replace(/^\+/, '');
  s = s.replace(/^%/, '');
  if (!s || !/^-?[\d.,]+%?$/.test(s)) return NaN;
  s = s.replace(/%$/, '');
  const hasDot = s.includes('.'), hasComma = s.includes(',');
  if (hasDot && hasComma) {
    const dec = s.lastIndexOf('.') > s.lastIndexOf(',') ? '.' : ',';
    s = s.split(dec === '.' ? ',' : '.').join('');
    if (dec === ',') s = s.replace(',', '.');
  } else if (hasDot || hasComma) {
    const sep = hasDot ? '.' : ',';
    if (new RegExp(`^-?[1-9]\\d{0,2}(\\${sep}\\d{3})+$`).test(s)) s = s.split(sep).join('');
    else if (s.split(sep).length === 2) s = s.replace(sep, '.');
    else return NaN;
  }
  if (!/^-?(\d+(\.\d+)?|\.\d+)$/.test(s)) return NaN;
  return Number(s);
}
