// Paul Ekman — one combined module from three books: Unmasking the Face (yüz haritaları),
// Emotions Revealed (duyguların deneyimi) and Telling Lies (yalan ipuçları), always taught through our clips.
// Extra tabs: Yüz haritası (three regions per emotion, with clips), 14 yüz testi (ER appendix) and Göz kırpma testi (Ekman's blink drill
// on our figures: the peak frame flashes for a fraction of a second).
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import BookCourse, { CardClips, CLIPS_OF } from './BookCourse.jsx';
import { CLIPS } from '../videos.js';
import { CARDS, shuffle } from '../okuma.js';
import { update } from '../store.js';
import { buzz } from '../components/ui.jsx';
import { sfx } from '../components/fx.js';
import { Player, useSrc } from './Videos.jsx';

export const EK_PARTS = ['Ekman · Unmasking the Face', 'Ekman · Emotions Revealed', 'Ekman · Telling Lies'];

// Unmasking the Face, review figures of chapters 4-9 (paraphrased)
const MAP = [
  { e: 'Şaşkınlık', clip: 'ek-sur-full', card: 'ek-uf04-25',
    brow: 'Kalkık ve kavisli; kaş altı deri gerili; alında boydan boya yatay çizgiler.',
    eyes: 'Kocaman açık; üst kapak kalkık, alt kapak gevşek; irisin üstünde beyaz.',
    low: 'Çene düşük; dudaklar ve dişler aralık, gevşek; gerilme yok.',
    note: 'En kısa duygu. Yoğunluğu çenenin ne kadar düştüğü gösterir.' },
  { e: 'Korku', clip: 'ek-fear-full', card: 'ek-uf05-24',
    brow: 'Kalkık ve birbirine çekik, daha düz; yatay çizgiler alnın ortasında.',
    eyes: 'Üst kapak kalkık (beyaz görünür), alt kapak gergin ve yukarıda.',
    low: 'Ağız açık; dudaklar gergin, geriye çekik ya da gerilmiş.',
    note: 'Korku kaşı istemle zor yapılır: göründüğünde güvenilir.' },
  { e: 'İğrenme', clip: 'ek-dis-full', card: 'ek-uf06-22',
    brow: 'İnik, üst kapağı aşağı çeker (önemsiz öğe).',
    eyes: 'Alt kapak yanakla yukarı itilmiş, altında çizgiler; gergin değil.',
    low: 'Üst dudak kalkık; burun kırışık; yanak kalkık; alt dudak kalkık ya da düşük ve öne.',
    note: 'Aşağılama: tek taraflı kalkık ağız köşesi, hafif bastırılmış dudaklar.' },
  { e: 'Öfke', clip: 'ek-ang-closed', card: 'ek-uf07-27',
    brow: 'İnik ve birbirine çekik; kaşlar arasında dikey çizgiler.',
    eyes: 'Alt ve üst kapak gergin; sert, sabit, bazen fırlak bakış.',
    low: 'Dudaklar sıkıca bastırılmış (köşeler düz/aşağı) ya da kare biçiminde açık.',
    note: 'Üç bölgede birden görünmezse belirsizdir (konsantrasyon, kararlılık…).' },
  { e: 'Mutluluk', clip: 'ek-hap-full', card: 'ek-uf08-20',
    brow: 'Katılmaz.',
    eyes: 'Alt kapağın altında çizgiler, kapak kalkık ama gergin değil; kaz ayağı.',
    low: 'Köşeler geri ve yukarı; nazolabial kıvrım; yanaklar kalkık.',
    note: 'Yoğunluğu köşelerin genişliği belirler, ağzın açıklığı değil.' },
  { e: 'Üzüntü', clip: 'ek-sad-full', card: 'ek-uf09-23',
    brow: 'İç uçlar yukarı çekik; kaş altında üçgen; bazen alında omega.',
    eyes: 'Üst kapağın iç köşesi kalkık; bakış çoğu zaman aşağı.',
    low: 'Köşeler aşağı ya da dudaklar titrek.',
    note: 'Üzüntü kaşı istemle zor yapılır: göründüğünde güvenilir.' },
];

