// Bayesian reasoning maths + scenario generators (pure; unit-tested in tests/bayes.test.mjs).
//   P(H|E) = P(E|H)·P(H) / [P(E|H)·P(H) + P(E|¬H)·P(¬H)]
//   posterior odds = prior odds × likelihood ratio,  LR = P(E|H) / P(E|¬H)

export function posterior(prior, pEH, pEnH) {
  const num = pEH * prior, den = num + pEnH * (1 - prior);
  return den === 0 ? prior : num / den;
}
export const odds = (p) => p / (1 - p);
export const prob = (o) => o / (1 + o);
export const lr = (pEH, pEnH) => pEH / pEnH;
export function updateOdds(prior, LR) { return prob(odds(prior) * LR); }
// n reports with the same likelihood ratio: independent ones multiply the odds n times; reports that all
// relay one shared source carry that source's information once, however often it is repeated
export function combineLR(prior, LR, n, shared) { return updateOdds(prior, shared ? LR : LR ** n); }

// mulberry32 — deterministic rounds so a scenario can be replayed / reviewed
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const pick = (r, a) => a[Math.floor(r() * a.length)];
const between = (r, lo, hi, step = 1) => Math.round((lo + r() * (hi - lo)) / step) * step;

// Everyday Bell-style inference problems. h = hypothesis, e = observed clue. Ranges keep the numbers plausible.
const TEMPLATES = [
  { ht: 'ziyaretçi sigara içiyor', et: 'sağ işaret ve orta parmakta sarı lekeler', popt: 'yetişkin ziyaretçiler', h: 'the visitor is a smoker', e: 'yellow stains on the right index and middle fingers', prior: [10, 30], sens: [55, 80], fpr: [2, 8], pop: 'adult visitors' },
  { ht: 'meslektaş gitar çalıyor', et: 'sol parmak uçlarında sert nasırlar', popt: 'ofis çalışanları', h: 'the colleague plays the guitar', e: 'hard calluses on the left fingertips', prior: [3, 12], sens: [70, 90], fpr: [2, 6], pop: 'office colleagues' },
  { ht: 'yabancının köpeği var', et: 'pantolon paçalarında açık renk kısa tüyler', popt: 'banliyö trenindeki yolcular', h: 'the stranger owns a dog', e: 'pale short hairs on the trouser legs', prior: [20, 40], sens: [40, 70], fpr: [5, 15], pop: 'people on a commuter train' },
  { ht: 'misafir deniz tatilinden yeni dönmüş', et: 'bilekte taze bir bronz izi', popt: 'Kasım\'daki bir akşam yemeğinin misafirleri', h: 'the guest has just come back from a beach holiday', e: 'a fresh tan line at the wrist', prior: [4, 15], sens: [50, 75], fpr: [5, 12], pop: 'guests at a November dinner' },
  { ht: 'dışarıda yağmur yağıyor', et: 'biri damlayan bir şemsiyeyle içeri giriyor', popt: 'şehir lobisindeki anlar', h: 'it is raining outside', e: 'a person walks in with a dripping umbrella', prior: [10, 35], sens: [80, 95], fpr: [1, 5], pop: 'moments in a city lobby' },
  { ht: 'masraf beyanı sahte', et: 'denetim kuralı beyanı işaretliyor', popt: 'masraf beyanları', h: 'the expense claim is fraudulent', e: 'the audit rule flags the claim', prior: [1, 5], sens: [80, 95], fpr: [3, 10], pop: 'expense claims' },
  { ht: 'tanık mavi bir araba gördü', et: 'turuncu sokak lambası altında tanık \'maviydi\' diyor', popt: 'o sokaktan gece geçen arabalar', h: 'the witness saw a blue car', e: 'the witness says "it was blue" under orange street light', prior: [10, 25], sens: [60, 80], fpr: [15, 30], pop: 'cars on that street at night' },
  { ht: 'yeni müşteri solak', et: 'saatini sağ bileğinde takıyor', popt: 'müşteriler', h: 'the new client is left-handed', e: 'their watch is on the right wrist', prior: [8, 12], sens: [50, 70], fpr: [5, 12], pop: 'clients' },
  { ht: 'e-posta bir oltalama girişimi', et: 'gönderen alan adında tek harf hatası var', popt: 'gelen kutundaki e-postalar', h: 'the email is a phishing attempt', e: 'the sender domain is misspelled by one letter', prior: [1, 6], sens: [35, 60], fpr: [0.5, 2], pop: 'emails in your inbox', step: 0.5 },
  { ht: 'koşucu maratona hazırlanmış', et: 'GPS spor saati ve ince yapı', popt: 'bir kafedeki insanlar', h: 'the runner has trained for a marathon', e: 'a GPS sports watch and lean build', prior: [3, 10], sens: [60, 85], fpr: [8, 20], pop: 'people at a café' },
  { ht: 'müzakerecinin kesin bir son tarihi var', et: 'sürekli saate bakıyor', popt: 'müzakere toplantıları', h: 'the negotiator has a firm deadline', e: 'they keep checking the time', prior: [20, 45], sens: [45, 70], fpr: [15, 30], pop: 'negotiation meetings' },
  { ht: 'öğrenci bütün gece uyumamış', et: 'kızarmış gözler ve tekrar tekrar esneme', popt: 'sabah 9 dersindeki öğrenciler', h: 'the student stayed up all night', e: 'red eyes and repeated yawning', prior: [10, 25], sens: [60, 85], fpr: [10, 25], pop: 'students at a 9 am lecture' },
];

