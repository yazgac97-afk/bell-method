// Code-drawn animated explainer for cards that have no video clip (theory, numbers, models).
// The card's own text is split into steps and played like a short storyboard: a topic glyph
// animates on a small stage while each step slides in. Nothing is invented beyond the card text.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';

const GLYPH = {
  face: (
    <g>
      <circle class="ex-stroke" cx="60" cy="60" r="34" />
      <circle class="ex-fill ex-blink" cx="48" cy="54" r="3.5" />
      <circle class="ex-fill ex-blink" cx="72" cy="54" r="3.5" />
      <path class="ex-stroke ex-draw" d="M46 74 Q60 84 74 74" />
      <path class="ex-stroke ex-draw" d="M42 44 L54 46 M66 46 L78 44" />
    </g>
  ),
  eye: (
    <g>
      <path class="ex-stroke" d="M18 60 Q60 22 102 60 Q60 98 18 60 Z" />
      <circle class="ex-stroke ex-pupil" cx="60" cy="60" r="14" />
      <circle class="ex-fill ex-pupil" cx="60" cy="60" r="6" />
    </g>
  ),
  hand: (
    <g class="ex-wave">
      <path class="ex-stroke ex-draw" d="M44 96 L44 58 M52 96 L52 36 M60 96 L60 32 M68 96 L68 38 M76 96 L76 50" />
      <path class="ex-stroke" d="M40 96 Q60 108 80 96" />
      <path class="ex-stroke ex-draw" d="M44 66 Q34 60 30 70" />
    </g>
  ),
  body: (
    <g>
      <circle class="ex-stroke" cx="60" cy="24" r="10" />
      <path class="ex-stroke ex-draw" d="M60 34 L60 74 M60 74 L46 104 M60 74 L74 104" />
      <path class="ex-stroke ex-draw ex-arms" d="M60 46 L38 62 M60 46 L82 62" />
    </g>
  ),
  space: (
    <g>
      <circle class="ex-stroke ex-ring r1" cx="60" cy="60" r="12" />
      <circle class="ex-stroke ex-ring r2" cx="60" cy="60" r="26" />
      <circle class="ex-stroke ex-ring r3" cx="60" cy="60" r="40" />
      <circle class="ex-stroke ex-ring r4" cx="60" cy="60" r="54" />
      <circle class="ex-fill" cx="60" cy="60" r="4" />
    </g>
  ),
  cluster: (
    <g>
      <path class="ex-stroke ex-draw" d="M30 80 L60 34 L90 80 Z" />
      <circle class="ex-fill ex-pop p1" cx="30" cy="80" r="7" />
      <circle class="ex-fill ex-pop p2" cx="60" cy="34" r="7" />
      <circle class="ex-fill ex-pop p3" cx="90" cy="80" r="7" />
    </g>
  ),
  mask: (
    <g>
      <path class="ex-stroke" d="M24 44 Q60 30 96 44 Q94 84 60 96 Q26 84 24 44 Z" />
      <path class="ex-fill ex-blink" d="M38 56 Q46 50 54 56 Q46 62 38 56 Z" />
      <path class="ex-fill ex-blink" d="M66 56 Q74 50 82 56 Q74 62 66 56 Z" />
      <path class="ex-stroke ex-draw" d="M48 78 Q60 72 72 78" />
    </g>
  ),
  people: (
    <g>
      <circle class="ex-stroke ex-lean-l" cx="40" cy="48" r="12" />
      <circle class="ex-stroke ex-lean-r" cx="80" cy="48" r="12" />
      <path class="ex-stroke ex-draw" d="M22 96 Q40 66 58 96 M62 96 Q80 66 98 96" />
    </g>
  ),
  scale: (
    <g class="ex-tilt">
      <path class="ex-stroke" d="M60 24 L60 96 M36 96 L84 96 M24 44 L96 44" />
      <path class="ex-stroke ex-draw" d="M24 44 L14 70 L34 70 Z M96 44 L86 70 L106 70 Z" />
    </g>
  ),
  idea: (
    <g>
      <path class="ex-stroke" d="M60 22 Q86 22 86 50 Q86 66 72 76 L72 88 L48 88 L48 76 Q34 66 34 50 Q34 22 60 22 Z" />
      <path class="ex-stroke ex-draw" d="M50 96 L70 96 M53 104 L67 104" />
      <path class="ex-stroke ex-glow" d="M60 6 L60 14 M98 50 L106 50 M14 50 L22 50 M88 20 L94 14 M32 20 L26 14" />
    </g>
  ),
};

