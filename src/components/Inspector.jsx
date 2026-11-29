// Inspector — professional zoom / pan viewer for paintings, generated scenes and anything drawn in a
// fixed content box (contentW × contentH units).
// • wheel / pinch zoom toward the pointer or pinch centre, drag to pan, double-click / double-tap zoom
// • toolbar: zoom out / in, preset levels (Fit · 50 · 100 · 150 · 200 · 300 · 400 %), 100 %, fit, full screen
// • 100 % means one source pixel per screen pixel; above 100 % the source pixels are only enlarged —
//   the toolbar says so, no detail is invented
// • minimap with the visible region, keyboard control, smooth "show me where" focus on a region
// • the view (zoom + centre) survives fold / unfold, window resizes and remounts (stateKey)
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Icon } from './ui.jsx';
import { isTR } from '../i18n.js';

const U = (en, tr) => (isTR() ? tr : en);

const VIEWS = new Map(); // stateKey → { z (fraction of 100 %), cx, cy } in content units
const LEVELS = [0.5, 1, 1.5, 2, 3, 4];

export default function Inspector({
  contentW, contentH, pxPerUnit = 1, children, stateKey, minimap, focus, onTap, tapEnabled = false,
  label = 'Picture', tools = null, maxZoom = 4, className = '', hideMinimap = false, onView, vector = false,
}) {
  const box = useRef(null);
  const root = useRef(null);
  const v = useRef({ s: 1, tx: 0, ty: 0, cw: 0, ch: 0, fit: 1, anim: false });
  const [, paint] = useState(0);
  const [full, setFull] = useState(false);
  const [mini, setMini] = useState(true);
  const ptrs = useRef(new Map());
  const gest = useRef(null);
  const lastTap = useRef({ t: 0, x: 0, y: 0 });
  const redraw = () => paint((x) => x + 1);
  // scale s is screen px per content unit; zoom % = s / pxPerUnit
  const sMax = () => Math.max(v.current.fit, maxZoom * pxPerUnit);
  const sMin = () => v.current.fit * 0.6;

  const save = () => {
    const o = v.current;
    if (!stateKey || !o.cw) return;
    VIEWS.set(stateKey, { z: o.s / o.fit, cx: (o.cw / 2 - o.tx) / o.s, cy: (o.ch / 2 - o.ty) / o.s });
    onView && onView(o);
  };
  const clamp = () => {
    const o = v.current;
    const w = contentW * o.s, h = contentH * o.s;
    const kx = Math.min(w, o.cw) * 0.35, ky = Math.min(h, o.ch) * 0.35;
    o.tx = Math.min(o.cw - kx, Math.max(kx - w, o.tx));
    o.ty = Math.min(o.ch - ky, Math.max(ky - h, o.ty));
  };
  const R = 70; // room kept for the toolbar under a fitted picture
  const center = (cx, cy) => { const o = v.current; o.tx = o.cw / 2 - cx * o.s; o.ty = o.ch / 2 - cy * o.s; };
  const centerFit = () => { const o = v.current; const free = o.ch - contentH * o.s; o.tx = (o.cw - contentW * o.s) / 2; o.ty = free >= 2 * R ? free / 2 : Math.max(0, free - R) / 2; };
  const fit = (animate = false) => {
    const o = v.current;
    if (!o.cw) return;
    o.anim = animate;
    o.s = o.fit;
    centerFit();
    save(); redraw();
  };
  const zoomAt = (ns, px, py, animate = false) => {
    const o = v.current;
    ns = Math.max(sMin(), Math.min(sMax(), ns));
    if (px == null) { px = o.cw / 2; py = o.ch / 2; }
    const ix = (px - o.tx) / o.s, iy = (py - o.ty) / o.s;
    o.anim = animate;
    o.s = ns; o.tx = px - ix * ns; o.ty = py - iy * ns;
    clamp(); save(); redraw();
  };
  const setPct = (pct) => zoomAt(pct * pxPerUnit, null, null, true);
  const focusRect = (r, pad = 0.35) => {
    const o = v.current;
    if (!o.cw || !r) return;
    const w = Math.max(r.w, 20) * (1 + pad * 2), h = Math.max(r.h, 20) * (1 + pad * 2);
    o.anim = true;
    o.s = Math.max(o.fit, Math.min(sMax(), Math.min(o.cw / w, o.ch / h)));
    center(r.x + r.w / 2, r.y + r.h / 2);
    clamp(); save(); redraw();
  };

  // measure; restore a saved view; keep the centre point on resize (fold / unfold)
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const o = v.current;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const first = !o.cw;
      const keepCx = first ? null : (o.cw / 2 - o.tx) / o.s, keepCy = first ? null : (o.ch / 2 - o.ty) / o.s;
      const rel = first ? null : o.s / o.fit;
      o.cw = r.width; o.ch = r.height;
      o.fit = Math.min(o.cw / contentW, Math.max(o.ch * 0.6, o.ch - R) / contentH);
      o.anim = false;
      if (first) {
        const sv = stateKey && VIEWS.get(stateKey);
        if (sv) { o.s = Math.max(sMin(), Math.min(sMax(), sv.z * o.fit)); center(sv.cx, sv.cy); clamp(); redraw(); return; }
        fit(); return;
      }
      o.s = Math.max(sMin(), Math.min(sMax(), rel * o.fit));
      center(keepCx, keepCy); clamp(); save(); redraw();
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (ro) ro.observe(el); else window.addEventListener('resize', measure);
    return () => { if (ro) ro.disconnect(); else window.removeEventListener('resize', measure); };
  }, [contentW, contentH, full]);

  // external "show me where"
  useEffect(() => { if (focus && focus.rect) focusRect(focus.rect, focus.pad); else if (focus && focus.fit) fit(true); }, [focus && focus.nonce]);

  // ---- gestures ----
  const pos = (e) => { const r = box.current.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const down = (e) => {
    if (e.button && e.button !== 0) return;
    if (e.target.closest && e.target.closest('.ins-tools, .ins-mini, button, a, input')) return;
    box.current.setPointerCapture && box.current.setPointerCapture(e.pointerId);
    ptrs.current.set(e.pointerId, pos(e));
    const o = v.current;
    if (ptrs.current.size === 1) { const p = pos(e); gest.current = { kind: 'pan', x0: p.x, y0: p.y, tx: o.tx, ty: o.ty, moved: false, t: Date.now() }; }
    if (ptrs.current.size === 2) {
      const [a, b] = [...ptrs.current.values()];
      gest.current = { kind: 'pinch', d: Math.hypot(a.x - b.x, a.y - b.y) || 1, s: o.s, moved: true };
    }
  };
  const move = (e) => {
    if (!ptrs.current.has(e.pointerId)) return;
    ptrs.current.set(e.pointerId, pos(e));
    const g = gest.current, o = v.current;
    if (!g) return;
    if (g.kind === 'pan' && ptrs.current.size === 1) {
      const p = pos(e), dx = p.x - g.x0, dy = p.y - g.y0;
      if (Math.abs(dx) + Math.abs(dy) > 6) g.moved = true;
      if (g.moved) { o.anim = false; o.tx = g.tx + dx; o.ty = g.ty + dy; clamp(); save(); redraw(); }
    } else if (g.kind === 'pinch' && ptrs.current.size >= 2) {
      const [a, b] = [...ptrs.current.values()];
      zoomAt(g.s * (Math.hypot(a.x - b.x, a.y - b.y) / g.d), (a.x + b.x) / 2, (a.y + b.y) / 2);
    }
  };
  const up = (e) => {
    const g = gest.current;
    const p = ptrs.current.get(e.pointerId);
    ptrs.current.delete(e.pointerId);
    if (ptrs.current.size) return;
    gest.current = null;
    if (!g || g.kind !== 'pan' || g.moved || !p) return;
    // a clean tap (no drag): double-tap zooms, single tap reports content coordinates
    const now = Date.now(), lt = lastTap.current;
    if (now - lt.t < 320 && Math.hypot(p.x - lt.x, p.y - lt.y) < 30) {
      lastTap.current = { t: 0, x: 0, y: 0 };
      const o = v.current;
      if (o.s > o.fit * 1.4) fit(true); else zoomAt(Math.min(sMax(), o.fit * 2.5), p.x, p.y, true);
      return;
    }
    lastTap.current = { t: now, x: p.x, y: p.y };
    if (tapEnabled && onTap) {
      const o = v.current;
      const cx = (p.x - o.tx) / o.s, cy = (p.y - o.ty) / o.s;
      if (cx >= 0 && cy >= 0 && cx <= contentW && cy <= contentH) onTap(cx, cy);
    }
  };
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const wheel = (e) => { e.preventDefault(); const p = pos(e); zoomAt(v.current.s * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), p.x, p.y); };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  });
  const key = (e) => {
    const o = v.current, d = 60;
    if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomAt(o.s * 1.25, null, null, true); }
    else if (e.key === '-' || e.key === '_') { e.preventDefault(); zoomAt(o.s / 1.25, null, null, true); }
    else if (e.key === '0') { e.preventDefault(); fit(true); }
    else if (e.key === '1') { e.preventDefault(); setPct(1); }
    else if (e.key === 'f' || e.key === 'F') { e.preventDefault(); toggleFull(); }
    else if (e.key.startsWith('Arrow')) {
      e.preventDefault(); o.anim = false;
      if (e.key === 'ArrowLeft') o.tx += d; if (e.key === 'ArrowRight') o.tx -= d; if (e.key === 'ArrowUp') o.ty += d; if (e.key === 'ArrowDown') o.ty -= d;
      clamp(); save(); redraw();
    } else if (e.key === 'Escape' && full) { e.stopPropagation(); toggleFull(); }
  };

  // ---- full screen (native where available, CSS overlay otherwise) ----
  const toggleFull = () => {
    const el = root.current;
    if (!full) {
      setFull(true);
      if (el && el.requestFullscreen) el.requestFullscreen().catch(() => {});
    } else {
      setFull(false);
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    }
  };
  useEffect(() => {
    const onFs = () => { if (!document.fullscreenElement && full) setFull(false); };
    document.addEventListener('fullscreenchange', onFs);
    const close = () => full && toggleFull();
    window.addEventListener('bm:close', close);
    return () => { document.removeEventListener('fullscreenchange', onFs); window.removeEventListener('bm:close', close); };
  }, [full]);

  const o = v.current;
  const pct = Math.round((o.s / pxPerUnit) * 100);
  const fitPct = Math.round((o.fit / pxPerUnit) * 100);
  // visible region in content units (for the minimap)
  const vis = o.cw ? { x: -o.tx / o.s, y: -o.ty / o.s, w: o.cw / o.s, h: o.ch / o.s } : null;
  const mW = 150, mH = Math.round((150 * contentH) / contentW);
  const miniJump = (e) => {
    e.stopPropagation();
    const r = e.currentTarget.getBoundingClientRect();
    const cx = ((e.clientX - r.left) / r.width) * contentW, cy = ((e.clientY - r.top) / r.height) * contentH;
    v.current.anim = true; center(cx, cy); clamp(); save(); redraw();
  };
  return (
    <div ref={root} class={`ins ${full ? 'ins-full' : ''} ${className}`}>
      <div
        class={`ins-box ${tapEnabled ? 'ins-tap' : ''}`}
        ref={box}
        tabIndex={0}
        role="img"
        aria-label={U(`${label}. Zoom ${pct}%. Use + and − to zoom, arrow keys to move, 0 to fit, F for full screen.`, `${label}. Yakınlaştırma %${pct}. + ve − ile yakınlaştır, ok tuşlarıyla kaydır, 0 sığdırır, F tam ekran.`)}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onKeyDown={key}
      >
        <div class={`ins-stage ${o.anim ? 'anim' : ''}`} style={{ width: contentW, height: contentH, transform: `translate(${o.tx}px, ${o.ty}px) scale(${o.s})` }}>
          {typeof children === 'function' ? children({ s: o.s }) : children}
        </div>
      </div>
      <div class="ins-tools" role="toolbar" aria-label={U('Zoom tools', 'Yakınlaştırma araçları')}>
        <button onClick={() => zoomAt(o.s / 1.25, null, null, true)} title={U('Zoom out (−)', 'Uzaklaştır (−)')} aria-label={U('Zoom out', 'Uzaklaştır')}><Icon name="zoomOut" size={18} /></button>
        <select class="ins-pct" value="" onChange={(e) => { const v2 = e.currentTarget.value; if (v2 === 'fit') fit(true); else if (v2) setPct(+v2); e.currentTarget.value = ''; }} aria-label={U('Zoom level', 'Yakınlaştırma düzeyi')}>
          <option value="" hidden>{U(`${pct}%`, `%${pct}`)}</option>
          <option value="fit">{U(`Fit (${fitPct}%)`, `Sığdır (%${fitPct})`)}</option>
          {LEVELS.filter((l) => l <= maxZoom).map((l) => <option value={l}>{U(`${Math.round(l * 100)}%`, `%${Math.round(l * 100)}`)}</option>)}
        </select>
        <button onClick={() => zoomAt(o.s * 1.25, null, null, true)} title={U('Zoom in (+)', 'Yakınlaştır (+)')} aria-label={U('Zoom in', 'Yakınlaştır')}><Icon name="zoomIn" size={18} /></button>
        <button onClick={() => setPct(1)} title={U('Actual size, 100 % (1)', 'Gerçek boyut, %100 (1)')} aria-label={U('Actual size', 'Gerçek boyut')} class="ins-txt">1:1</button>
        <button onClick={() => fit(true)} title={U('Fit to screen (0)', 'Ekrana sığdır (0)')} aria-label={U('Fit to screen', 'Ekrana sığdır')}><Icon name="fit" size={18} /></button>
        {!hideMinimap && <button onClick={() => setMini(!mini)} aria-pressed={mini} title={U('Minimap', 'Mini harita')} aria-label={U('Minimap', 'Mini harita')}><Icon name="grid" size={18} /></button>}
        <button onClick={toggleFull} aria-pressed={full} title={full ? U('Exit full screen (Esc)', 'Tam ekrandan çık (Esc)') : U('Full screen (F)', 'Tam ekran (F)')} aria-label={U('Full screen', 'Tam ekran')}><Icon name={full ? 'x' : 'expand'} size={18} /></button>
        {tools}
      </div>
      {pct > 100 && !vector && <div class="ins-note" aria-live="polite">{U(`${pct}% — enlarging source pixels, no extra detail`, `%${pct} — kaynak pikseller büyütülüyor, ek ayrıntı yok`)}</div>}
      {!hideMinimap && mini && minimap && vis && o.s > o.fit * 1.05 && (
        <div class="ins-mini" style={{ width: mW, height: mH }} onPointerDown={miniJump} aria-hidden="true">
          {minimap}
          <i style={{ left: `${(Math.max(0, vis.x) / contentW) * 100}%`, top: `${(Math.max(0, vis.y) / contentH) * 100}%`, width: `${(Math.min(vis.w, contentW) / contentW) * 100}%`, height: `${(Math.min(vis.h, contentH) / contentH) * 100}%` }} />
        </div>
      )}
    </div>
  );
}

