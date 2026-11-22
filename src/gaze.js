// "Bakış" module: reading women's gaze — is she drawn to you or not? Everything is tied to cards from his books
// (Pease, Etkili Beden Dili, Hughes 6MX, NLP research notes, Pandora's Box). Clip labels follow what those cards say.
import { update } from './store.js';
import { CLIPS } from './videos.js';
import { LABELS2, NLPV } from './gaze2.js';
export { NLPV };

export const CATS = {
  ilgi: { name: 'Kitaba göre: ilgi sinyali', short: 'İlgi (kaynak)', col: 'var(--green)', ic: '♡' },
  notr: { name: 'Kitaba göre: nötr / değerlendirme', short: 'Nötr', col: 'var(--brass)', ic: '◌' },
  mesafe: { name: 'Kitaba göre: mesafe / ilgisizlik', short: 'Mesafe', col: '#8f9bb3', ic: '↤' },
  rahatsiz: { name: 'Kitaba göre: rahatsızlık / gerginlik', short: 'Rahatsızlık', col: 'var(--red)', ic: '⚠' },
};

// clip key -> category, the cue to look at, and the book reason
export const LABELS = {
  // new gaze clips (SG609–632)
  'gz-hold-drop-smile': ['ilgi', 'Bakışı 2–3 sn tutup aşağı kaçırıyor, gülümsüyor', 'Etkili Beden Dili: göz göze gelip 2–3 sn tutar, sonra aşağı bakar — ilgi mesajı.'],
  'gz-lookback': ['ilgi', 'Bakıp kaçırıyor, sonra tekrar bakıyor', 'Etkili Beden Dili, 1. aşama: kadın bakışı tutup kaçırır ve erkeğin tekrar bakıp bakmadığını kontrol eder.'],
  'gz-intimate-triangle': ['ilgi', 'Gözlerden dudaklara inen mahrem bakış', 'Pease: mahrem bakış ilgi göstermek için kullanılır; karşılıklıysa aynı bakışla dönülür.'],
  'gz-sidelong-smile': ['ilgi', 'Yan bakış + hafif kalkık kaş + gülümseme', 'Pease: yan bakış, kalkık kaş ve gülümsemeyle birlikteyse ilgi ve flörttür.'],
  'gz-head-down-look-up': ['ilgi', 'Baş eğik, gözler yukarıdan bakıyor', 'Etkili Beden Dili: gözleri büyük gösteren, erkeklere çekici gelen itaatkâr bir harekettir.'],
  'gz-lids-brows-lips': ['ilgi', 'İnik kapak + kalkık kaş + aralık dudak kümesi', 'Etkili Beden Dili: kadınların asırlardır kullandığı bir ilgi kümesi.'],
  'gz-flash-smile': ['ilgi', 'Kaş flaşı ve parlayan gözler', 'Hughes: kaş kaldırma tanıma ve olumlu duyguyu gösterir.'],
  'gz-slow-blink-engaged': ['ilgi', 'Göz kırpma yavaşlıyor, bakış sabit', 'Hughes: büyüleyici bir sohbette kırpma dakikada 3’e kadar düşebilir.'],
  'gz-shoulder-look': ['ilgi', 'Kalkık omuz üzerinden bakış', 'Pease / Etkili: kalkık omuzdan yana bakmak bir flört hareketidir.'],
  'gz-long-soft-gaze': ['ilgi', 'Uzun, yumuşak bakış (loş ışık)', 'Pease: sürenin üçte ikisinden fazla bakış ya çekim ya saldırganlıktır; yumuşak yüzde çekimdir. Loş ışık gözbebeğini de büyütür — ışığı hesaba kat.'],
  'gz-mutual-hold': ['ilgi', 'Karşılıklı bakış + saça dokunma', 'Pease: karşılıklı mahrem bakış ve saça dokunma (hazırlık) birlikte ilgi kümesidir.'],
  'gz-polite-social': ['notr', 'Göz–ağız üçgeninde, uzamayan sosyal bakış', 'Pease: sosyal ortamda bakış gözler ve ağız arasındaki üçgene yönelir — tek başına ilgi değildir.'],
  'gz-business-serious': ['notr', 'Göz hizasında, gülümsemesiz iş bakışı', 'Pease: iş bakışı ciddiyet yaratır; göz hizasının altına inmez.'],
  'gz-evaluating-sidelong': ['notr', 'Yan bakış + çatık kaş: kuşku', 'Pease: aşağı inmiş kaş ve çatık alınla yan bakış kuşku veya eleştiridir.'],
  'gz-think-away': ['notr', 'Düşünürken bakışı kaydırıyor', 'Hughes: hatırlarken gözlerin gittiği “Göz Evi” — anlamı ilgi değil, düşünmedir.'],
  'gz-look-past': ['mesafe', 'Konuşurken arkana, odaya bakıyor', 'Etkili / Pease: sağa sola kayan, sizi dışarıda bırakan bakış ilgisizlik veya kaçış arayışıdır.'],
  'gz-eye-block-long': ['mesafe', 'Uzun göz kapama', 'Etkili Beden Dili: uzayan göz kapama sizi bloke etme girişimidir — sıkılma, ilgi kaybı.'],
  'gz-phone-glance': ['mesafe', 'Bakış telefona kayıyor, göz teması kısa', 'Pease: sürenin üçte birinden az göz teması — ilgi yok ya da bir şey saklanıyor.'],
  'gz-little-contact': ['mesafe', 'Az göz teması, beden dönük', 'Pease: üçte birden az göz teması ve dönük beden mesafe işaretidir.'],
  'gz-eye-roll': ['mesafe', 'Göz devirme + tek taraflı gülümseme', 'Pease: gözle dışarıda bırakma — sıkılmış ya da kendini üstün görüyor.'],
  'gz-darting': ['rahatsiz', 'Gözler çıkışlara kayıyor, gülümseme gergin', 'Etkili Beden Dili: sağa sola oynayan bakışlar beynin kaçış yolu aradığını gösterir.'],
  'gz-rapid-blink': ['rahatsiz', 'Kırpma aniden hızlanıyor', 'Hughes: kırpma hızlanması bir stres noktasıdır.'],
  'gz-avoid-stranger': ['rahatsiz', 'Bakıştan kaçınıyor, kendini kapatıyor', 'Rahatsız edici bakışa karşı kendini koruma: göz temasını keser, bedeni kapatır.'],
  'gz-hard-stare': ['rahatsiz', 'Sert, kırpmayan bakış', 'Pease: uzun bakış çekim değilse saldırganlıktır — fark yüzde ve gözbebeğinde.'],
  // existing clips that show women's gaze
  'sideways-look-up-smile': ['ilgi', 'Yan gözle yukarı bakan gülümseme', 'Kitaplara göre yan bakış ve gülümseme bir arada flört sinyalidir.'],
  'pupils-dilate': ['ilgi', 'Gözbebeği büyümesi', 'Pease: gözbebeği büyümesi heyecan ve hoşlanmayı gösterir (ışık sabitse).'],
  'sidelong-interest': ['ilgi', 'Yan bakış (ilgi)', 'Pease: kalkık kaş ve gülümsemeyle yan bakış ilgi ve flörttür.'],
  'gaze-hold-drop': ['ilgi', 'Bakışı tutup aşağı kaçırmak', 'Etkili Beden Dili: göz göze gelip 2–3 sn tutar, sonra aşağı bakar.'],
  'shoulder-glance': ['ilgi', 'Kalkık omuz üzerinden bakış', 'Pease: bir flört hareketidir.'],
  'pb-signals': ['ilgi', 'Bakış + gülümseme + baş eğme', "Pandora's Box: ilgi sinyalleri birlikte gelir."],
  'pb-investor-hold': ['ilgi', 'İltifata bakışı tutarak karşılık', "Pandora's Box: yatırım yapan, güçlü göz temasına sıcak karşılık verir."],
  'face-on-hands': ['ilgi', 'Yüz tabağı: yüzü ellere koyup bakmak', 'Etkili Beden Dili: dikkat çekmek isteyen kadınların olumlu jesti.'],
  'eyebrow-flash': ['ilgi', 'Kaş kaldırma selamı', 'Hughes: kaş flaşı tanıma ve olumlu duygu.'],
  'social-gaze': ['notr', 'Sosyal bakış', 'Pease: göz–ağız üçgeni; sosyal ortamın normal bakışı.'],
  'business-gaze': ['notr', 'İş bakışı', 'Pease: ciddiyet yaratır.'],
  'pb-tester-glance': ['notr', 'İltifata kısa, test eden bakış', "Pandora's Box: test eden, hemen yoğun göz temasından hoşlanmaz."],
  'pb-cold-read-doubt': ['notr', 'Temkinli, değerlendiren bakış', "Pandora's Box: genel okumaya temkinli yaklaşır."],
  'eye-block': ['mesafe', 'Gözle dışarıda bırakma', 'Pease: sizi görüş alanından çıkarıyor — sıkılmış ya da kendini üstün görüyor.'],
  'pupils-startle': ['rahatsiz', 'Tehditte açılan gözler', 'Hughes: tehditte göz bebeği olabildiğince genişler — ilgi sanma, yüzün geri kalanına bak.'],
  'pb-gym-stare': ['rahatsiz', 'Rahatsız edici bakışa karşı korunma', "Pandora's Box: istenmeyen bakış kadını gerer."],
  'blink-snap': ['rahatsiz', 'Hızlı kapanan göz kapağı', 'Hughes: korku deklanşör hızını artırır.'],
};