const TOPIC = {
  yuz: 'face', dudak: 'face', yuze_el: 'face', 'yuze-el': 'face', duygu: 'face', ifade: 'face',
  goz: 'eye', gozler: 'eye', nlp: 'eye',
  el: 'hand', eller: 'hand', nesneler: 'hand',
  kol: 'body', kollar: 'body', bacak: 'body', oturma: 'body', bas: 'body', durus: 'body', ayna: 'people',
  bolge: 'space', alan: 'space',
  kume: 'cluster', temel: 'cluster',
  yalan: 'mask', aldatma: 'mask',
  flort: 'people', iliski: 'people', elicit: 'people', ihtiyac: 'people', ikna: 'people',
  bayes: 'scale', karar: 'scale', olasilik: 'scale',
};
export const glyphFor = (card) => {
  const t = (card.topic || '').toString().toLowerCase();
  if (TOPIC[t]) return TOPIC[t];
  const h = `${card.title} ${card.front}`.toLocaleLowerCase('tr');
  if (/yüz|ifade|gülüm|kaş|dudak/.test(h)) return 'face';
  if (/göz|bakış|kırp/.test(h)) return 'eye';
  if (/el |avuç|parmak|tokalaş/.test(h)) return 'hand';
  if (/yalan|aldat|sızıntı|maske/.test(h)) return 'mask';
  if (/bölge|mesafe|alan/.test(h)) return 'space';
  if (/olasılık|oran|taban|%/.test(h)) return 'scale';
  return 'idea';
};

/** Split card text into at most `max` readable steps (sentence boundaries; long lists by ";"). */
export function stepsOf(card, max = 5) {
  const parts = (card.back || '').replace(/\s+/g, ' ').trim()
    .split(/(?<=[.!?…])\s+(?=[A-ZÇĞİÖŞÜ0-9“"'(])|;\s+/u).map((x) => x.trim()).filter((x) => x.length > 2);
  const out = [];
  for (const p of parts) {
    if (out.length < max) out.push(p);
    else out[max - 1] += ' ' + p;
  }
  return out.length ? out : [card.back || card.front || ''];
}

const reduced = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

export default function Explainer({ card, auto = true, compact = false }) {
  const steps = useMemo(() => stepsOf(card), [card && card.id]);
  const total = steps.length + 1; // step 0 = the question
  const [i, setI] = useState(0);
  const [play, setPlay] = useState(auto && !reduced());
  const t = useRef(null);
  useEffect(() => { setI(0); setPlay(auto && !reduced()); }, [card && card.id]);
  useEffect(() => {
    clearTimeout(t.current);
    if (!play) return;
    if (i >= total - 1) { setPlay(false); return; }
    const words = (i === 0 ? card.front : steps[i - 1]).split(' ').length;
    t.current = setTimeout(() => setI((x) => x + 1), Math.min(7000, 1600 + words * 260));
    return () => clearTimeout(t.current);
  }, [i, play, total]);
  if (!card) return null;
  const g = glyphFor(card);
  return (
    <figure class={`ex ${compact ? 'ex-compact' : ''}`} aria-label="Animated explainer">
      <div class={`ex-stage ex-g-${g}`} key={card.id + ':' + i}>
        <svg viewBox="0 0 120 120" role="img" aria-hidden="true">{GLYPH[g]}</svg>
        <div class="ex-text">
          <small class="ex-kicker">{i === 0 ? 'Question' : `Step ${i} / ${total - 1}`}</small>
          <p class="ex-line">{i === 0 ? card.front : steps[i - 1]}</p>
        </div>
      </div>
      <div class="ex-ctl">
        <button class="btn sm ghost" aria-label="Previous step" disabled={i === 0} onClick={() => { setPlay(false); setI(i - 1); }}>‹</button>
        <button class="btn sm ghost" aria-label={play ? 'Pause' : 'Play'} onClick={() => { if (i >= total - 1) setI(0); setPlay(!play); }}>{play ? 'Pause' : i >= total - 1 ? 'Replay' : 'Play'}</button>
        <button class="btn sm ghost" aria-label="Next step" disabled={i >= total - 1} onClick={() => { setPlay(false); setI(i + 1); }}>›</button>
        <span class="ex-dots" aria-hidden="true">{Array.from({ length: total }, (_, k) => <i class={k <= i ? 'on' : ''} />)}</span>
      </div>
      <figcaption class="small muted"><span>Drawn from the card text</span>{card.src ? <span> · {card.src}</span> : null}</figcaption>
    </figure>
  );
}
