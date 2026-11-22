// Gesture library for the 3D scene. Each gesture: id, name (Turkish), part (body area),
// match (keywords to find the explaining cards from the books), keys ([seconds, pose] list).
// Pose joints in degrees; face params see FACE0 in figure.js. Left = figure's own left.
import { REST } from './figure.js';

const R = REST;
const fist = (s, a = -80) => Object.fromEntries(['index', 'middle', 'ring', 'pinky'].flatMap((f) => [[`${f}1${s}`, [a, 0, 0]], [`${f}2${s}`, [a - 10, 0, 0]]]));
const flat = (s) => Object.fromEntries(['index', 'middle', 'ring', 'pinky'].flatMap((f) => [[`${f}1${s}`, [-2, 0, 0]], [`${f}2${s}`, [0, 0, 0]]]));
const point = (s) => ({ ...fist(s), [`index1${s}`]: [0, 0, 0], [`index2${s}`]: [0, 0, 0] });
const both = (pL) => { // mirror a left-side partial pose to the right as well
  const o = { ...pL };
  for (const k of Object.keys(pL)) if (k.endsWith('L')) { const v = pL[k]; o[k.slice(0, -1) + 'R'] = [v[0], -v[1], -v[2]]; }
  return o;
};
const L = (x, y, z, px = 1, py = -0.2, pz = -0.6) => [x, y, z, px, py, pz];
const Rr = (x, y, z, px = 1, py = -0.2, pz = -0.6) => [-x, y, z, -px, py, pz];
const ik2 = (x, y, z, px, py, pz) => ({ ikL: L(x, y, z, px, py, pz), ikR: Rr(x, y, z, px, py, pz) });
const seq = (...ps) => { // even timing helper: [pose, hold] pairs → keys
  const keys = [[0, R]]; let t = 0;
  for (const [p, dur = 1.2, hold = 1.4] of ps) { t += dur; keys.push([t, p]); t += hold; keys.push([t, p]); }
  t += 1; keys.push([t, R]);
  return keys;
};
const F = (face, extra = {}) => ({ ...R, ...extra, face });