Object.assign(LABELS, LABELS2);

export const gazeClips = () => CLIPS.filter((c) => LABELS[c.k]);
export const nlpClips = () => CLIPS.filter((c) => NLPV[c.k]);

// NLP direction answers for the video quiz. own = from the woman's own point of view; view = where you see it
// on screen (mirror image). look = viewer-space vector for the eye animation.
export const NDIR = {
  vr: { own: 'kendi sol-yukarısı', view: 'ekranda sağ-yukarı', m: 'Hatırlanan görüntü', card: 'nlp-007', look: [1, -1] },
  vc: { own: 'kendi sağ-yukarısı', view: 'ekranda sol-yukarı', m: 'Kurgulanan (hayal edilen) görüntü', card: 'nlp-007', look: [-1, -1] },
  up: { own: 'düz yukarı', view: 'ekranda yukarı', m: 'Görsel hatırlama', card: 'nlp-002', look: [0, -1] },
  ar: { own: 'kendi sol yanı', view: 'ekranda sağa yatay', m: 'İşitsel: duyulanı hatırlama', card: 'nlp-003', look: [1, 0] },
  ac: { own: 'kendi sağ yanı', view: 'ekranda sola yatay', m: 'İşitsel: ses kurgulama', card: 'nlp-007', look: [-1, 0] },
  k: { own: 'kendi sağ-aşağısı', view: 'ekranda sol-aşağı', m: 'His / duygu', card: 'nlp-004', look: [-1, 1] },
  ad: { own: 'kendi sol-aşağısı', view: 'ekranda sağ-aşağı', m: 'İç konuşma', card: 'nlp-005', look: [1, 1] },
  none: { own: 'hiç kıpırdamadı', view: 'gözler sabit', m: 'Kolay bilgi: hatırlama çabası yok', card: '6mx-a-106', look: [0, 0] },
  dev: { own: 'Göz Evinden saptı', view: 'her zamankinden farklı yön', m: 'Baz çizgisinden sapma: soru sormak için neden', card: '6mx-a-105', look: [0, 0] },
};