// Image inside an Inspector with progressive resolution: shows the preview, then swaps to the
// high-resolution source once the user zooms past the preview's own detail. Only one high-resolution
// image is decoded at a time; leaving the viewer releases it.
export function InspectImage({ preview, hires, alt, stateKey, children, onReady, ...rest }) {
  const [dims, setDims] = useState(null);
  const [state, setState] = useState('loading');
  const [hi, setHi] = useState(null); // { src, w }
  const [hiState, setHiState] = useState('idle');
  useEffect(() => {
    let dead = false;
    setState('loading'); setDims(null); setHi(null); setHiState('idle');
    const im = new Image();
    im.onload = () => { if (dead) return; setDims({ w: im.naturalWidth, h: im.naturalHeight }); setState('ok'); onReady && onReady(); };
    im.onerror = () => !dead && setState('error');
    im.src = preview;
    return () => { dead = true; im.onload = im.onerror = null; };
  }, [preview]);
  const wantHi = (o) => {
    if (!hires || hi || hiState !== 'idle' || !dims) return;
    if (o.s > 1.1) { // zoomed past the preview's own pixels
      setHiState('loading');
      const im = new Image();
      im.onload = () => { if (im.naturalWidth > dims.w) setHi({ src: hires, w: im.naturalWidth }); setHiState('done'); };
      im.onerror = () => setHiState('failed');
      im.src = hires;
    }
  };
  if (state === 'error') return <div class="ins-msg">{U("Couldn't load the picture. Check your connection.", 'Resim yüklenemedi. Bağlantını kontrol et.')}</div>;
  if (!dims) return <div class="ins-msg"><span class="spin" /> {U('Loading picture…', 'Resim yükleniyor…')}</div>;
  const ppu = hi ? hi.w / dims.w : 1;
  return (
    <Inspector contentW={dims.w} contentH={dims.h} pxPerUnit={ppu} stateKey={stateKey} label={alt} onView={wantHi}
      minimap={<img src={preview} alt="" draggable={false} />}
      tools={hiState === 'loading' ? <span class="ins-load"><span class="spin" /> HD</span> : hi ? <span class="ins-load ok">{`${hi.w}px`}</span> : null} {...rest}>
      <img src={hi ? hi.src : preview} alt={alt} draggable={false} style={{ width: '100%', height: '100%', display: 'block' }} />
      {children}
    </Inspector>
  );
}