export function scenario(seed) {
  const r = rng(seed);
  const t = pick(r, TEMPLATES);
  const st = t.step || 1;
  const prior = between(r, t.prior[0], t.prior[1]) / 100;
  const sens = between(r, t.sens[0], t.sens[1]) / 100;
  const fpr = between(r, t.fpr[0], t.fpr[1], st) / 100;
  const post = posterior(prior, sens, fpr);
  return { seed, ...t, prior, sens, fpr, post, LR: lr(sens, fpr) };
}

// natural frequencies out of N people: true positives, false positives, missed
export function frequencies(sc, N = 1000) {
  const withH = Math.round(N * sc.prior);
  const tp = Math.round(withH * sc.sens), fn = withH - tp;
  const fp = Math.round((N - withH) * sc.fpr);
  return { N, withH, tp, fn, fp, tn: N - withH - fp, clue: tp + fp };
}

// what kind of mistake an estimate shows (feedback, not a grade)
export function diagnose(sc, est) {
  const e = est / 100;
  if (Math.abs(e - sc.post) <= 0.05) return 'close';
  if (Math.abs(e - sc.sens) <= 0.05 && Math.abs(sc.sens - sc.post) > 0.1) return 'base-rate-neglect';
  if (Math.abs(e - sc.prior) <= 0.05 && Math.abs(sc.prior - sc.post) > 0.1) return 'ignored-evidence';
  if (e > sc.post) return 'too-high';
  return 'too-low';
}