// Pease's gaze types, each mapped to the clips that show it (only clips that exist are used)
export const GTYPES = {
  is: { name: 'İş bakışı', card: 'pease-235', keys: ['gz2-business-gaze', 'gz-business-serious', 'business-gaze'] },
  sosyal: { name: 'Sosyal bakış', card: 'pease-236', keys: ['gz2-social-gaze', 'gz-polite-social', 'social-gaze'] },
  mahrem: { name: 'Mahrem bakış', card: 'pease-237', keys: ['gz2-intimate-gaze', 'gz-intimate-triangle', 'gz2-lips-glance', 'gz2-triangle-intimate-two'] },
  yan: { name: 'Yan bakış', card: 'pease-238', keys: ['gz2-female-sidelong', 'gz2-sidelong-suspicion', 'gz-sidelong-smile', 'sidelong-interest', 'gz2-sidelong-group', 'gz-evaluating-sidelong'] },
  disari: { name: 'Gözle dışarıda bırakma', card: 'pease-241', keys: ['gz2-eye-block', 'gz-eye-block-long', 'eye-block', 'gz2-bored-blocks'] },
  tepe: { name: 'Tepeden (burnun üstünden) bakış', card: 'etkili-133', keys: ['gz2-look-down-nose'] },
  gozluk: { name: 'Gözlüğün üstünden bakış', card: 'etkili-195', keys: ['gz2-over-glasses'] },
};
export const typeClips = () => {
  const by = Object.fromEntries(CLIPS.map((c) => [c.k, c]));
  return Object.entries(GTYPES).flatMap(([t, g]) => g.keys.filter((k) => by[k]).map((k) => ({ t, c: by[k] })));
};

