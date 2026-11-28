// 11.0: shared helpers for the photo and clip viewers — keyboard navigation
// (← → previous/next, Esc close, + − 0 zoom) and a transform-based zoom/pan box
// that works with mouse wheel, drag, pinch and the toolbar.
import { useEffect, useRef, useState } from 'preact/hooks';
import { Icon } from './ui.jsx';

export function useViewerKeys({ prev, next, close, zoom }) {
  useEffect(() => {
    const k = (e) => {
      if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
      if (e.key === 'ArrowLeft' && prev) { e.preventDefault(); prev(); }
      else if (e.key === 'ArrowRight' && next) { e.preventDefault(); next(); }
      else if (e.key === 'Escape' && close) { e.preventDefault(); e.stopPropagation(); close(); }
      else if (zoom && (e.key === '+' || e.key === '=')) { e.preventDefault(); zoom(1); }
      else if (zoom && e.key === '-') { e.preventDefault(); zoom(-1); }
      else if (zoom && e.key === '0') { e.preventDefault(); zoom(0); }
    };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  });
}

export function ZoomBox({ children, resetKey, zref }) {
  const [z, setZ] = useState({ s: 1, x: 0, y: 0 });
  const drag = useRef(null);
  const pts = useRef(new Map());
  useEffect(() => setZ({ s: 1, x: 0, y: 0 }), [resetKey]);
  const clampS = (s) => Math.min(5, Math.max(1, s));
  const zoom = (d) => setZ((o) => (d === 0 ? { s: 1, x: 0, y: 0 } : { ...o, s: clampS(o.s * (d > 0 ? 1.4 : 1 / 1.4)), ...(o.s * (d > 0 ? 1.4 : 1 / 1.4) <= 1 ? { x: 0, y: 0 } : {}) }));
  if (zref) zref.current = zoom;
  const onWheel = (e) => { e.preventDefault(); zoom(e.deltaY < 0 ? 1 : -1); };
  const down = (e) => {
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    e.currentTarget.setPointerCapture && e.currentTarget.setPointerCapture(e.pointerId);
    if (pts.current.size === 2) { const [a, b] = [...pts.current.values()]; drag.current = { pinch: Math.hypot(a.x - b.x, a.y - b.y), s: z.s }; }
    else drag.current = { x: e.clientX, y: e.clientY, ox: z.x, oy: z.y };
  };
  const move = (e) => {
    if (!pts.current.has(e.pointerId) || !drag.current) return;
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const d = drag.current;
    if (d.pinch && pts.current.size === 2) { const [a, b] = [...pts.current.values()]; const s = clampS(d.s * Math.hypot(a.x - b.x, a.y - b.y) / d.pinch); setZ((o) => ({ ...o, s })); }
    else if (!d.pinch && z.s > 1) setZ((o) => ({ ...o, x: d.ox + e.clientX - d.x, y: d.oy + e.clientY - d.y }));
  };
  const up = (e) => { pts.current.delete(e.pointerId); if (pts.current.size < 2 && drag.current && drag.current.pinch) drag.current = null; if (!pts.current.size) drag.current = null; };
  return (
    <div class="zbox">
      <div class={`zbox-v ${z.s > 1 ? 'zoomed' : ''}`} onWheel={onWheel} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onDblClick={() => zoom(z.s > 1 ? 0 : 1)}>
        <div class="zbox-c" style={{ transform: `translate(${z.x}px, ${z.y}px) scale(${z.s})` }}>{children}</div>
      </div>
      <div class="zbox-t" role="toolbar" aria-label="Zoom">
        <button class="icon-btn" aria-label="Zoom out" title="Zoom out (−)" disabled={z.s <= 1} onClick={() => zoom(-1)}><Icon name="zoomOut" size={18} /></button>
        <span class="mono small" aria-live="polite">{Math.round(z.s * 100)}%</span>
        <button class="icon-btn" aria-label="Zoom in" title="Zoom in (+)" disabled={z.s >= 5} onClick={() => zoom(1)}><Icon name="zoomIn" size={18} /></button>
        <button class="icon-btn" aria-label="Reset zoom" title="Reset (0)" disabled={z.s === 1} onClick={() => zoom(0)}><Icon name="reset" size={18} /></button>
      </div>
    </div>
  );
}
