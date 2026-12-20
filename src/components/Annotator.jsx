// Draw shapes on a painting: rectangle, square, triangle, ellipse, arrow, line, pen, numbered pins.
// Coordinates live in a 1000-wide viewBox (height = 1000 × aspect), so marks stay put at any size.
import { useEffect, useRef, useState } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import { useStore, update } from '../store.js';
import { Icon, buzz, toast } from './ui.jsx';
import { paintingUrl } from './PaintingView.jsx';
import { usePaintingSrc } from '../media.js';

const W = 1000;
export const COLORS = ['#ff4d4f', '#ff9f1a', '#ffd60a', '#34c759', '#14b8a6', '#3b82f6', '#a855f7', '#ec4899', '#ffffff', '#111111'];
const TOOLS = [
  ['select', '↖', 'Select'],
  ['rect', '▭', 'Rectangle'],
  ['square', '□', 'Square'],
  ['tri', '△', 'Triangle'],
  ['ellipse', '○', 'Circle'],
  ['arrow', '↗', 'Arrow'],
  ['line', '╱', 'Line'],
  ['pen', '✎', 'Pen'],
  ['pin', '①', 'Number'],
  ['text', 'T', 'Text'],
  ['pan', '✋', 'Move view'],
];
const WIDTHS = [[3, 'Thin'], [6, 'Medium'], [11, 'Thick']];
const PREF = 'bell-anno-prefs';

export function annoOf(s, p) { return ((s.annos || {})[p.file]) || null; }
function saveShapes(p, ar, shapes) {
  update((s) => {
    s.annos = s.annos || {};
    const old = s.annos[p.file] || {};
    if (shapes.length || old.notes || (old.pinNotes && Object.keys(old.pinNotes).length)) s.annos[p.file] = { ...old, ar, shapes };
    else delete s.annos[p.file];
  });
}
function saveMeta(p, ar, patch) {
  update((s) => { s.annos = s.annos || {}; const old = s.annos[p.file] || { ar, shapes: [] }; s.annos[p.file] = { ...old, ar: old.ar || ar, ...patch }; });
}
const imgSrc = (p) => p.src || paintingUrl(p);

function arrowHead(x1, y1, x2, y2, sw) {
  const a = Math.atan2(y2 - y1, x2 - x1), L = 14 + sw * 2.2, s = 0.45;
  return `${x2},${y2} ${x2 - L * Math.cos(a - s)},${y2 - L * Math.sin(a - s)} ${x2 - L * Math.cos(a + s)},${y2 - L * Math.sin(a + s)}`;
}
function norm(x, y, w, h) { return { x: w < 0 ? x + w : x, y: h < 0 ? y + h : y, w: Math.abs(w), h: Math.abs(h) }; }