// Paired clips: the same move with opposite meanings (the face decides)
export const PAIRS = [
  { a: 'gz2-female-sidelong', b: 'gz2-sidelong-suspicion', q: 'Aynı yan bakış: hangisi ilgi?', card: 'etkili-130' },
  { a: 'gz2-long-soft', b: 'gz2-long-hard', q: 'İkisi de uzun bakıyor: hangisi çekim?', card: 'pease-231' },
  { a: 'gz2-pupil-wide-look', b: 'gz2-pupil-narrow', q: 'Hangisinde gözler hoşlanmayla açılıyor?', card: 'pease-223' },
  { a: 'gz2-hold-drop-down', b: 'gz2-cold-glance-away', q: 'İkisi de bakıp kaçırıyor: hangisi ilgi?', card: 'etkili-127' },
  { a: 'gz2-face-platter', b: 'gz2-phone-no-interest', q: 'Hangisi seninle ilgileniyor?', card: 'etkili-085' },
  { a: 'gz2-lean-in-locked', b: 'gz2-bored-blocks', q: 'Hangisi seni dinliyor?', card: 'pease-232' },
  { a: 'gz2-mirror-gaze', b: 'gz2-glance-away-reject', q: 'Hangisi bakışına karşılık veriyor?', card: 'pease-237' },
  { a: 'gz2-eye-smile', b: 'gz2-challenge-stare', q: 'Hangisinde göz teması davet?', card: 'etkili-212' },
];

// Five-stage courtship (Etkili Beden Dili, etkili-212) — gaze is stage 1
export const STAGES = ['Göz teması', 'Gülümseme', 'Çekidüzen verme', 'Konuşma', 'Dokunma'];

// ---------- per-clip mastery (Leitner boxes; 3 = mastered) ----------
const GAPS = [0, 10 * 60e3, 24 * 3600e3, 3 * 24 * 3600e3];
export const clipRec = (s, k) => (gz(s).cl || {})[k] || { box: 0, due: 0, n: 0, r: 0 };
export function recordClip(k, ok) {
  update((s) => {
    s.gaze = { ...gz(s) };
    const cl = { ...(s.gaze.cl || {}) };
    const r = cl[k] || { box: 0, due: 0, n: 0, r: 0 };
    const box = ok ? Math.min(3, r.box + 1) : 0;
    cl[k] = { box, n: r.n + 1, r: r.r + (ok ? 1 : 0), due: Date.now() + (ok ? GAPS[box] : 60e3) };
    s.gaze.cl = cl;
  });
}
export function mastery(s, keys) {
  const m = keys.filter((k) => clipRec(s, k).box >= 3).length;
  return { m, n: keys.length };
}
// pick next: overdue + weak first, then unseen, then random
export function nextClip(s, keys, avoid = []) {
  const now = Date.now();
  const pool = keys.filter((k) => !avoid.includes(k));
  const score = (k) => { const r = clipRec(s, k); if (!r.n) return 1.5 + Math.random(); const late = r.due <= now ? 2 : 0; return late + (3 - r.box) * 0.6 + (1 - r.r / r.n) + Math.random() * 0.8; };
  return pool.sort((a, b) => score(b) - score(a))[0];
}

// ---------- gaze zones for the face map ----------
export const ZONES = [
  { id: 'is', name: 'İş bakışı', area: 'Alın ortası ile iki göz arasındaki üçgen', cat: 'notr', card: 'pease-235',
    meaning: 'Ciddiyet ve kontrol. Flörtte soğuk ve sert durur.' },
  { id: 'sosyal', name: 'Sosyal bakış', area: 'İki göz ile ağız arasındaki üçgen', cat: 'notr', card: 'pease-236',
    meaning: 'Sosyal ortamın olağan bakışı. Tek başına ilgi demek değildir.' },
  { id: 'mahrem', name: 'Mahrem bakış', area: 'Gözlerden çeneye ve bedene inen geniş üçgen', cat: 'ilgi', card: 'pease-237',
    meaning: 'İlgi göstermek için kullanılır. Karşılıklıysa aynı bakışla geri döner.' },
  { id: 'yan', name: 'Yan bakış', area: 'Göz ucuyla, baş çevrilmeden', cat: 'ilgi', card: 'pease-238',
    meaning: 'Kaşlar hafif kalkık ve gülümseme varsa ilgi. Kaşlar inik, alın çatıksa kuşku ya da düşmanlık.' },
  { id: 'tepe', name: 'Tepeden bakış', area: 'Baş geride, burnun üzerinden', cat: 'mesafe', card: 'etkili-133',
    meaning: 'Üstünlük ve küçümseme. Flörtte soğuk bir mesafe işaretidir.' },
  { id: 'gozluk', name: 'Gözlüğün üstünden', area: 'Baş eğik, gözlüğün üst kenarından', cat: 'rahatsiz', card: 'etkili-195',
    meaning: 'Karşıdaki yargılandığını, didik didik incelendiğini hisseder.' },
  { id: 'disari', name: 'Dışarıda bırakma', area: 'Sizin arkanıza, odaya, telefona', cat: 'mesafe', card: 'pease-241',
    meaning: 'Sizi görüş alanından çıkarıyor: sıkılmış, ilgisini kaybetmiş ya da kendini üstün görüyor.' },
];