function FaceMap() {
  const byKey = useMemo(() => Object.fromEntries(CLIPS.map((c) => [c.k, c])), []);
  const [open, setOpen] = useState(null);
  return (
    <div>
      <p class="small muted">Altı duygunun üç bölgedeki haritası (Unmasking the Face, bölüm özetleri). Bir satıra dokun: figüranın videosunu ve kartı aç.</p>
      {MAP.map((m) => {
        const clip = byKey[m.clip];
        const card = CARDS.find((c) => c.id === m.card);
        return (
          <div class="ek-map">
            <button class="ek-map-h" onClick={() => setOpen(open === m.e ? null : m.e)}><b>{m.e}</b>{clip ? <span class="chip">▶</span> : null}</button>
            <div class="ek-map-g">
              <span class="ek-r">Kaş / alın</span><span>{m.brow}</span>
              <span class="ek-r">Göz / kapak</span><span>{m.eyes}</span>
              <span class="ek-r">Alt yüz</span><span>{m.low}</span>
            </div>
            <p class="small muted">{m.note}</p>
            {open === m.e && <>{clip && <Player clip={clip} hideTitle />}{card && <CardClips card={card} />}</>}
          </div>
        );
      })}
    </div>
  );
}

// Göz kırpma testi: label → clip keys (pure expressions only)
const BLINK = {
  'Şaşkınlık': ['ek-sur-full', 'ek-sur-intensity', 'fx-surprise-real', 'ek-tl-real-surprise'],
  'Korku': ['ek-fear-full', 'ek-fear-intensity', 'ek-fear-apprehensive', 'ek-fear-frozen', 'ek-er-terror', 'ek-er-worry-brow', 'ek-test-06', 'ek-test-12'],
  'İğrenme': ['ek-dis-full', 'ek-dis-lower-only', 'ek-dis-extreme', 'ek-er-disgust-extreme', 'ek-er-nose-wrinkle', 'ek-er-upper-lip', 'ek-test-02', 'ek-test-07'],
  'Aşağılama': ['ek-contempt', 'ek-contempt-sneer', 'ek-er-contempt-corner', 'ek-test-14'],
  'Öfke': ['ek-ang-closed', 'ek-ang-open', 'ek-ang-subtle-3', 'ek-er-glare', 'ek-er-jaw-thrust', 'ek-test-08', 'ek-test-13'],
  'Mutluluk': ['ek-hap-full', 'ek-hap-smile-grin', 'ek-hap-slight', 'ek-tl-felt-smile', 'ek-test-04'],
  'Üzüntü': ['ek-sad-full', 'ek-sad-tremble', 'ek-sad-gaze-down', 'ek-test-01', 'ek-test-03'],
};

function Flash({ clip, ms, at, onDone }) {
  const src = useSrc(clip);
  const [phase, setPhase] = useState('load'); // load → show → hidden
  const v = useRef(null);
  useEffect(() => setPhase('load'), [clip.k]);
  const seeked = () => { if (phase !== 'load') return; setPhase('show'); setTimeout(() => { setPhase('hidden'); onDone(); }, ms); };
  return (
    <span class="alb-img ek-flash">
      {src && <video ref={v} class={`still ${phase === 'show' ? 'ok' : ''}`} src={src} muted playsInline preload="auto"
        onLoadedMetadata={(e) => { const x = e.currentTarget; try { x.currentTime = Math.min(at, (x.duration || 4) - 0.2); } catch (z) {} }}
        onSeeked={seeked} />}
      {phase === 'load' && <span class="spin" />}
      {phase === 'hidden' && <span class="ek-flash-cover">?</span>}
    </span>
  );
}