export const GESTURES = [
  // ---------------- arms
  { id: 'arms-crossed', part: 'Kollar', name: 'Kolları göğüste kavuşturmak', match: ['kavuştur', 'kol engel', 'kollar'],
    keys: seq([{ ikL: L(-0.09, 0.08, 0.13, 1, -0.6, 0.2), ikR: Rr(-0.09, 0.04, 0.17, 1, -0.6, 0.2), wristL: [0, 0, -50], wristR: [0, 0, 50], ...fist('L', -45), ...fist('R', -45) }, 1.3, 2.2]) },
  { id: 'arms-gripped', part: 'Kollar', name: 'Kollar kavuşturulmuş, eller kolları kavrıyor', match: ['kavra', 'kenetlenmiş kol', 'güçlendirilmiş kol'],
    keys: seq([{ ikL: L(-0.1, 0.1, 0.11, 1, -0.6, 0.2), ikR: Rr(-0.1, 0.05, 0.16, 1, -0.6, 0.2), wristL: [0, 0, -60], wristR: [0, 0, 60], ...fist('L', -80), ...fist('R', -80), face: { press: 0.6, browInL: -1, browInR: -1 } }, 1.3, 2.4]) },
  { id: 'hands-hips', part: 'Kollar', name: 'Eller belde (akimbo)', match: ['bel', 'akimbo', 'hazır olma'],
    keys: seq([{ ...ik2(0.24, -0.15, -0.03, 1, 0.3, -0.2), wristL: [0, 90, 20], wristR: [0, -90, -20], ...flat('L'), ...flat('R') }, 1.3, 2.4]) },
  { id: 'hands-behind', part: 'Kollar', name: 'Eller arkada kenetli', match: ['arkada', 'arkasında', 'kenetle'],
    keys: seq([{ ...ik2(0.03, -0.27, -0.16, 1, -0.2, -0.9), wristL: [0, 0, 0], wristR: [0, 0, 0] }, 1.3, 2.4]) },
  { id: 'self-hug', part: 'Kollar', name: 'Kendine sarılma / tek kol bariyeri', match: ['kısmi kol', 'tek kol', 'sarıl'],
    keys: seq([{ ikL: L(-0.16, 0.07, 0.12, 1, -0.6, 0.2), ...fist('L', -40) }, 1.3, 2.4]) },
  { id: 'shrug', part: 'Kollar', name: 'Omuz silkme, avuçlar yukarı', match: ['omuz silk', 'silkme'],
    keys: seq([{ ...ik2(0.3, -0.12, 0.2, 1, -0.6, -0.3), wristL: [0, -80, 0], wristR: [0, 80, 0], ...flat('L'), ...flat('R'), neck: [0, 0, 6], face: { browInL: 3, browInR: 3, browOutL: 3, browOutR: 3, smile: -0.4 } }, 0.8, 1.6]) },
  // ---------------- hands
  { id: 'steeple', part: 'Eller', name: 'Parmak uçlarını birleştirme (kule)', match: ['kule', 'parmak uçları', 'steepl'],
    keys: seq([{ ...ik2(0.06, 0.0, 0.25, 1, -0.5, 0), wristL: [60, 70, 0], wristR: [60, -70, 0], ...flat('L'), ...flat('R') }, 1.3, 2.6]) },
  { id: 'palms-up', part: 'Eller', name: 'Açık avuçlar yukarı', match: ['açık avuç', 'avuçlar yukarı', 'avuç'],
    keys: seq([{ ...ik2(0.24, -0.12, 0.26, 1, -0.6, -0.2), wristL: [0, -90, 0], wristR: [0, 90, 0], ...flat('L'), ...flat('R'), face: { smile: 0.3, browInL: 1, browInR: 1 } }, 1.1, 2.2]) },
  { id: 'palm-down', part: 'Eller', name: 'Avuç aşağı (otorite)', match: ['avuç aşağı', 'aşağı bakan avuç', 'otorite'],
    keys: seq([{ ikR: Rr(0.12, 0.02, 0.42, 1, -0.6, -0.2), wristR: [0, 90, 0], ...flat('R') }, 1, 2.2]) },
  { id: 'finger-point', part: 'Eller', name: 'İşaret parmağıyla göstermek', match: ['işaret parmağı', 'parmakla', 'parmak'],
    keys: seq([{ ikR: Rr(0.05, 0.18, 0.5, 1, -0.4, -0.2), wristR: [0, -90, 0], ...point('R'), face: { browInL: -2, browInR: -2, press: 0.3 } }, 0.8, 2]) },
  { id: 'clenched', part: 'Eller', name: 'Kenetlenmiş eller (önde)', match: ['kenetlenmiş el', 'kenetli', 'parmaklar kenet'],
    keys: seq([{ ...ik2(0.03, -0.06, 0.22, 1, -0.6, 0), wristL: [0, 70, 0], wristR: [0, -70, 0], ...fist('L', -70), ...fist('R', -70) }, 1.2, 2.4]) },
  { id: 'rub-palms', part: 'Eller', name: 'Avuçları ovuşturmak', match: ['ovuştur'],
    keys: (() => { const a = { ...ik2(0.03, 0.0, 0.24, 1, -0.6, 0), wristL: [-10, 80, 0], wristR: [-10, -80, 0], ...flat('L'), ...flat('R'), face: { smile: 0.4 } }; const b = { ...a, ikL: L(0.03, 0.03, 0.24, 1, -0.6, 0), ikR: Rr(0.03, -0.03, 0.24, 1, -0.6, 0) }; const c = { ...a, ikL: L(0.03, -0.03, 0.24, 1, -0.6, 0), ikR: Rr(0.03, 0.03, 0.24, 1, -0.6, 0) }; return [[0, R], [1, a], [1.3, b], [1.6, c], [1.9, b], [2.2, c], [2.5, b], [2.8, c], [3.4, a], [4.4, R]]; })() },
  { id: 'thumbs-pockets', part: 'Eller', name: 'Başparmaklar dışarıda, eller cepte', match: ['başparmak', 'cep'],
    keys: seq([{ ...ik2(0.18, -0.3, 0.05, 1, 0, -0.7), wristL: [0, 0, 0], wristR: [0, 0, 0], thumb1L: [0, 0, 60], thumb1R: [0, 0, -60], ...fist('L', -70), ...fist('R', -70) }, 1.2, 2.4]) },
  // ---------------- hand to face
  { id: 'mouth-cover', part: 'Eli yüze götürme', name: 'Eli ağza götürmek', match: ['ağzı kapat', 'ağız', 'ağza'],
    keys: seq([{ ikR: Rr(0.02, 0.35, 0.15, 1, -0.9, 0.1), wristR: [-30, -90, 0], ...flat('R'), face: { lidL: 0.85, lidR: 0.85 } }, 1, 1.8]) },
  { id: 'nose-touch', part: 'Eli yüze götürme', name: 'Buruna dokunmak', match: ['burun'],
    keys: seq([{ ikR: Rr(0.01, 0.37, 0.17, 1, -0.9, 0.1), wristR: [-20, -90, 0], ...point('R') }, 0.9, 1.2]) },
  { id: 'eye-rub', part: 'Eli yüze götürme', name: 'Gözü ovuşturmak', match: ['göz ovuş', 'gözü ovuş'],
    keys: (() => { const a = { ikR: Rr(-0.035, 0.38, 0.15, 1, -0.9, 0.1), wristR: [-25, -90, 0], ...point('R'), face: { lidL: 0.3, lidR: 0.05 } }; const b = { ...a, ikR: Rr(-0.025, 0.39, 0.15, 1, -0.9, 0.1) }; return [[0, R], [1, a], [1.3, b], [1.6, a], [1.9, b], [2.6, a], [3.6, R]]; })() },
  { id: 'ear-rub', part: 'Eli yüze götürme', name: 'Kulağı ovuşturmak / çekiştirmek', match: ['kulak'],
    keys: seq([{ ikR: Rr(-0.105, 0.33, 0.04, 1, -0.6, -0.3), wristR: [-20, -60, 0], ...point('R'), neck: [0, 0, -5] }, 1, 1.8]) },
  { id: 'neck-scratch', part: 'Eli yüze götürme', name: 'Boynu kaşımak', match: ['boyun kaşı', 'boynu kaşı', 'kaşıma'],
    keys: (() => { const a = { ikR: Rr(-0.08, 0.27, 0.05, 1, -0.5, -0.2), wristR: [-30, -60, 0], ...point('R'), neck: [0, 0, -4] }; const b = { ...a, ikR: Rr(-0.08, 0.25, 0.05, 1, -0.5, -0.2) }; return [[0, R], [1, a], [1.25, b], [1.5, a], [1.75, b], [2, a], [2.25, b], [2.9, a], [3.8, R]]; })() },
  { id: 'collar-pull', part: 'Eli yüze götürme', name: 'Yakayı çekiştirmek', match: ['yaka'],
    keys: seq([{ ikR: Rr(-0.05, 0.2, 0.12, 1, -0.7, 0), wristR: [-60, -60, 0], ...fist('R', -60), neck: [-6, 0, 4], face: { press: 0.3 } }, 1, 1.6]) },
  { id: 'chin-stroke', part: 'Eli yüze götürme', name: 'Çeneyi sıvazlamak (değerlendirme)', match: ['çene', 'değerlendirme'],
    keys: (() => { const a = { ikR: Rr(0.0, 0.29, 0.16, 1, -0.9, 0), wristR: [-40, -90, 0], ...fist('R', -40), face: { lidL: 0.8, lidR: 0.8, gazeY: -0.3, gazeX: -0.3 } }; const b = { ...a, ikR: Rr(0.0, 0.27, 0.17, 1, -0.9, 0) }; return [[0, R], [1, a], [1.4, b], [1.8, a], [2.2, b], [3, a], [4, R]]; })() },
  { id: 'cheek-index', part: 'Eli yüze götürme', name: 'Elini yanağa koymak, işaret parmağı yukarıda', match: ['yanak', 'işaret parmağı yanağ', 'ilgi'],
    keys: seq([{ ikR: Rr(-0.05, 0.31, 0.14, 1, -0.9, 0), wristR: [-30, -90, 0], ...point('R'), middle1R: [-70, 0, 0], neck: [0, 0, -5], face: { browInL: 1, browInR: 1 } }, 1.1, 2.4]) },
  { id: 'head-in-hand', part: 'Eli yüze götürme', name: 'Başı ele dayamak (sıkılma)', match: ['sıkıl', 'başı el', 'başını el'],
    keys: seq([{ ikR: Rr(-0.04, 0.28, 0.15, 1, -0.9, 0), wristR: [-60, -90, 0], ...flat('R'), neck: [8, 0, -14], head: [6, 0, -6], face: { lidL: 0.5, lidR: 0.5, smile: -0.2 } }, 1.3, 2.4]) },
  // ---------------- head
  { id: 'head-tilt', part: 'Baş', name: 'Başı yana eğmek', match: ['baş eğ', 'başı yana', 'yana eğ'],
    keys: seq([{ neck: [0, 0, 10], head: [0, 0, 10], face: { smile: 0.3, browInL: 1, browInR: 1 } }, 1, 2.2]) },
  { id: 'head-down', part: 'Baş', name: 'Başı aşağıda tutmak', match: ['baş aşağı', 'başı aşağı', 'çene aşağı'],
    keys: seq([{ neck: [16, 0, 0], head: [14, 0, 0], face: { gazeY: 0.5, browInL: -2, browInR: -2 } }, 1, 2.2]) },
  { id: 'chin-up', part: 'Baş', name: 'Çeneyi yukarı kaldırmak', match: ['çene yukarı', 'başı yukarı', 'üstünlük'],
    keys: seq([{ neck: [-12, 0, 0], head: [-10, 0, 0], face: { lidL: 0.75, lidR: 0.75, gazeY: -0.3 } }, 1, 2.2]) },
  { id: 'nod', part: 'Baş', name: 'Baş sallamak (evet)', match: ['baş sallama', 'onay'],
    keys: [[0, R], [0.5, { head: [10, 0, 0] }], [0.8, { head: [-4, 0, 0] }], [1.1, { head: [10, 0, 0] }], [1.4, { head: [-4, 0, 0] }], [1.7, { head: [10, 0, 0] }], [2.2, R]] },
  // ---------------- face
  { id: 'smile-real', part: 'Yüz', name: 'Gerçek gülümseme (gözler de güler)', match: ['gerçek gülümse', 'duchenne', 'gülümse'],
    keys: seq([F({ smile: 1, teeth: 0.8, lidL: 0.6, lidR: 0.6, browOutL: -1, browOutR: -1 }), 0.8, 2.2]) },
  { id: 'smile-fake', part: 'Yüz', name: 'Sahte gülümseme (sadece ağız)', match: ['sahte gülümse', 'yapmacık'],
    keys: seq([F({ smile: 0.9, teeth: 0.6, lidL: 1, lidR: 1 }), 0.5, 2]) },
  { id: 'smile-tight', part: 'Yüz', name: 'Dudakları gergin gülümseme', match: ['gergin gülümse', 'dudaklar gergin'],
    keys: seq([F({ smile: 0.6, press: 1, wide: 0.4 }), 0.8, 2.2]) },
  { id: 'lip-press', part: 'Yüz', name: 'Dudakları bastırmak / kaybolan dudaklar', match: ['dudak bastır', 'dudaklar kaybol', 'dudak sıkıştır', 'bastır'],
    keys: seq([F({ press: 1, smile: -0.2, browInL: -1, browInR: -1 }), 0.7, 2.2]) },
  { id: 'contempt', part: 'Yüz', name: 'Tek taraflı dudak kalkması (küçümseme)', match: ['küçümse', 'tek taraf'],
    keys: seq([F({ smileL: 0.9, press: 0.3, lidL: 0.85, lidR: 0.85 }, { head: [-4, 6, 0] }), 0.6, 2]) },
  { id: 'disgust', part: 'Yüz', name: 'Burun kırıştırma (tiksinti)', match: ['tiksin', 'burun kırış', 'iğren'],
    keys: seq([F({ sneer: 1, smile: -0.5, lidL: 0.6, lidR: 0.6, browInL: -2, browInR: -2 }, { head: [-4, 0, 0] }), 0.6, 2]) },
  { id: 'surprise', part: 'Yüz', name: 'Şaşırma (kaşlar ve göz kapakları yukarı)', match: ['şaşır', 'kaş kaldır'],
    keys: seq([F({ browInL: 4, browInR: 4, browOutL: 4, browOutR: 4, lidL: 1.3, lidR: 1.3, open: 0.8 }), 0.35, 1.8]) },
  { id: 'fear', part: 'Yüz', name: 'Korku (kaşlar yukarı-içe, ağız gergin)', match: ['korku'],
    keys: seq([F({ browInL: 4, browInR: 4, browOutL: 1, browOutR: 1, lidL: 1.3, lidR: 1.3, wide: 1, open: 0.35 }, { neck: [-4, 0, 0] }), 0.4, 2]) },
  { id: 'anger', part: 'Yüz', name: 'Öfke (kaşlar çatık, dudaklar sıkı)', match: ['öfke', 'kızgın', 'kaş çat'],
    keys: seq([F({ browInL: -4, browInR: -4, browOutL: 0, browOutR: 0, lidL: 0.8, lidR: 0.8, press: 0.9 }, { neck: [6, 0, 0] }), 0.6, 2]) },
  { id: 'sad', part: 'Yüz', name: 'Üzüntü (kaş içleri yukarı, dudak köşeleri aşağı)', match: ['üzüntü', 'üzgün'],
    keys: seq([F({ browInL: 3, browInR: 3, browOutL: -1, browOutR: -1, smile: -0.8, lidL: 0.7, lidR: 0.7, gazeY: 0.4 }, { neck: [8, 0, 0] }), 1, 2.2]) },
  { id: 'brow-flash', part: 'Yüz', name: 'Kaş kaldırma selamı (kaş flaşı)', match: ['kaş flaş', 'kaş kaldır', 'kaşları kaldır'],
    keys: [[0, R], [0.8, F({ browInL: 4, browInR: 4, browOutL: 4, browOutR: 4, smile: 0.3 })], [1.1, F({ browInL: 4, browInR: 4, browOutL: 4, browOutR: 4, smile: 0.3 })], [1.5, F({ smile: 0.3 })], [2.4, R]] },
  { id: 'lip-purse', part: 'Yüz', name: 'Dudakları büzmek', match: ['büz'],
    keys: seq([F({ pucker: 1, press: 0.3, gazeX: 0.4 }), 0.6, 2]) },
  // ---------------- eyes
  { id: 'eye-block', part: 'Gözler', name: 'Gözleri uzun süre kapatmak (göz bloğu)', match: ['göz blok', 'gözleri kapat', 'göz kapama'],
    keys: seq([F({ lidL: 0, lidR: 0 }, { head: [-3, 0, 0] }), 0.4, 1.6]) },
  { id: 'gaze-down', part: 'Gözler', name: 'Bakışı aşağı kaçırmak', match: ['bakış kaçır', 'aşağı bak', 'göz temasından kaçın'],
    keys: seq([F({ gazeY: 0.9, lidL: 0.6, lidR: 0.6 }, { head: [8, 0, 0] }), 0.5, 2]) },
  { id: 'sideways', part: 'Gözler', name: 'Yan bakış', match: ['yan bakış', 'yandan'],
    keys: seq([F({ gazeX: -1, lidL: 0.85, lidR: 0.85, smile: 0.1 }, { head: [0, 10, 0] }), 0.5, 2]) },
  { id: 'nlp-upright', part: 'NLP göz', name: 'Gözler kişinin kendi sağ-yukarısına', match: ['yukarı-sağ', 'kurgu', 'nlp'],
    keys: seq([F({ gazeX: -0.9, gazeY: -0.9 }), 0.35, 1.6]) },
  { id: 'nlp-upleft', part: 'NLP göz', name: 'Gözler kişinin kendi sol-yukarısına', match: ['yukarı-sol', 'hatırla', 'nlp'],
    keys: seq([F({ gazeX: 0.9, gazeY: -0.9 }), 0.35, 1.6]) },
  { id: 'nlp-downright', part: 'NLP göz', name: 'Gözler kişinin kendi sağ-aşağısına', match: ['sağa ve aşağı', 'his', 'nlp'],
    keys: seq([F({ gazeX: -0.8, gazeY: 0.8, lidL: 0.7, lidR: 0.7 }), 0.35, 1.6]) },
  { id: 'nlp-downleft', part: 'NLP göz', name: 'Gözler kişinin kendi sol-aşağısına', match: ['sola ve aşağı', 'iç konuşma', 'nlp'],
    keys: seq([F({ gazeX: 0.8, gazeY: 0.8, lidL: 0.7, lidR: 0.7 }), 0.35, 1.6]) },
  { id: 'nlp-side', part: 'NLP göz', name: 'Yana bakıp başı dinler gibi eğmek', match: ['işitsel', 'yana bak', 'nlp'],
    keys: seq([F({ gazeX: 0.9 }, { head: [0, 6, 8] }), 0.5, 1.8]) },
  // ---------------- posture & legs
  { id: 'lean-forward', part: 'Duruş', name: 'Öne eğilmek (ilgi)', match: ['öne eğil', 'eğilme'],
    keys: seq([{ spine: [12, 0, 0], chest: [6, 0, 0], neck: [-8, 0, 0], face: { browInL: 1, browInR: 1, smile: 0.2 } }, 1.2, 2.4]) },
  { id: 'lean-back', part: 'Duruş', name: 'Geriye yaslanmak / uzaklaşmak', match: ['geri çekil', 'geriye yaslan', 'uzaklaş'],
    keys: seq([{ spine: [-8, 0, 0], chest: [-4, 0, 0], neck: [6, 0, 0], hipL: [6, 0, 2], hipR: [6, 0, -2], face: { press: 0.4 } }, 1.2, 2.4]) },
  { id: 'turn-away', part: 'Duruş', name: 'Gövdeyi ve ayakları başka yöne çevirmek', match: ['ayak yönü', 'ayakları', 'kapıya', 'gövde yön', 'yönlendir'],
    keys: seq([{ turn: 35, neck: [0, -30, 0] }, 1.2, 2.4]) },
  { id: 'cross-legs-stand', part: 'Bacaklar', name: 'Ayakta bacak bacak üstüne atmak', match: ['bacak bacak', 'ayakta bacak'],
    keys: seq([{ hipL: [0, 0, -8], kneeL: [4, 0, 0], ankleL: [0, 0, 0], hipR: [0, 0, 4], root: [-0.03, 0, 0], ikL: L(-0.15, 0.08, 0.12, 1, -0.6, 0.2), ikR: Rr(-0.14, 0.04, 0.16, 1, -0.6, 0.2) }, 1.3, 2.4]) },
  { id: 'wide-stance', part: 'Bacaklar', name: 'Bacaklar açık, sağlam duruş', match: ['bacaklar açık', 'geniş duruş', 'ayaklar açık'],
    keys: seq([{ hipL: [0, 0, 14], hipR: [0, 0, -14], ankleL: [0, 0, -12], ankleR: [0, 0, 12], root: [0, -0.02, 0] }, 1.1, 2.4]) },
  { id: 'foot-forward', part: 'Bacaklar', name: 'Bir ayak öne (ilgilenilen kişiye doğru)', match: ['ayak öne', 'öndeki ayak', 'ayağı'],
    keys: seq([{ hipL: [-16, 0, 4], kneeL: [6, 0, 0], ankleL: [6, 0, 0], hipR: [6, 0, -3] }, 1.2, 2.4]) },
  // ---------------- grooming / courtship
  { id: 'hair-touch', part: 'Flört', name: 'Saçla oynamak / saçı düzeltmek', match: ['saç'],
    keys: (() => { const a = { ikR: Rr(-0.12, 0.45, 0.02, 1, -0.4, -0.2), wristR: [-30, -60, 0], ...flat('R'), neck: [0, 0, -8], face: { smile: 0.4, gazeY: 0.2 } }; const b = { ...a, ikR: Rr(-0.12, 0.4, 0.0, 1, -0.4, -0.2) }; return [[0, R], [1, a], [1.4, b], [1.8, a], [2.6, b], [3.6, R]]; })() },
  { id: 'tie-adjust', part: 'Flört', name: 'Kravat/yaka düzeltmek (çekidüzen)', match: ['kravat', 'çekidüzen', 'düzelt'],
    keys: seq([{ ...ik2(0.03, 0.22, 0.13, 1, -0.7, 0), wristL: [-50, 60, 0], wristR: [-50, -60, 0], ...fist('L', -50), ...fist('R', -50), neck: [-4, 0, 0] }, 1.1, 1.8]) },
  // ---------------- from Hughes (Six-Minute X-Ray) and the other books
  { id: 'fig-leaf', part: 'Kollar', name: 'İncir yaprağı (eller kasıkta birleşik)', match: ['incir yaprağı', 'fig leaf', 'kasık'],
    keys: seq([{ ...ik2(0.05, -0.33, 0.1, 1, -0.2, -0.3), wristL: [0, 60, 0], wristR: [0, -60, 0], ...fist('L', -40), ...fist('R', -40) }, 1.2, 2.4]) },
  { id: 'single-arm-wrap', part: 'Kollar', name: 'Tek kol sarma (kol karnın önünde)', match: ['tek kol sarma', 'tek kol'],
    keys: seq([{ ikL: L(-0.12, -0.2, 0.14, 1, -0.3, 0), wristL: [0, 0, -40], ...fist('L', -50) }, 1.2, 2.4]) },
  { id: 'elbow-close', part: 'Kollar', name: 'Dirsekleri gövdeye kapatmak', match: ['dirsek kapan', 'dirsekleri'],
    keys: seq([{ ...ik2(0.08, -0.13, 0.22, 0.2, -1, -0.2), wristL: [0, 40, 0], wristR: [0, -40, 0], shrugL: 0.015, shrugR: 0.015 }, 0.6, 2]) },
  { id: 'shoulders-up', part: 'Duruş', name: 'Omuzlar kulaklara doğru kalkık (korku/kaplumbağa)', match: ['omuzlar', 'kalkan omuz', 'kaplumbağa'],
    keys: seq([{ shrugL: 0.045, shrugR: 0.045, neck: [6, 0, 0], face: { browInL: 2, browInR: 2, press: 0.5 } }, 0.5, 2.2]) },
  { id: 'one-shrug', part: 'Kollar', name: 'Tek taraflı omuz silkme', match: ['tek taraflı omuz', 'tek taraflı silk', 'tek omuz'],
    keys: [[0, R], [0.6, { face: { smile: 0.2 } }], [0.8, { shrugR: 0.05, face: { smile: 0.2 } }], [1.1, { face: { smile: 0.2 } }], [2.2, R]] },
  { id: 'hand-chest', part: 'Eller', name: 'Avuç göğsün ortasında', match: ['eli göğse', 'göğse koy', 'kalbe'],
    keys: seq([{ ikR: Rr(-0.02, 0.1, 0.18, 1, -0.7, 0), wristR: [-70, -90, 0], ...flat('R'), face: { browInL: 1.5, browInR: 1.5 } }, 1, 2.2]) },
  { id: 'truth-plane', part: 'Eller', name: 'Bel hizasında açık avuçlarla anlatmak', match: ['doğruluk düzlemi', 'bel hizası', 'açık avuç'],
    keys: (() => { const a = { ...ik2(0.15, -0.12, 0.27, 1, -0.6, -0.2), wristL: [0, -60, 0], wristR: [0, 60, 0], ...flat('L'), ...flat('R'), face: { smile: 0.2 } }; const b = { ...a, ...ik2(0.18, -0.1, 0.28, 1, -0.6, -0.2) }; return [[0, R], [1, a], [1.5, b], [2, a], [2.5, b], [3.2, a], [4.2, R]]; })() },
  { id: 'hush', part: 'Eli yüze götürme', name: 'Parmakları dudakların üzerine koymak (susturma)', match: ['susturma', 'hushing', 'parmak dudak'],
    keys: seq([{ ikR: Rr(0.03, 0.4, 0.17, 1, -0.9, 0.1), wristR: [-20, -90, 40], ...flat('R'), face: { lidL: 0.9, lidR: 0.9 } }, 0.9, 2]) },
  { id: 'throat-touch', part: 'Eli yüze götürme', name: 'Boğaza / boynun önüne dokunmak', match: ['boğaz', 'boyuna dokun'],
    keys: seq([{ ikR: Rr(0.0, 0.25, 0.13, 1, -0.8, 0), wristR: [-60, -90, 0], ...flat('R'), face: { press: 0.4 } }, 0.9, 1.8]) },
  { id: 'object-insert', part: 'Dudaklar', name: 'Parmağı / nesneyi ağza götürmek', match: ['nesne sok', 'ağza', 'kalemi'],
    keys: seq([{ ikR: Rr(0.01, 0.36, 0.18, 1, -0.9, 0), wristR: [-30, -90, 0], ...point('R'), face: { open: 0.15, gazeY: 0.3 } }, 0.9, 2]) },
  { id: 'button-up', part: 'Kollar', name: 'Ceketi iliklemek / gömleği kapatmak (bariyer)', match: ['bariyer', 'ilikle', 'kapatmak'],
    keys: (() => { const a = { ...ik2(0.02, -0.02, 0.17, 1, -0.6, 0), wristL: [-40, 60, 0], wristR: [-40, -60, 0], ...fist('L', -50), ...fist('R', -50) }; const b = { ...a, ...ik2(0.02, -0.08, 0.17, 1, -0.6, 0) }; return [[0, R], [1, a], [1.6, b], [2.6, b], [3.6, R]]; })() },
  { id: 'blink-rapid', part: 'Gözler', name: 'Hızlanan göz kırpma (stres)', match: ['kırpma', 'göz kırp'],
    keys: (() => { const o = F({ lidL: 1, lidR: 1 }), c = F({ lidL: 0, lidR: 0 }); const k = [[0, R]]; let t = 0.6; for (let i = 0; i < 7; i++) { k.push([t, c]); t += 0.09; k.push([t, o]); t += 0.22; } k.push([t + 0.6, R]); return k; })() },
  { id: 'confirm-glance', part: 'Gözler', name: 'Onay bakışı (cevaptan önce yandakine bakmak)', match: ['onay bakışı', 'yandaki'],
    keys: [[0, R], [0.7, F({ gazeX: 0.95, gazeY: 0.1 }, { head: [0, 14, 0] })], [1.2, F({ gazeX: 0.95, gazeY: 0.1 }, { head: [0, 14, 0] })], [1.6, F({ open: 0.25 })], [2.6, R]] },
  { id: 'feet-exit', part: 'Bacaklar', name: 'Üst beden size dönük, ayaklar çıkışa', match: ['çıkış', 'kapıya', 'ayaklar'],
    keys: seq([{ hips: [0, 40, 0], spine: [0, -20, 0], chest: [0, -18, 0] }, 1.4, 2.6]) },
  { id: 'dominant-back', part: 'Bacaklar', name: 'Baskın ayak geri, hafif yan duruş', match: ['baskın bacak', 'baskın ayak', 'geri çekil'],
    keys: seq([{ hipR: [14, 0, -2], kneeR: [-6, 0, 0], ankleR: [-6, 0, 0], hips: [0, -12, 0], chest: [0, 8, 0] }, 1, 2.4]) },
  { id: 'foot-tap', part: 'Bacaklar', name: 'Ayağı tıklatmak / kıpırdanma', match: ['kıpırdan', 'ayak tık', 'tıklat'],
    keys: (() => { const u = { ankleR: [-18, 0, 0] }, d = { ankleR: [2, 0, 0] }; const k = [[0, R]]; let t = 0.6; for (let i = 0; i < 7; i++) { k.push([t, u]); t += 0.18; k.push([t, d]); t += 0.18; } k.push([t + 0.5, R]); return k; })() },
  { id: 'preen', part: 'Flört', name: 'Kendine çekidüzen vermek (saç, yaka, kol)', match: ['çekidüzen', 'hijyenik', 'düzelt'],
    keys: (() => { const a = { ikR: Rr(-0.12, 0.45, 0.02, 1, -0.4, -0.2), wristR: [-30, -60, 0], ...flat('R') }; const b = { ikL: L(-0.17, 0.12, 0.08, 1, -0.6, 0.2), ...fist('L', -60), ikR: Rr(0.18, -0.12, 0.12, 1, -0.6, -0.2) }; return [[0, R], [1, a], [1.8, a], [2.6, b], [3.4, b], [4.3, R]]; })() },
];

// Authoring convention above treats +Y on a shoulder as "toward the body midline";
// in the rig, −Y is inward for the left arm (and +Y for the right). Flip once here.
(() => {
  const done = new WeakSet();
  for (const g of GESTURES) for (const [, p] of g.keys) {
    if (!p || done.has(p) || p === R) continue;
    done.add(p);
    for (const k of Object.keys(p)) if (k.startsWith('shoulder')) { const [x, y, z] = p[k]; p[k] = [x, -y, z]; }
  }
})();
