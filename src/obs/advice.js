// 11.6 One skill suggestion from the user's own attempt records (Observation Lab).
// Only first attempts on new exercises count ("new questions"); replays and same-skill drills do not.
// A suggestion is made only when the records support it; otherwise a short starter round is offered.
import { L } from './core.js';

const NEW = (h) => (h.att ? h.att === 'first' : h.first !== false && !h.review);

// what kind of confusion the explanation engine recorded, and the matching practice
const CONF = {
  'adjacent-row': { what: L('you wrote the value from the neighbouring row', 'komşu satırdaki değeri yazdın'), drill: L('row tracking', 'satır takibi') },
  'same-column': { what: L('you wrote a value from another row of the same column', 'aynı sütunda başka bir satırın değerini yazdın'), drill: L('row tracking', 'satır takibi') },
  'same-row': { what: L('you wrote another column of the right row', 'doğru satırın başka bir sütununu yazdın'), drill: L('column tracking', 'sütun takibi') },
  'other-row': { what: L('you chose a different row', 'başka bir satırı seçtin'), drill: L('row tracking', 'satır takibi') },
  elsewhere: { what: L('you wrote a value from elsewhere in the table', 'tablonun başka bir yerindeki değeri yazdın'), drill: L('cell tracking', 'hücre takibi') },
  absent: { what: L('your number was not in the table at all', 'yazdığın sayı tabloda hiç yoktu'), drill: L('number recall', 'sayı hatırlama') },
};

export function skillAdvice(obs, { window = 20, minQuestions = 8 } = {}) {
  const hist = ((obs && obs.history) || []).filter(NEW);
  const items = [];
  for (let i = hist.length - 1; i >= 0 && items.length < window; i--) {
    const h = hist[i];
    for (let k = (h.per || []).length - 1; k >= 0 && items.length < window; k--) items.push({ ...h.per[k], id: h.id, t: h.t, kind: h.kind, level: h.level });
  }
  if (items.length < minQuestions) return { kind: 'start', n: items.length, basis: items };
  const wrong = items.filter((x) => !x.ok);
  if (!wrong.length) return { kind: 'clean', n: items.length, basis: items };
  // the most frequent recorded confusion (needs at least 2 cases and at least 40 % of the wrong answers)
  const byConf = {};
  wrong.forEach((x) => { if (x.conf && CONF[x.conf]) (byConf[x.conf] = byConf[x.conf] || []).push(x); });
  const top = Object.entries(byConf).sort((a, b) => b[1].length - a[1].length)[0];
  if (top && top[1].length >= 2 && top[1].length >= 0.4 * wrong.length) {
    const tpl = mostCommon(top[1].map((x) => x.tpl).filter(Boolean));
    const from = top[1].find((x) => x.tpl === tpl) || top[1][0];
    return { kind: 'conf', n: items.length, wrong, conf: top[0], hits: top[1], tpl, from: from.id, info: CONF[top[0]], basis: items };
  }
  // otherwise: the question type missed most often
  const tpls = wrong.map((x) => x.tpl).filter(Boolean);
  const tpl = mostCommon(tpls);
  if (tpl && tpls.filter((x) => x === tpl).length >= 2) {
    const hits = wrong.filter((x) => x.tpl === tpl);
    return { kind: 'tpl', n: items.length, wrong, tpl, hits, from: hits[0].id, basis: items };
  }
  return { kind: 'spread', n: items.length, wrong, basis: items };
}
function mostCommon(xs) {
  const c = {}; let best = null;
  xs.forEach((x) => { c[x] = (c[x] || 0) + 1; if (best == null || c[x] > c[best]) best = x; });
  return best;
}