function Blink() {
  const byKey = useMemo(() => Object.fromEntries(CLIPS.map((c) => [c.k, c])), []);
  const pool = useMemo(() => Object.entries(BLINK).flatMap(([e, ks]) => ks.filter((k) => byKey[k]).map((k) => ({ e, clip: byKey[k] }))), [byKey]);
  const [ms, setMs] = useState(300);
  const [q, setQ] = useState(null);
  const [shown, setShown] = useState(false);
  const [pick, setPick] = useState(null);
  const [second, setSecond] = useState(false);
  const [score, setScore] = useState({ n: 0, r: 0 });
  const next = () => {
    const it = pool[Math.floor(Math.random() * pool.length)];
    const others = shuffle(Object.keys(BLINK).filter((x) => x !== it.e)).slice(0, 3);
    setQ({ ...it, opts: shuffle([it.e, ...others]), at: 1.8 + Math.random() * 1.2 }); setShown(false); setPick(null); setSecond(false);
  };
  useEffect(() => { if (pool.length > 3) next(); }, [pool.length]);
  if (pool.length < 4) return <p class="small muted">Ekman videoları üretiliyor; en az birkaç duygu klibi gelince göz kırpma testi burada açılır. Kitaptaki alıştırma: resim bir kırpışlık görünür, ilk izlenimle karar verirsin.</p>;
  if (!q) return null;
  const answer = (x) => {
    if (pick) return;
    const ok = x === q.e; setPick(x); buzz(ok ? 10 : 40); sfx(ok ? 'win' : 'tap');
    setScore((s) => ({ n: s.n + 1, r: s.r + (ok ? 1 : 0) }));
    update((st) => { st.ekBlink = [...(st.ekBlink || []), { t: Date.now(), k: q.clip.k, e: q.e, p: x, ok, ms }].slice(-500); });
  };
  return (
    <div>
      <p class="small muted">Ekman’ın göz kırpma alıştırması (10. ve 11. bölüm): yüz bir anlığına görünür; ilk izlenimle karar ver. Mikro ifadeler 1/5 ile 1/25 saniye sürer. ({score.r}/{score.n})</p>
      <div class="chip-row">{[[500, 'Kolay 0,5 sn'], [300, 'Orta 0,3 sn'], [150, 'Zor 0,15 sn'], [80, 'Mikro 0,08 sn']].map(([v, l]) => <button class={`chip ${ms === v ? 'on' : ''}`} onClick={() => setMs(v)}>{l}</button>)}</div>
      <Flash clip={q.clip} ms={ms} at={q.at} onDone={() => setShown(true)} />
      {shown && <div class="case-opts">
        {q.opts.map((o, j) => {
          const st = pick ? (o === q.e ? 'ok' : o === pick ? 'no' : '') : '';
          return <button class={`btn ghost case-opt ${st}`} onClick={() => answer(o)}><kbd>{j + 1}</kbd>{o}</button>;
        })}
      </div>}
      {pick && <div class="scene-reveal">
        <div class={`sr-head ${pick === q.e ? 'ok' : 'no'}`}><span>{pick === q.e ? 'Doğru' : 'Cevap'}</span><b>{q.e}</b></div>
        {!second && <button class="btn ghost block" onClick={() => setSecond(true)}>Videoyu izle ve neyi kaçırdığını bul</button>}
        {second && <><Player clip={q.clip} hideTitle />{q.clip.c[0] && CARDS.find((c) => c.id === q.clip.c[0]) && <p class="hx-a">{CARDS.find((c) => c.id === q.clip.c[0]).back}</p>}</>}
        <button class="btn primary block" data-primary onClick={next}>Sonraki</button>
      </div>}
    </div>
  );
}

// Emotions Revealed, Ek: 14 maddelik yüz okuma testi, figüranlarımızla. Tur 1 kırpışlık, tur 2 bir saniye, tur 3 serbest.
const EMO = ['Öfke', 'Korku', 'Üzüntü', 'İğrenme', 'Aşağılama', 'Şaşkınlık', 'Mutluluk'];
// Key facial cues per emotion (Unmasking the Face, ch. 4–9), used to explain a wrong pick in the 14-face test.
const CUE = {
  'Öfke': 'kaşlar iner ve çatılır, bakış sertleşir, dudaklar bastırılır ya da kare biçimde açılır',
  'Korku': 'kaşlar kalkıp birbirine yaklaşır, üst kapak kalkar, alt kapak gerilir, dudaklar yana gerilir',
  'Üzüntü': 'kaşların iç uçları kalkar, üst kapak sarkar, dudak köşeleri aşağı iner',
  'İğrenme': 'burun kırışır, üst dudak kalkar, yanaklar yükselir',
  'Aşağılama': 'yalnızca bir taraftaki dudak köşesi gerilip hafifçe kalkar',
  'Şaşkınlık': 'kaşlar kavisli kalkar, gözler açılır, çene düşer ve ifade bir saniyeden kısa sürer',
  'Mutluluk': 'dudak köşeleri geri ve yukarı çekilir, yanaklar kalkar, göz kenarı kırışır',
};
const TEST = [
  { k: 'ek-test-01', ok: ['Üzüntü'], card: 'ek-er10-10' }, { k: 'ek-test-02', ok: ['İğrenme'], card: 'ek-er10-11' },
  { k: 'ek-test-03', ok: ['Üzüntü'], card: 'ek-er10-10' }, { k: 'ek-test-04', ok: ['Mutluluk'], card: 'ek-er10-12' },
  { k: 'ek-test-05', ok: ['Öfke'], card: 'ek-er10-13' }, { k: 'ek-test-06', ok: ['Korku'], card: 'ek-er10-14' },
  { k: 'ek-test-07', ok: ['İğrenme', 'Aşağılama'], card: 'ek-er10-11' }, { k: 'ek-test-08', ok: ['Öfke'], card: 'ek-er10-15' },
  { k: 'ek-test-09', ok: ['Öfke'], card: 'ek-er10-15' }, { k: 'ek-test-10', ok: ['Korku', 'Şaşkınlık'], card: 'ek-er10-16' },
  { k: 'ek-test-11', ok: ['Öfke'], card: 'ek-er10-17' }, { k: 'ek-test-12', ok: ['Korku'], card: 'ek-er10-18' },
  { k: 'ek-test-13', ok: ['Öfke'], card: 'ek-er10-19' }, { k: 'ek-test-14', ok: ['Aşağılama'], card: 'ek-er10-20' },
];
const ROUNDS = [[200, '1. tur: bir kırpışlık'], [1000, '2. tur: bir saniye'], [0, '3. tur: istediğin kadar']];

