// Zoom / pan image pane used by the Art Observation Studio.
// Transform-based (scale + translate) so it works the same with mouse, touch and pen.
// - wheel / pinch zoom around the pointer, drag to pan, double-click to zoom
// - toolbar: zoom in, zoom out, reset (100 %), fit, full screen
// - pins are stored in normalised image coordinates (0..1), so they survive any resize
// - on resize (fold/unfold, window resize) the image point at the centre stays put
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Icon } from './ui.jsx';

const MAXS = 8;

export default function ZoomPan({ src, alt, pins = [], pinMode = false, onPin, onPinClick, activePin, hidden = false, hiddenLabel = 'Picture hidden', caption }) {
  const box = useRef(null);
  const img = useRef(null);
  const v = useRef({ s: 1, tx: 0, ty: 0, iw: 0, ih: 0, fit: 1, cw: 0, ch: 0 });
  const [, paint] = useState(0);
  const [state, setState] = useState('loading');
  const [max, setMax] = useState(false);
  const ptrs = useRef(new Map());
  const gest = useRef(null);
  const redraw = () => paint((x) => x + 1);

  const clamp = () => {
    // keep at least 40 % of the visible extent of the image inside the pane
    const o = v.current;
    const w = o.iw * o.s, h = o.ih * o.s;
    const kx = Math.min(w, o.cw) * 0.4, ky = Math.min(h, o.ch) * 0.4;
    o.tx = Math.min(o.cw - kx, Math.max(kx - w, o.tx));
    o.ty = Math.min(o.ch - ky, Math.max(ky - h, o.ty));
  };
  const fit = () => {
    const o = v.current;
    if (!o.iw || !o.cw) return;
    o.fit = Math.min(o.cw / o.iw, o.ch / o.ih);
    o.s = o.fit;
    o.tx = (o.cw - o.iw * o.s) / 2;
    o.ty = (o.ch - o.ih * o.s) / 2;
    redraw();
  };
  const fitWidth = () => {
    const c = v.current;
    if (!c.iw) return;
    c.s = c.cw / c.iw; c.tx = 0; c.ty = Math.min(0, (c.ch - c.ih * c.s) / 2); clamp(); redraw();
  };
  const zoomAt = (ns, cx, cy) => {
    const o = v.current;
    ns = Math.max(o.fit * 0.5, Math.min(MAXS, ns));
    if (cx == null) { cx = o.cw / 2; cy = o.ch / 2; }
    const ix = (cx - o.tx) / o.s, iy = (cy - o.ty) / o.s;
    o.s = ns;
    o.tx = cx - ix * ns;
    o.ty = cy - iy * ns;
    clamp();
    redraw();
  };

  // measure the pane; keep the centre point on resize (fold / unfold)
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const o = v.current;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      if (!o.cw) { o.cw = r.width; o.ch = r.height; if (o.iw) fit(); return; }
      const wasFit = Math.abs(o.s - o.fit) < 1e-3;
      const ix = (o.cw / 2 - o.tx) / o.s, iy = (o.ch / 2 - o.ty) / o.s;
      o.cw = r.width; o.ch = r.height;
      if (!o.iw) return;
      o.fit = Math.min(o.cw / o.iw, o.ch / o.ih);
      if (wasFit) { fit(); return; }
      o.tx = o.cw / 2 - ix * o.s;
      o.ty = o.ch / 2 - iy * o.s;
      clamp();
      redraw();
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (ro) ro.observe(el); else window.addEventListener('resize', measure);
    return () => { if (ro) ro.disconnect(); else window.removeEventListener('resize', measure); };
  }, [hidden, max]);

  const onLoad = () => {
    const o = v.current;
    o.iw = img.current.naturalWidth; o.ih = img.current.naturalHeight;
    setState('ok');
    fit();
  };

  // ---- pointer gestures ----
  const pos = (e) => { const r = box.current.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const down = (e) => {
    if (e.button && e.button !== 0) return;
    if (e.target.closest && e.target.closest('.zp-pin, .zp-tools')) return;
    box.current.setPointerCapture && box.current.setPointerCapture(e.pointerId);
    ptrs.current.set(e.pointerId, pos(e));
    const o = v.current;
    if (ptrs.current.size === 1) { const p = pos(e); gest.current = { kind: 'pan', x0: p.x, y0: p.y, tx: o.tx, ty: o.ty, moved: false }; }
    if (ptrs.current.size === 2) {
      const [a, b] = [...ptrs.current.values()];
      gest.current = { kind: 'pinch', d: Math.hypot(a.x - b.x, a.y - b.y), s: o.s, moved: true };
    }
  };
  const move = (e) => {
    if (!ptrs.current.has(e.pointerId)) return;
    ptrs.current.set(e.pointerId, pos(e));
    const g = gest.current, o = v.current;
    if (!g) return;
    if (g.kind === 'pan' && ptrs.current.size === 1) {
      const p = pos(e);
      const dx = p.x - g.x0, dy = p.y - g.y0;
      if (Math.abs(dx) + Math.abs(dy) > 5) g.moved = true;
      if (g.moved) { o.tx = g.tx + dx; o.ty = g.ty + dy; clamp(); redraw(); }
    } else if (g.kind === 'pinch' && ptrs.current.size >= 2) {
      const [a, b] = [...ptrs.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      zoomAt(g.s * (d / g.d), (a.x + b.x) / 2, (a.y + b.y) / 2);
    }
  };
  const up = (e) => {
    const g = gest.current;
    const p = ptrs.current.get(e.pointerId);
    ptrs.current.delete(e.pointerId);
    if (ptrs.current.size === 0) {
      if (g && g.kind === 'pan' && !g.moved && pinMode && onPin && p && state === 'ok' && !hidden) {
        const o = v.current;
        const x = (p.x - o.tx) / (o.iw * o.s), y = (p.y - o.ty) / (o.ih * o.s);
        if (x >= 0 && x <= 1 && y >= 0 && y <= 1) onPin(x, y);
      }
      gest.current = null;
    }
  };
  const wheel = (e) => {
    if (hidden || state !== 'ok') return;
    e.preventDefault();
    const p = pos(e);
    zoomAt(v.current.s * Math.exp(-e.deltaY * 0.0015), p.x, p.y);
  };
  const dbl = (e) => {
    if (hidden || state !== 'ok') return;
    const p = pos(e), o = v.current;
    if (o.s > o.fit * 1.5) fit(); else zoomAt(o.fit * 2.5, p.x, p.y);
  };
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  });
  useEffect(() => {
    if (!max) return;
    const esc = () => setMax(false);
    window.addEventListener('bm:close', esc);
    return () => window.removeEventListener('bm:close', esc);
  }, [max]);
  const key = (e) => {
    if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomAt(v.current.s * 1.25); }
    else if (e.key === '-') { e.preventDefault(); zoomAt(v.current.s / 1.25); }
    else if (e.key === '0') { e.preventDefault(); fit(); }
    else if (e.key.startsWith('Arrow')) {
      e.preventDefault();
      const o = v.current, d = 40;
      if (e.key === 'ArrowLeft') o.tx += d; if (e.key === 'ArrowRight') o.tx -= d; if (e.key === 'ArrowUp') o.ty += d; if (e.key === 'ArrowDown') o.ty -= d;
      clamp(); redraw();
    }
  };

  const o = v.current;
  const pct = o.fit ? Math.round((o.s / o.fit) * 100) : 100;
  return (
    <div class={`zp ${max ? 'zp-max' : ''} ${pinMode ? 'zp-pinmode' : ''} ${caption ? 'zp-hascap' : ''}`}>
      <div
        class="zp-box"
        ref={box}
        tabIndex={0}
        role="img"
        aria-label={hidden ? hiddenLabel : alt}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onDblClick={dbl}
        onKeyDown={key}
      >
        {hidden ? (
          <div class="zp-hidden"><Icon name="eye" size={28} /><span>{hiddenLabel}</span></div>
        ) : (
          <div class="zp-stage" style={{ transform: `translate(${o.tx}px, ${o.ty}px) scale(${o.s})`, width: o.iw || undefined, height: o.ih || undefined }}>
            <img ref={img} src={src} alt={alt} draggable={false} onLoad={onLoad} onError={() => setState('error')} />
            {state === 'ok' && pins.map((p) => (
              <button
                class={`zp-pin ${p.kind === 'interp' ? 'interp' : ''} ${activePin === p.id ? 'on' : ''}`}
                style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%`, transform: `translate(-50%, -50%) scale(${1 / o.s})` }}
                onClick={(e) => { e.stopPropagation(); onPinClick && onPinClick(p.id); }}
                title={p.note}
                aria-label={`Pin ${p.n}: ${p.note || ''}`}
              >{p.n}</button>
            ))}
          </div>
        )}
        {!hidden && state === 'loading' && <div class="zp-msg"><span class="spin" />Loading painting…</div>}
        {!hidden && state === 'error' && <div class="zp-msg">Couldn't load the painting. Check your connection.</div>}
      </div>
      {!hidden && (
        <div class="zp-tools" role="toolbar" aria-label="Image tools">
          <button onClick={() => zoomAt(o.s * 1.25)} title="Zoom in (+)" aria-label="Zoom in"><Icon name="zoomIn" size={19} /></button>
          <span class="zp-pct" aria-live="polite">{pct}%</span>
          <button onClick={() => zoomAt(o.s / 1.25)} title="Zoom out (−)" aria-label="Zoom out"><Icon name="zoomOut" size={19} /></button>
          <button onClick={fit} title="Reset view (0)" aria-label="Reset view"><Icon name="reset" size={19} /></button>
          <button onClick={fitWidth} title="Fit width" aria-label="Fit width"><Icon name="fit" size={19} /></button>
          <button onClick={() => setMax(!max)} title={max ? 'Exit full screen (Esc)' : 'Full screen'} aria-label="Full screen" aria-pressed={max}><Icon name={max ? 'x' : 'expand'} size={19} /></button>
        </div>
      )}
      {caption && <div class="zp-cap">{caption}</div>}
    </div>
  );
}
