// 4-point rubric for open answers; transparent text checks, the learner can override every tick.
const STOP = new Set('ve veya ile ama için gibi daha çok bir bu şu o da de ki mi mı mu mü olan olarak kadar sonra önce göre kendi her hiç değil ise ise eğer gibi diye this that with from have they them their about which when what into than then also only very more most such'.split(' '));
const norm = (s) => (s || '').toLocaleLowerCase('tr').replace(/[^\p{L}\p{N} ]/gu, ' ');
const keyWords = (s) => [...new Set(norm(s).split(/\s+/).filter((w) => w.length > 3 && !STOP.has(w)))];
const stem = (w) => w.slice(0, Math.max(4, w.length - 3));
const W = (re) => new RegExp(`(?<![\\p{L}])(${re})`, 'iu');
const OVER = W('kesinlikle|kesin olarak|kanıtlar|kanıtıdır|her zaman|asla|mutlaka|hiç şüphesiz|definitely|always|never|proves|certainly');
const CONTEXT = W('bağlam|durum|ortam|kişiye göre|temel çizgi|küme|eğer|ancak|ama |kültür|context|baseline|cluster|unless|depends');
const ALT = W('başka|alternatif|olabilir|belki|sor|kontrol|doğrula|yorgun|üşü|other|might|could|maybe|check|ask');

export const RUBRIC = [
  { k: 'point', l: 'States the card’s main point', d: 'Uses the key ideas of the book’s answer.' },
  { k: 'context', l: 'Names a condition or context', d: 'When it holds: context, baseline, cluster.' },
  { k: 'calibrated', l: 'Does not over-claim', d: 'No “always”, “proves”, “definitely”.' },
  { k: 'alternative', l: 'Gives an alternative or a check', d: 'Another explanation, or how to verify.' },
];

export function autoScore(text, card) {
  const kw = keyWords(card.back).slice(0, 14);
  const mine = norm(text);
  const hit = kw.filter((w) => mine.includes(stem(w)));
  return {
    hit,
    kw,
    point: kw.length ? hit.length / kw.length >= 0.3 : false,
    context: CONTEXT.test(text),
    calibrated: text.trim().length > 15 && !OVER.test(text),
    alternative: ALT.test(text),
  };
}