function FaceTest() {
  const byKey = useMemo(() => Object.fromEntries(CLIPS.map((c) => [c.k, c])), []);
  const items = useMemo(() => TEST.filter((t) => byKey[t.k]), [byKey]);
  const [round, setRound] = useState(0);
  const [i, setI] = useState(-1);
  const [ans, setAns] = useState([]);
  const [shown, setShown] = useState(false);
  if (items.length < 4) return <p class="small muted">Ekman’ın 14 maddelik yüz okuma testi (Emotions Revealed, Ek) figüranlarımızla hazırlanıyor ({items.length}/14 video hazır). Videolar gelince burada üç turda çözülür: bir kırpışlık, bir saniye ve serbest.</p>;
  const ms = ROUNDS[round][0];
  const it = items[i];
  const start = () => { setI(0); setAns([]); setShown(false); };
  const pickA = (x) => { const a = [...ans, { k: it.k, p: x, ok: it.ok.includes(x) }]; setAns(a); setShown(false); if (i + 1 < items.length) setI(i + 1); else { setI(items.length); update((st) => { st.ekTest = [...(st.ekTest || []), { t: Date.now(), round, n: a.length, r: a.filter((z) => z.ok).length }].slice(-100); }); } };
  if (i < 0) return (
    <div>
      <p class="small muted">Kitaptaki yöntem: önce her yüze bir kırpışlık bak ve sezgine güven; mola ver, sonra her birine bir saniye; istersen üçüncü turda istediğin kadar. Çoğu insan ilk turda 5, uzun bakışta 10 civarını geçemez: ifadeler hafif, kısmi ve bazen karışımdır.</p>
      <div class="chip-row">{ROUNDS.map(([v, l], j) => <button class={`chip ${round === j ? 'on' : ''}`} onClick={() => setRound(j)}>{l}</button>)}</div>
      <button class="btn primary block" data-primary onClick={start}>Testi başlat ({items.length} yüz)</button>
    </div>
  );
  if (i >= items.length) {
    const r = ans.filter((z) => z.ok).length;
    return (
      <div>
        <div class="sr-head ok"><span>Sonuç</span><b>{r}/{ans.length}</b></div>
        {ans.map((z, j) => { const t = items[j]; const card = CARDS.find((c) => c.id === t.card); return (
          <details class="ek-map"><summary><b>{j + 1}.</b> {z.ok ? '✓' : '✗'} senin: {z.p} · doğru: {t.ok.join(' / ')}</summary>
            <Player clip={byKey[t.k]} hideTitle />
            {card && <><p class="rv-cq">{card.title}</p><p class="hx-a">{card.back}</p></>}
            <p class="small"><b>{t.ok.join(' / ')}:</b> {t.ok.map((e) => CUE[e]).filter(Boolean).join('; ')}.</p>
            {!z.ok && z.p && CUE[z.p] && <p class="rv-mine small"><b>Senin seçimin ({z.p}) neden değil:</b> {z.p} yüzünde {CUE[z.p]}. Bu yüzde bu işaretleri değil, yukarıdakileri ara.</p>}
          </details>); })}
        <button class="btn primary block" data-primary onClick={() => { setRound(Math.min(round + 1, 2)); setI(-1); }}>Sonraki tura geç</button>
      </div>
    );
  }
  return (
    <div>
      <p class="small muted">{ROUNDS[round][1]} · {i + 1}/{items.length}</p>
      {ms ? <Flash clip={byKey[it.k]} ms={ms} at={2.2} onDone={() => setShown(true)} /> : <Player clip={byKey[it.k]} hideTitle />}
      {(shown || !ms) && <div class="case-opts">{EMO.map((o, j) => <button class="btn ghost case-opt" onClick={() => pickA(o)}><kbd>{j + 1}</kbd>{o}</button>)}</div>}
    </div>
  );
}

export default function Ekman() {
  return (
    <BookCourse
      book="ekman"
      title="Paul Ekman · Yüz, duygu, yalan"
      intro="Ekman'ın üç kitabı tek modülde: önce yüzdeki duygu haritaları (Unmasking the Face), sonra duyguların deneyimi (Emotions Revealed), en son yalan ipuçları (Telling Lies). Her ifade ve ipucu figüranlarımızın yakın plan videolarıyla öğretilir."
      parts={EK_PARTS}
      extraTabs={[['map', 'Yüz haritası', FaceMap], ['blink', 'Göz kırpma testi', Blink], ['test14', '14 yüz testi', FaceTest]]}
    />
  );
}
