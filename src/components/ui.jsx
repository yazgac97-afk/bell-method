import { tagLabel } from '../modules/index.js';
import * as L from 'lucide-preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import { sfx } from './fx.js';

export function go(path) {
  location.hash = path;
}

// 11.0: one icon family (Lucide, ISC licence) behind the original <Icon name> API.
const ICONS = {
  lens: L.Search, frame: L.Images, person: L.Users, target: L.Crosshair, moon: L.Moon, home: L.LayoutDashboard,
  calendar: L.CalendarDays, book: L.LibraryBig, chart: L.ChartLine, gear: L.Settings, back: L.ArrowLeft, check: L.Check,
  eye: L.Eye, plus: L.Plus, x: L.X, chevron: L.ChevronRight, play: L.Play, pause: L.Pause, list: L.List, flame: L.Flame,
  bolt: L.Zap, sun: L.Sun, gym: L.ScanEye, search: L.Search, download: L.Download, folder: L.FolderSearch,
  trend: L.ChartNoAxesCombined, spark: L.Bot, menu: L.Menu, forward: L.ArrowRight, star: L.Star, starOn: L.Star,
  panel: L.PanelLeft, grid: L.LayoutGrid, focus: L.Focus, globe: L.Globe, zoomIn: L.ZoomIn, zoomOut: L.ZoomOut,
  fit: L.Maximize, reset: L.RotateCcw, edit: L.Pencil, trash: L.Trash2, undo: L.Undo2, redo: L.Redo2, pin: L.Pin,
  expand: L.Expand, link: L.Link, notebook: L.NotebookPen, journal: L.BookOpen, logs: L.ScrollText, keyboard: L.Keyboard,
  help: L.CircleHelp, sigma: L.Sigma, users: L.Users, history: L.History, panelRight: L.PanelRight, palette: L.Palette,
  sliders: L.SlidersHorizontal, wifiOff: L.WifiOff, refresh: L.RefreshCw, alert: L.TriangleAlert, info: L.Info,
  clock: L.Clock, trophy: L.Trophy, tree: L.Network, unpin: L.PinOff, grip: L.GripVertical, video: L.Video,
  image: L.Image, copy: L.Copy, save: L.Save, send: L.Send, square: L.Square, down: L.ChevronDown, left: L.ChevronLeft,
  ok: L.CircleCheck, bad: L.CircleX, lock: L.Lock, type: L.Type, bookmark: L.Bookmark, lab: L.FlaskConical,
  brain: L.Brain, timer: L.Timer, shield: L.Shield, key: L.KeyRound, images: L.Images, cases: L.FolderSearch,
  stepBack: L.StepBack, stepFwd: L.StepForward, rotate: L.RotateCcw, maximize: L.Maximize2, columns: L.Columns2, move: L.Move, filter: L.Filter, sort: L.ArrowUpDown, note: L.StickyNote,
  shuffle: L.Shuffle, bayes: L.Sigma, calib: L.ChartNoAxesCombined, ai: L.Bot, library: L.LibraryBig, progress: L.ChartLine,
};
export function Icon({ name, size = 20, label }) {
  const C = ICONS[name];
  if (!C) return <svg width={size} height={size} aria-hidden="true" />;
  return <C size={size} strokeWidth={1.75} aria-hidden={label ? undefined : 'true'} aria-label={label} fill={name === 'starOn' ? 'currentColor' : 'none'} />;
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
          <button class="icon-btn flat" aria-label={document.documentElement.lang === 'tr' ? 'Geri' : 'Back'} onClick={() => history.back()}><Icon name="back" /></button>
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
                {tagLabel(t)}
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
            {it.tag && <span class="tag">{tagLabel(it.tag)}</span>}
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