export function Shape({ sh, sel, onDown }) {
  const common = {
    stroke: sh.c, 'stroke-width': sh.sw, fill: sh.fill ? sh.c : 'none', 'fill-opacity': sh.fill ? 0.28 : undefined,
    'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'pointer-events': onDown ? 'all' : 'none',
    onPointerDown: onDown ? (e) => onDown(e, sh) : undefined, class: sel ? 'sh sel' : 'sh',
  };
  if (sh.t === 'rect' || sh.t === 'square') { const r = norm(sh.x, sh.y, sh.w, sh.h); return <rect {...common} x={r.x} y={r.y} width={r.w} height={r.h} rx={2} />; }
  if (sh.t === 'ellipse') { const r = norm(sh.x, sh.y, sh.w, sh.h); return <ellipse {...common} cx={r.x + r.w / 2} cy={r.y + r.h / 2} rx={r.w / 2} ry={r.h / 2} />; }
  if (sh.t === 'tri') return <polygon {...common} points={`${sh.x + sh.w / 2},${sh.y} ${sh.x + sh.w},${sh.y + sh.h} ${sh.x},${sh.y + sh.h}`} />;
  if (sh.t === 'line') return <line {...common} x1={sh.x1} y1={sh.y1} x2={sh.x2} y2={sh.y2} />;
  if (sh.t === 'arrow') return (
    <g class={sel ? 'sh sel' : 'sh'} onPointerDown={onDown ? (e) => onDown(e, sh) : undefined} pointer-events={onDown ? 'all' : 'none'}>
      <line x1={sh.x1} y1={sh.y1} x2={sh.x2} y2={sh.y2} stroke={sh.c} stroke-width={sh.sw} stroke-linecap="round" />
      <polygon points={arrowHead(sh.x1, sh.y1, sh.x2, sh.y2, sh.sw)} fill={sh.c} stroke={sh.c} stroke-width={sh.sw * 0.6} stroke-linejoin="round" />
      <line x1={sh.x1} y1={sh.y1} x2={sh.x2} y2={sh.y2} stroke="transparent" stroke-width={Math.max(24, sh.sw * 3)} />
    </g>
  );
  if (sh.t === 'pen') return <polyline {...common} fill="none" points={sh.pts.map((p) => p.join(',')).join(' ')} />;
  if (sh.t === 'text') {
    const fs = 26 + sh.sw * 2.4;
    return (
      <text class={sel ? 'sh sel' : 'sh'} x={sh.x} y={sh.y} font-size={fs} font-weight="700" fill={sh.c} stroke="rgba(0,0,0,.75)" stroke-width={fs * 0.16}
        paint-order="stroke" style={{ fontFamily: 'var(--sans)' }} pointer-events={onDown ? 'all' : 'none'} onPointerDown={onDown ? (e) => onDown(e, sh) : undefined}>{sh.txt || ' '}</text>
    );
  }
  if (sh.t === 'pin') {
    const r = 22 + sh.sw * 1.5;
    const dark = ['#ffffff', '#ffd60a'].includes(sh.c.toLowerCase());
    return (
      <g class={sel ? 'sh sel' : 'sh'} onPointerDown={onDown ? (e) => onDown(e, sh) : undefined} pointer-events={onDown ? 'all' : 'none'}>
        <circle cx={sh.x} cy={sh.y} r={r} fill={sh.c} stroke="#000" stroke-opacity=".35" stroke-width="2" />
        <text x={sh.x} y={sh.y} text-anchor="middle" dominant-baseline="central" font-size={r * 1.15} font-weight="700" fill={dark ? '#111' : '#fff'} style={{ fontFamily: 'var(--sans)' }}>{sh.n}</text>
      </g>
    );
  }
  return null;
}

// read-only overlay used on the painting preview
export function AnnoLayer({ anno }) {
  if (!anno || !anno.shapes.length) return null;
  return (
    <svg class="anno-layer" viewBox={`0 0 ${W} ${W * anno.ar}`} preserveAspectRatio="none" aria-hidden="true">
      {anno.shapes.map((sh) => <Shape sh={sh} />)}
    </svg>
  );
}

function move(sh, dx, dy) {
  const o = { ...sh };
  if ('x' in o) { o.x += dx; o.y += dy; }
  if ('x1' in o) { o.x1 += dx; o.y1 += dy; o.x2 += dx; o.y2 += dy; }
  if (o.pts) o.pts = o.pts.map(([x, y]) => [x + dx, y + dy]);
  return o;
}

