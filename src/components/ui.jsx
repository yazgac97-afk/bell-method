import { useEffect, useRef, useState } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import { sfx } from './fx.js';

export function go(path) {
  location.hash = path;
}

export function Icon({ name, size = 20 }) {
  const p = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': 1.7,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
  };
  const paths = {
    lens: (
      <>
        <circle cx="10" cy="10" r="6" />
        <path d="M14.5 14.5 20 20" />
      </>
    ),
    frame: (
      <>
        <rect x="3.5" y="4.5" width="17" height="15" rx="1.5" />
        <path d="m6.5 16 4-4.5 3 3 2-2 2.5 3.5" />
        <circle cx="9" cy="8.5" r="1.2" />
      </>
    ),
    person: (
      <>
        <circle cx="12" cy="8" r="3.5" />
        <path d="M5 20c1-3.6 3.8-5.5 7-5.5s6 1.9 7 5.5" />
      </>
    ),
    target: (
      <>
        <circle cx="12" cy="12" r="8" />
        <circle cx="12" cy="12" r="4.5" />
        <circle cx="12" cy="12" r="1" />
      </>
    ),
    moon: <path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z" />,
    home: (
      <>
        <path d="M4 10.5 12 4l8 6.5" />
        <path d="M6 9.5V20h12V9.5" />
      </>
    ),
    calendar: (
      <>
        <rect x="4" y="5" width="16" height="15" rx="2" />
        <path d="M4 10h16M9 3v4M15 3v4" />
      </>
    ),
    book: (
      <>
        <path d="M5 4.5h10a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3Z" />
        <path d="M5 17a3 3 0 0 1 3-3h10" />
      </>
    ),
    chart: (
      <>
        <path d="M4 20h16" />
        <path d="M7 16v-5M12 16V7M17 16v-8" />
      </>
    ),
    gear: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8" />
      </>
    ),
    back: <path d="M15 5 8 12l7 7" />,
    check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
    eye: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="3" /></>,
    plus: <path d="M12 5v14M5 12h14" />,
    x: <path d="M6 6l12 12M18 6 6 18" />,
    chevron: <path d="m9 5 7 7-7 7" />,
    play: <path d="M8 5.5v13l10-6.5Z" />,
    pause: <path d="M8 5v14M16 5v14" />,
    list: <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />,
    flame: <path d="M12 21c4 0 6.5-2.6 6.5-6.2 0-3.6-2.8-5.5-3.9-8.8-.6 1.8-1.6 3-3 3.6.3-2.6-.7-4.9-2.6-6.6.2 3.2-3.5 5.6-3.5 10.3C5.5 17.9 8 21 12 21Z" />,
    bolt: <path d="M13 3 5 14h6l-1 7 8-11h-6Z" />,
    sun: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
      </>
    ),
    gym: (
      <>
        <path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="6.5" />
        <path d="m16 16 4.5 4.5" />
      </>
    ),
    download: <path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" />,
    folder: <path d="M3.5 7.5A1.5 1.5 0 0 1 5 6h4l2 2h8a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5Z" />,
    trend: <><path d="M4 18 10 12l4 4 6-8" /><path d="M15 8h5v5" /></>,
    spark: <><path d="M12 3.5 13.8 10.2 20.5 12 13.8 13.8 12 20.5 10.2 13.8 3.5 12 10.2 10.2Z" /></>,
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    forward: <path d="m9 5 7 7-7 7" />,
    star: <path d="m12 4 2.5 5.1 5.6.8-4 3.9.9 5.6L12 16.8l-5 2.6.9-5.6-4-3.9 5.6-.8Z" />,
    starOn: <path fill="currentColor" d="m12 4 2.5 5.1 5.6.8-4 3.9.9 5.6L12 16.8l-5 2.6.9-5.6-4-3.9 5.6-.8Z" />,
    panel: <><rect x="3.5" y="4.5" width="17" height="15" rx="2" /><path d="M9 4.5v15" /></>,
    grid: <><rect x="4" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" /></>,
    focus: <path d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15" />,
    globe: <><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.5 2.6 3.5 5.4 3.5 8.5s-1 5.9-3.5 8.5c-2.5-2.6-3.5-5.4-3.5-8.5s1-5.9 3.5-8.5Z" /></>,
    zoomIn: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5M8.5 11h5M11 8.5v5" /></>,
    zoomOut: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5M8.5 11h5" /></>,
    fit: <><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M9 9h6v6H9z" /></>,
    reset: <><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" /><path d="M4.5 4.5v4h4" /></>,
    edit: <><path d="M5 19h4L19 9l-4-4L5 15Z" /><path d="m13.5 6.5 4 4" /></>,
    trash: <><path d="M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7" /></>,
    undo: <><path d="M9 7 4.5 11.5 9 16" /><path d="M4.5 11.5H15a4.5 4.5 0 0 1 0 9h-3" /></>,
    pin: <><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.3" /></>,
    expand: <path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" />,

    link: (
      <>
        <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
        <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
      </>
    ),
  };
  return <svg {...p}>{paths[name] || null}</svg>;
}