// Sequential case: one hypothesis, several clues. `dup` marks a clue that repeats the information of an earlier one
// (same source), so it should not be counted as independent evidence.
const CASES = [
  { ht: "ofis kapısını dün gece kilitsiz bırakan Bay Ward'dı", popt: 'beş kişinin anahtarı vardı', ctr: ["Güvenlik kaydı, son çıkışı 21:40'ta Ward'ın kartla yaptığını gösteriyor.", 'Ward dikkatli biri olarak bilinir; iki yılda bir kez bile kapıyı açık bırakmadı.', "Ward'ın paltosu bu sabah hâlâ askıdaydı — aceleyle çıkmış.", "İkinci bir rapor Ward'ın son çıkan olduğunu söylüyor — aynı güvenlik kaydından kopyalanmış."], h: 'Mr Ward was the one who left the office door unlocked last night', prior: 0.2, pop: 'five people had a key',
    clues: [
      { t: 'The security log shows Ward badged out last, at 21:40.', pEH: 0.9, pEnH: 0.25 },
      { t: 'Ward is known to be careful; in two years he never left a door open.', pEH: 0.3, pEnH: 0.6 },
      { t: "Ward's coat was still on the hook this morning — he left in a hurry.", pEH: 0.6, pEnH: 0.2 },
      { t: 'A second report says Ward badged out last — it was copied from the same security log.', pEH: 0.9, pEnH: 0.25, dup: 0 },
    ] },
  { ht: 'yeni tedarikçi mali sıkıntıda', popt: 'bu büyüklükteki tedarikçiler', ctr: ['60 gün yerine 15 günde ödeme istediler.', 'En kıdemli iki mühendisleri geçen ay ayrıldı.', 'Bir sektör dergisi yeni ürün serilerini övdü.', 'Rakip bir satışçı "herkes sıkıntıda olduklarını biliyor" diyor.'], h: 'the new supplier is in financial trouble', prior: 0.15, pop: 'suppliers of that size',
    clues: [
      { t: 'They asked to be paid in 15 days instead of 60.', pEH: 0.7, pEnH: 0.2 },
      { t: 'Their two most senior engineers left last month.', pEH: 0.5, pEnH: 0.15 },
      { t: 'A trade magazine praised their new product line.', pEH: 0.3, pEnH: 0.4 },
      { t: 'A rival salesman tells you "everyone knows they are in trouble".', pEH: 0.6, pEnH: 0.4 },
    ] },
  { ht: 'arkadaşın yeni bir ilişkiye başladı', popt: 'herhangi bir aydaki arkadaşlar', ctr: ['Telefonuna her zamankinden çok daha sık bakıp gülümsüyor.', 'Cuma buluşmasını iki kez iptal etti — "meşgulüm".', 'Bir akşamda iki kez hiç duymadığın bir isimden bahsediyor.', 'Diğer arkadaşın da telefona gülümsemeyi fark ettiğini söylüyor — aynı akşam.'], h: 'your friend has started a new relationship', prior: 0.1, pop: 'friends in a given month',
    clues: [
      { t: 'They check their phone and smile far more than usual.', pEH: 0.7, pEnH: 0.25 },
      { t: 'They cancelled Friday drinks twice — "busy".', pEH: 0.6, pEnH: 0.3 },
      { t: 'They mention a name you have never heard, twice in one evening.', pEH: 0.5, pEnH: 0.1 },
      { t: 'Your other friend says they noticed the phone smiling too — at the same evening.', pEH: 0.7, pEnH: 0.25, dup: 0 },
    ] },
  { ht: 'ev bakıcısı, ev sahipleri yokken parti verdi', popt: 'ev bakıcılığı işleri', ctr: ['Bulaşık makinesinde on bir şarap kadehi vardı.', 'Geri dönüşüm kutusu boş şişelerle doluydu.', 'Bir komşu cumartesi gecesi yüksek sesli müzikten bahsediyor.', 'Bakıcı bütün hafta sonu tek başına film izlediğini söylüyor.'], h: 'the house-sitter had a party while the owners were away', prior: 0.1, pop: 'house-sitting jobs',
    clues: [
      { t: 'Eleven wine glasses were in the dishwasher.', pEH: 0.7, pEnH: 0.1 },
      { t: 'The recycling bin was full of empty bottles.', pEH: 0.8, pEnH: 0.15 },
      { t: 'A neighbour mentions loud music on Saturday night.', pEH: 0.6, pEnH: 0.1 },
      { t: 'The sitter says they watched films alone all weekend.', pEH: 0.6, pEnH: 0.8 },
    ] },
];

export function seqCase(i) {
  const c = CASES[((i % CASES.length) + CASES.length) % CASES.length];
  let p = c.prior;
  const steps = c.clues.map((cl) => {
    const indep = cl.dup == null;
    const naive = posterior(p, cl.pEH, cl.pEnH);
    if (indep) p = naive;
    return { ...cl, LR: lr(cl.pEH, cl.pEnH), after: p, naiveAfter: naive, indep };
  });
  return { ...c, steps, n: CASES.length };
}
export const caseCount = () => CASES.length;

// 10.0: deterministic verification. The posterior shown to the learner is recomputed three
// independent ways (Bayes' formula, odds × likelihood ratio, natural frequencies out of 100 000)
// and the scenario is only marked "verified" when all three agree.
export function verify(sc) {
  const a = posterior(sc.prior, sc.sens, sc.fpr);
  const b = updateOdds(sc.prior, lr(sc.sens, sc.fpr));
  const N = 100000, withH = sc.prior * N, tp = withH * sc.sens, fp = (N - withH) * sc.fpr;
  const c = tp / (tp + fp);
  const ok = [a, b, c].every((x) => Number.isFinite(x) && Math.abs(x - sc.post) < 1e-9) && sc.post >= 0 && sc.post <= 1
    && sc.prior > 0 && sc.prior < 1 && sc.sens > 0 && sc.sens <= 1 && sc.fpr > 0 && sc.fpr < 1;
  return { ok, formula: a, oddsForm: b, freq: c };
}