export function Editor({ p, onClose }) {
  const psrc = usePaintingSrc(p);
  const s = useStore();
  const saved = annoOf(s, p);
  const prefs0 = (() => { try { return JSON.parse(localStorage.getItem(PREF) || '{}'); } catch (e) { return {}; } })();
  const [ar, setAr] = useState(saved ? saved.ar : 0);
  const [shapes, setShapes] = useState(saved ? saved.shapes : []);
  const [hist, setHist] = useState([]);
  const [fut, setFut] = useState([]);
  const [tool, setTool] = useState(prefs0.tool || 'rect');
  const [color, setColor] = useState(prefs0.color || COLORS[0]);
  const [sw, setSw] = useState(prefs0.sw || 6);
  const [fill, setFill] = useState(!!prefs0.fill);
  const [draft, setDraft] = useState(null);
  const [sel, setSel] = useState(null);
  const [z, setZ] = useState(1);
  const [notesOpen, setNotesOpen] = useState(() => window.innerWidth >= 900);
  const [notes, setNotes] = useState(saved ? saved.notes || '' : '');
  const [pinNotes, setPinNotes] = useState(saved ? saved.pinNotes || {} : {});
  const svg = useRef(null);
  const drag = useRef(null);
  const stageRef = useRef(null);
  const [fit, setFit] = useState(0);
  useEffect(() => {
    const el = stageRef.current; if (!el) return;
    const measure = () => { const r = el.getBoundingClientRect(); const a = ar || 0.75; setFit(Math.max(120, Math.min(r.width - 20, (r.height - 20) / a))); };
    measure(); const ro = new ResizeObserver(measure); ro.observe(el); return () => ro.disconnect();
  }, [ar, notesOpen]);
  const H = W * (ar || 0.75);

  useEffect(() => { try { localStorage.setItem(PREF, JSON.stringify({ tool, color, sw, fill })); } catch (e) {} }, [tool, color, sw, fill]);
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const close = () => onClose();
    const key = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); e.shiftKey ? redo() : undo(); } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { e.preventDefault(); redo(); }
      else if ((e.key === 'Delete' || e.key === 'Backspace') && sel) { e.preventDefault(); del(); }
    };
    window.addEventListener('bm:close', close);
    window.addEventListener('hashchange', close);
    window.addEventListener('keydown', key);
    return () => { document.body.style.overflow = ''; window.removeEventListener('bm:close', close); window.removeEventListener('hashchange', close); window.removeEventListener('keydown', key); };
  });

  const commit = (next) => { setHist([...hist.slice(-60), shapes]); setFut([]); setShapes(next); if (ar) saveShapes(p, ar, next); };
  const undo = () => { if (!hist.length) return; const prev = hist[hist.length - 1]; setFut([shapes, ...fut]); setHist(hist.slice(0, -1)); setShapes(prev); saveShapes(p, ar, prev); setSel(null); };
  const redo = () => { if (!fut.length) return; const nx = fut[0]; setHist([...hist, shapes]); setFut(fut.slice(1)); setShapes(nx); saveShapes(p, ar, nx); };
  const del = () => { if (!sel) return; commit(shapes.filter((x) => x.id !== sel)); setSel(null); buzz(8); };
  const recolor = (c) => { setColor(c); if (sel) commit(shapes.map((x) => (x.id === sel ? { ...x, c } : x))); };
  const rewidth = (w) => { setSw(w); if (sel) commit(shapes.map((x) => (x.id === sel ? { ...x, sw: w } : x))); };
  const refill = () => { const f = !fill; setFill(f); if (sel) commit(shapes.map((x) => (x.id === sel ? { ...x, fill: f } : x))); };

  const pt = (e) => {
    const m = svg.current.getScreenCTM();
    if (!m) return [0, 0];
    const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return [Math.round(q.x * 10) / 10, Math.round(q.y * 10) / 10];
  };
  const down = (e) => {
    if (tool === 'pan' || tool === 'select' || !ar) return;
    e.preventDefault();
    svg.current.setPointerCapture && svg.current.setPointerCapture(e.pointerId);
    const [x, y] = pt(e);
    const base = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), c: color, sw, fill };
    if (tool === 'pin') {
      const n = shapes.filter((x) => x.t === 'pin').reduce((a, x) => Math.max(a, x.n), 0) + 1;
      commit([...shapes, { ...base, t: 'pin', x, y, n, fill: true }]); buzz(8); return;
    }
    if (tool === 'text') {
      const sh = { ...base, t: 'text', x, y, txt: 'Note', fill: true };
      commit([...shapes, sh]); setSel(sh.id); setTool('select'); setTimeout(() => { const i = document.querySelector('.anno-txt input'); if (i) { i.focus(); i.select(); } }, 60); return;
    }
    if (tool === 'pen') setDraft({ ...base, t: 'pen', pts: [[x, y]], fill: false });
    else if (tool === 'arrow' || tool === 'line') setDraft({ ...base, t: tool, x1: x, y1: y, x2: x, y2: y });
    else setDraft({ ...base, t: tool, x, y, w: 0, h: 0, ox: x, oy: y });
  };
  const moveP = (e) => {
    if (drag.current) {
      const [x, y] = pt(e);
      const { id, lx, ly } = drag.current;
      setShapes((list) => list.map((sh) => (sh.id === id ? move(sh, x - lx, y - ly) : sh)));
      drag.current = { ...drag.current, lx: x, ly: y, moved: true };
      return;
    }
    if (!draft) return;
    const [x, y] = pt(e);
    if (draft.t === 'pen') { const last = draft.pts[draft.pts.length - 1]; if (Math.hypot(x - last[0], y - last[1]) > 2.5) setDraft({ ...draft, pts: [...draft.pts, [x, y]] }); return; }
    if (draft.t === 'arrow' || draft.t === 'line') { setDraft({ ...draft, x2: x, y2: y }); return; }
    let w = x - draft.ox, h = y - draft.oy;
    if (draft.t === 'square') { const d = Math.max(Math.abs(w), Math.abs(h)); w = Math.sign(w || 1) * d; h = Math.sign(h || 1) * d; }
    setDraft({ ...draft, x: draft.ox, y: draft.oy, w, h });
  };
  const up = () => {
    if (drag.current) {
      if (drag.current.moved) { const cur = shapes; setHist([...hist.slice(-60), drag.current.before]); setFut([]); saveShapes(p, ar, cur); }
      drag.current = null; return;
    }
    if (!draft) return;
    const d = draft; setDraft(null);
    const big = d.t === 'pen' ? d.pts.length > 2 : d.t === 'arrow' || d.t === 'line' ? Math.hypot(d.x2 - d.x1, d.y2 - d.y1) > 8 : Math.abs(d.w) > 6 && Math.abs(d.h) > 6;
    if (!big) return;
    const { ox, oy, ...clean } = d;
    if (clean.t === 'rect' || clean.t === 'square' || clean.t === 'ellipse') Object.assign(clean, norm(clean.x, clean.y, clean.w, clean.h));
    commit([...shapes, clean]); buzz(6);
  };
  const shapeDown = (e, sh) => {
    if (tool !== 'select') return;
    e.stopPropagation(); e.preventDefault();
    setSel(sh.id);
    setColor(sh.c); setSw(sh.sw); setFill(!!sh.fill);
    svg.current.setPointerCapture && svg.current.setPointerCapture(e.pointerId);
    const [x, y] = pt(e);
    drag.current = { id: sh.id, lx: x, ly: y, before: shapes, moved: false };
  };

  const pins = shapes.filter((x) => x.t === 'pin').length;
  const pinList = shapes.filter((x) => x.t === 'pin').sort((a, b) => a.n - b.n);
  const selShape = shapes.find((x) => x.id === sel);
  const setText = (txt) => { const next = shapes.map((x) => (x.id === sel ? { ...x, txt } : x)); setShapes(next); if (ar) saveShapes(p, ar, next); };
  const setNote = (v) => { setNotes(v); saveMeta(p, ar, { notes: v }); };
  const setPinNote = (n, v) => { const pn = { ...pinNotes, [n]: v }; setPinNotes(pn); saveMeta(p, ar, { pinNotes: pn }); };
  return (
    <div class="anno">
      <div class="anno-top">
        <button class="icon-btn" aria-label="Close" onClick={onClose}><Icon name="x" /></button>
        <div class="anno-title"><b>Mark up</b><span>{shapes.length} marks{pins ? ` · ${pins} numbered` : ''} · saved automatically</span></div>
        <button class={`btn ghost sm ${notesOpen ? 'on' : ''}`} onClick={() => setNotesOpen(!notesOpen)}>📝 Notes</button>
        <button class="btn primary sm" onClick={onClose}>Done</button>
      </div>
      <div class="anno-main">
      <div ref={stageRef} class={`anno-stage tool-${tool}`} onPointerDown={(e) => { if (tool === 'select' && e.target === svg.current && !e.defaultPrevented) setSel(null); }}>
        <div class="anno-wrap" style={{ width: fit ? `${Math.round(fit * z)}px` : `${z * 100}%` }}>
          <img src={psrc || imgSrc(p)} alt={p.title} draggable={false}
            onLoad={(e) => { if (!ar) setAr(e.currentTarget.naturalHeight / e.currentTarget.naturalWidth); }} />
          {ar ? (
            <svg ref={svg} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" class="anno-svg"
              style={{ touchAction: tool === 'pan' ? 'auto' : 'none' }}
              onPointerDown={down} onPointerMove={moveP} onPointerUp={up} onPointerCancel={up}>
              {shapes.map((sh) => <Shape sh={sh} sel={sel === sh.id} onDown={tool === 'select' ? shapeDown : null} />)}
              {draft && <Shape sh={draft} />}
            </svg>
          ) : null}
        </div>
      </div>
      {notesOpen && (
        <aside class="anno-notes">
          {selShape && selShape.t === 'text' && (
            <div class="anno-txt"><label class="lbl">Text of the selected label</label><input value={selShape.txt} onInput={(e) => setText(e.currentTarget.value)} /></div>
          )}
          <label class="lbl">Notes on this picture</label>
          <textarea rows={6} value={notes} placeholder="What you see, what you infer, what you'd check…" onInput={(e) => setNote(e.currentTarget.value)} />
          <label class="lbl">Numbered marks</label>
          {pinList.length ? pinList.map((pn) => (
            <div class="pin-row"><span class="pin-dot" style={{ background: pn.c }}>{pn.n}</span>
              <input value={pinNotes[pn.n] || ''} placeholder={`What is at ${pn.n}?`} onInput={(e) => setPinNote(pn.n, e.currentTarget.value)} /></div>
          )) : <p class="small muted">Use the Number tool to drop 1, 2, 3… on the picture, then describe each one here.</p>}
        </aside>
      )}
      </div>
      <div class="anno-bar">
        <div class="anno-tools" role="toolbar" aria-label="Tools">
          {TOOLS.map(([k, ic, l]) => (
            <button class={`at ${tool === k ? 'on' : ''}`} title={l} aria-pressed={tool === k} onClick={() => { setTool(k); if (k !== 'select') setSel(null); }}>
              <span class="at-ic">{ic}</span><span class="at-l">{l}</span>
            </button>
          ))}
        </div>
        <div class="anno-row">
          <div class="swatches" role="radiogroup" aria-label="Colour">
            {COLORS.map((c) => (
              <button class={`sw ${color === c ? 'on' : ''}`} style={{ background: c }} aria-label={c} aria-checked={color === c} role="radio" onClick={() => recolor(c)} />
            ))}
            <label class="sw custom" title="Any colour" style={{ background: COLORS.includes(color) ? undefined : color }}>
              <input type="color" value={color} onInput={(e) => recolor(e.currentTarget.value)} />
              <span>+</span>
            </label>
          </div>
        </div>
        <div class="anno-row">
          <div class="seg-group">
            {WIDTHS.map(([w, l]) => (
              <button class={`seg wbtn ${sw === w ? 'yes' : ''}`} title={l} onClick={() => rewidth(w)}><i style={{ height: `${Math.max(2, w / 2)}px`, background: color }} /></button>
            ))}
            <button class={`seg ${fill ? 'yes' : ''}`} onClick={refill} title="Fill">{fill ? '◼ Fill' : '◻ Fill'}</button>
          </div>
          <div class="anno-acts">
            <button class="icon-btn" title="Undo (Ctrl+Z)" aria-label="Undo" disabled={!hist.length} onClick={undo}><Icon name="undo" size={18} /></button>
            <button class="icon-btn" title="Redo (Ctrl+Shift+Z / Ctrl+Y)" aria-label="Redo" disabled={!fut.length} onClick={redo}><Icon name="redo" size={18} /></button>
            <button class="icon-btn" title="Delete selected" aria-label="Delete selected" disabled={!sel} onClick={del}>🗑</button>
            <button class="icon-btn" title="Zoom out" aria-label="Zoom out" onClick={() => setZ(Math.max(1, z - 0.5))}>−</button>
            <button class="icon-btn" title="Zoom in" aria-label="Zoom in" onClick={() => setZ(Math.min(4, z + 0.5))}>+</button>
          </div>
        </div>
        {shapes.length > 0 && (
          <button class="anno-clear" onClick={() => { if (confirmClear.current) { commit([]); setSel(null); toast('All marks cleared'); confirmClear.current = false; } else { confirmClear.current = true; toast('Tap again to clear every mark'); setTimeout(() => (confirmClear.current = false), 2500); } }}>Clear all marks</button>
        )}
      </div>
    </div>
  );
}
const confirmClear = { current: false };

export function AnnotateButton({ p, label = 'Draw on painting' }) {
  const [open, setOpen] = useState(false);
  const s = useStore();
  const a = annoOf(s, p);
  return (
    <>
      <button class="btn ghost block anno-open" onClick={() => setOpen(true)}>
        ✎ {label}{a && a.shapes.length ? ` (${a.shapes.length})` : ''}
      </button>
      {open && createPortal(<Editor p={p} onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}