export function Header({ title, kicker, back, actions }) {
  const [mini, setMini] = useState(false);
  useEffect(() => {
    const on = () => setMini(window.scrollY > 70);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return (
    <>
      <div class={`topbar ${mini ? 'show' : ''}`} aria-hidden={!mini}>
        {back ? (
          <button class="icon-btn flat" aria-label="Back" onClick={() => history.back()}><Icon name="back" /></button>
        ) : <span class="topbar-sp" />}
        <b class="topbar-t">{title}</b>
        <div class="hdr-actions">{actions}</div>
      </div>
      <header class="hdr">
        {back && (
          <button class="icon-btn" aria-label="Back" onClick={() => history.back()}>
            <Icon name="back" />
          </button>
        )}
        <div class="hdr-text">
          {kicker && <div class="kicker">{kicker}</div>}
          <h1>{title}</h1>
        </div>
        {actions && <div class="hdr-actions">{actions}</div>}
      </header>
    </>
  );
}

export function Card({ children, class: cls = '', onClick }) {
  return (
    <div class={`card ${cls} ${onClick ? 'tap' : ''}`} onClick={onClick}>
      {children}
    </div>
  );
}

export function Ring({ value, size = 92, stroke = 7, label, sub }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value || 0));
  return (
    <div class="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--line)" stroke-width={stroke} fill="none" />
        {v > 0 && <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="var(--brass)"
          stroke-width={stroke}
          fill="none"
          stroke-linecap="round"
          stroke-dasharray={`${c * v} ${c}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dasharray .5s ease' }}
        />}
      </svg>
      <div class="ring-label">
        <b>{label}</b>
        {sub && <span>{sub}</span>}
      </div>
    </div>
  );
}

export function ProbSlider({ value, onChange }) {
  return (
    <div class="prob">
      <input
        type="range"
        min="5"
        max="95"
        step="5"
        value={value}
        onInput={(e) => onChange(+e.currentTarget.value)}
      />
      <span class="prob-v">{value}%</span>
    </div>
  );
}

export function Timer({ seconds, label, onDone, autoStart = false }) {
  const [left, setLeft] = useState(seconds);
  const [run, setRun] = useState(autoStart);
  const [focus, setFocus] = useState(false);
  const doneRef = useRef(false);
  const runRef = useRef(run);
  runRef.current = run;
  useEffect(() => {
    const t = () => setRun((r) => !r);
    const f = () => setFocus((x) => !x);
    window.addEventListener('bm:timer', t);
    const c = () => setFocus(false);
    window.addEventListener('bm:focus', f);
    window.addEventListener('bm:close', c);
    return () => { window.removeEventListener('bm:timer', t); window.removeEventListener('bm:focus', f); window.removeEventListener('bm:close', c); };
  }, []);
  useEffect(() => {
    if (!run) return;
    const t = setInterval(() => {
      setLeft((l) => {
        if (l <= 1) {
          clearInterval(t);
          setRun(false);
          if (!doneRef.current) {
            doneRef.current = true;
            try {
              navigator.vibrate && navigator.vibrate([200, 100, 200]);
            } catch (e) {}
            onDone && onDone();
          }
          return 0;
        }
        return l - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [run]);
  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');
  const pct = 1 - left / seconds;
  return (
    <>
    {focus && createPortal(
      <div class="focus-timer" onClick={() => setFocus(false)}>
        <div class="kicker">{label}</div>
        <div class="focus-digits">{mm}:{ss}</div>
        <div class="focus-ring"><i style={{ width: `${pct * 100}%` }} /></div>
        <div class="focus-btns" onClick={(e) => e.stopPropagation()}>
          {left > 0 && <button class="btn primary" onClick={() => setRun(!run)}>{run ? 'Pause' : 'Start'}</button>}
          <button class="btn ghost" onClick={() => setFocus(false)}>Exit focus</button>
        </div>
        <div class="muted small">Space = start/pause · F or tap = exit</div>
      </div>,
      document.body
    )}
    <div class={`timer ${run ? 'on' : ''} ${left === 0 ? 'done' : ''}`}>
      <div class="timer-bar" style={{ width: `${pct * 100}%` }} />
      <div class="timer-row">
        <div>
          <div class="kicker">{label}</div>
          <div class="timer-digits">
            {mm}:{ss}
          </div>
        </div>
        <div class="timer-btns">
          {left > 0 && (
            <button class="icon-btn solid" title="Start / pause (Space)" onClick={() => setRun(!run)} aria-label={run ? 'Pause' : 'Start'}>
              <Icon name={run ? 'pause' : 'play'} />
            </button>
          )}
          <button class="icon-btn" aria-label="Focus mode" title="Focus mode (F)" onClick={() => setFocus(true)}>
            ⤢
          </button>
          <button
            class="btn ghost sm"
            onClick={() => {
              setRun(false);
              setLeft(seconds);
              doneRef.current = false;
            }}
          >
            Reset
          </button>
        </div>
      </div>
    </div>
    </>
  );
}

// A list where Enter adds an item; each item can carry a tag.
export function FactList({ items, onChange, placeholder = 'Add a plain fact…', tags, defaultTag, min }) {
  const [txt, setTxt] = useState('');
  const [tag, setTag] = useState(defaultTag || (tags && tags[0]) || null);
  const add = () => {
    const t = txt.trim();
    if (!t) return;
    onChange([...items, tags ? { text: t, tag } : { text: t }]);
    setTxt('');
  };
  return (
    <div class="facts">
      <div class="facts-head">
        <span class={`count ${min && items.length >= min ? 'ok' : ''}`}>
          {items.length}
          {min ? ` / ${min}` : ''} {items.length === 1 ? 'fact' : 'facts'}
        </span>
        {tags && (
          <div class="chips">
            {tags.map((t) => (
              <button class={`chip ${t === tag ? 'on' : ''}`} onClick={() => setTag(t)}>
                {t}
              </button>
            ))}
          </div>
        )}
      </div>
      <ol class="fact-items">
        {items.map((it, i) => (
          <li>
            <span class="fi-n">{i + 1}</span>
            <span class="fi-t">{it.text}</span>
            {it.tag && <span class="tag">{it.tag}</span>}
            <button class="x" aria-label="Remove" onClick={() => onChange(items.filter((_, j) => j !== i))}>
              <Icon name="x" size={14} />
            </button>
          </li>
        ))}
      </ol>
      <div class="add-row">
        <input
          value={txt}
          placeholder={placeholder}
          onInput={(e) => setTxt(e.currentTarget.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
        />
        <button class="icon-btn solid" onClick={add} aria-label="Add">
          <Icon name="plus" />
        </button>
      </div>
    </div>
  );
}

export function Hypotheses({ items, onChange, locked, lockedMsg, placeholder = 'Hypothesis, e.g. works in finance' }) {
  const [txt, setTxt] = useState('');
  const [p, setP] = useState(60);
  if (locked) return <div class="locked">{lockedMsg}</div>;
  const add = () => {
    const t = txt.trim();
    if (!t) return;
    onChange([...items, { text: t, p, result: null }]);
    setTxt('');
    setP(60);
  };
  return (
    <div class="hyps">
      {items.map((h, i) => (
        <div class="hyp">
          <div class="hyp-t">
            {h.text} <b class="pct">{h.p}%</b>
          </div>
          <button class="x" aria-label="Remove" onClick={() => onChange(items.filter((_, j) => j !== i))}>
            <Icon name="x" size={14} />
          </button>
        </div>
      ))}
      <input value={txt} placeholder={placeholder} onInput={(e) => setTxt(e.currentTarget.value)} />
      <ProbSlider value={p} onChange={setP} />
      <button class="btn ghost" onClick={add}>
        <Icon name="plus" size={16} /> Add hypothesis
      </button>
    </div>
  );
}

export function Resolve({ value, onChange }) {
  return (
    <div class="resolve">
      <button class={`seg ${value === true ? 'yes' : ''}`} onClick={() => onChange(value === true ? null : true)}>
        Right
      </button>
      <button class={`seg ${value === false ? 'no' : ''}`} onClick={() => onChange(value === false ? null : false)}>
        Wrong
      </button>
    </div>
  );
}

export function Toast({ msg }) {
  if (!msg) return null;
  const m = typeof msg === 'string' ? { text: msg } : msg;
  return (
    <div class="toast">
      {m.text}
      {m.action && (
        <button class="toast-act" onClick={() => { m.action.fn(); toastSetter && toastSetter(''); }}>
          {m.action.label}
        </button>
      )}
    </div>
  );
}

let toastSetter = null;
export function useToastHost() {
  const [msg, setMsg] = useState('');
  toastSetter = setMsg;
  return msg;
}
export function toast(m, action) {
  if (!toastSetter) return;
  toastSetter(action ? { text: m, action } : m);
  clearTimeout(toast._t);
  toast._t = setTimeout(() => toastSetter(''), action ? 5000 : 1800);
}

export function buzz(ms = 10) {
  try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {}
  sfx(ms >= 40 ? 'bad' : ms <= 6 ? 'tap' : ms <= 16 ? 'ok' : 'tap');
}