// ---------- NLP eye-accessing directions (from the person's own point of view) ----------
// Viewer sees mirror image: the person's right is the viewer's left.
export const DIRS = [
  { id: 'ur', dx: 1, dy: -1, own: 'kendi sağ-yukarısı', m: 'Kurgulanan (hayal edilen) görüntü', card: 'nlp-007' },
  { id: 'ul', dx: -1, dy: -1, own: 'kendi sol-yukarısı', m: 'Hatırlanan görüntü', card: 'nlp-007' },
  { id: 'r', dx: 1, dy: 0, own: 'kendi sağ yanı', m: 'İşitsel: ses kurgulama', card: 'nlp-003' },
  { id: 'l', dx: -1, dy: 0, own: 'kendi sol yanı', m: 'İşitsel: duyulanı hatırlama', card: 'nlp-003' },
  { id: 'dr', dx: 1, dy: 1, own: 'kendi sağ-aşağısı', m: 'His / duygu', card: 'nlp-004' },
  { id: 'dl', dx: -1, dy: 1, own: 'kendi sol-aşağısı', m: 'İç konuşma', card: 'nlp-005' },
];

// ---------- progress ----------
export const gz = (s) => s.gaze || { log: [] };
export function logGaze(ex, ok) {
  update((s) => {
    s.gaze = { ...gz(s) };
    s.gaze.log = [...(s.gaze.log || []), { t: new Date().toISOString(), ex, ok }].slice(-3000);
  });
}
export function exStats(s, ex) {
  const l = (gz(s).log || []).filter((r) => r.ex === ex);
  const last = l.slice(-20);
  return { n: l.length, r: l.filter((r) => r.ok).length, recent: last.length ? Math.round((last.filter((r) => r.ok).length / last.length) * 100) : null };
}
export function gazeXP(s) { const r = (gz(s).log || []).filter((x) => x.ok).length; return { right: r, xp: r * 2 }; }

// ---------- source status: separate a book's claim from what research has tested ----------
export function sourceStatus(cardId = '') {
  if (/^nlp-0(08|09|10)/.test(cardId)) return { k: 'res', label: 'Araştırma bulgusu', note: 'Göz yönü–yalan bağlantısını test eden çalışmalar (Wiseman ve ark. 2012) iddiayı desteklemedi.' };
  if (/^nlp-/.test(cardId)) return { k: 'weak', label: 'NLP iddiası', note: 'Bu şema araştırmada yalan tespiti için desteklenmedi; sadece baz çizgisi pratiği olarak kullan.' };
  if (/^(pease|etkili)-/.test(cardId)) return { k: 'src', label: 'Kaynak iddiası · Pease', note: 'Popüler bir beden dili kitabının yorumu; tek başına bir kişinin niyetini kanıtlamaz.' };
  if (/^6mx-/.test(cardId)) return { k: 'src', label: 'Kaynak iddiası · Hughes', note: 'Uygulayıcı kitabındaki bir gözlem kuralı; bağlam ve baz çizgisi olmadan hüküm verme.' };
  if (/^pb-/.test(cardId)) return { k: 'src', label: "Kaynak iddiası · Pandora's Box", note: 'Koçluk kitabının yorumu; tek işaret ilgi ya da niyet göstermez.' };
  if (/^ekman-/.test(cardId)) return { k: 'src', label: 'Kaynak · Ekman', note: 'Yüz ifadesi araştırmacısının kitabı; duyguyu gösterir, nedenini değil.' };
  return { k: 'src', label: 'Kaynak iddiası', note: 'Kitaptaki yorum; bağlamla birlikte değerlendir.' };
}
// what to check before any interpretation (spec: observed behaviour → explanations → context → missing info → confidence → next question)
export const CONTEXT_CHECK = [
  'Bağlam: ortam, ışık, yorgunluk, kültür, kiminle konuşuyor?',
  'Baz çizgisi: bu kişi normalde de böyle mi bakıyor?',
  'Küme: aynı anda en az iki-üç işaret birlikte geliyor mu?',
  'Eksik bilgi: söylenen sözler ve öncesinde ne oldu?',
  'Makul sonraki adım: varsayma, bir soru sor ya da tepkisini gözle.',
];
