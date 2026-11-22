import { useEffect, useRef, useState } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import { Icon } from './ui.jsx';
import { useStore } from '../store.js';
import { AnnoLayer, annoOf } from './Annotator.jsx';

export function paintingUrl(p) {
  const f = encodeURIComponent(p.file);
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${f}` + (p.width ? `?width=${p.width}` : '');
}
export function paintingPage(p) {
  return `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(p.file)}`;
}

export function preloadPaintings(list, onProgress) {
  let done = 0, ok = 0;
  return Promise.all(
    list.map(
      (p) =>
        new Promise((res) => {
          const im = new Image();
          im.onload = () => { ok++; done++; onProgress && onProgress(done, ok); res(true); };
          im.onerror = () => { done++; onProgress && onProgress(done, ok); res(false); };
          im.src = paintingUrl(p);
        })
    )
  ).then(() => ({ ok, total: list.length }));
}

function Viewer({ p, onClose }) {
  const st = useStore();
  const anno = annoOf(st, p);
  const [showA, setShowA] = useState(true);
  const [z, setZ] = useState(1);
  const box = useRef(null);
  const pinch = useRef(null);
  useEffect(() => {
    const onKey = () => onClose();
    window.addEventListener('hashchange', onKey);
    window.addEventListener('bm:close', onKey);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('hashchange', onKey); window.removeEventListener('bm:close', onKey); document.body.style.overflow = ''; };
  }, []);
  const setZoom = (nz, cx, cy) => {
    const el = box.current;
    nz = Math.max(1, Math.min(5, nz));
    if (!el) return setZ(nz);
    const r = el.getBoundingClientRect();
    const px = (cx ?? r.width / 2), py = (cy ?? r.height / 2);
    const fx = (el.scrollLeft + px) / z, fy = (el.scrollTop + py) / z;
    setZ(nz);
    requestAnimationFrame(() => {
      el.scrollLeft = fx * nz - px;
      el.scrollTop = fy * nz - py;
    });
  };
  const onTouchStart = (e) => {
    if (e.touches.length === 2) {
      const [a, b] = e.touches;
      pinch.current = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), z };
    }
  };
  const onTouchMove = (e) => {
    if (e.touches.length === 2 && pinch.current) {
      e.preventDefault();
      const [a, b] = e.touches;
      const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      const r = box.current.getBoundingClientRect();
      setZoom(pinch.current.z * (d / pinch.current.d), (a.clientX + b.clientX) / 2 - r.left, (a.clientY + b.clientY) / 2 - r.top);
    }
  };
  const lastTap = useRef(0);
  const onTap = (e) => {
    const t = Date.now();
    if (t - lastTap.current < 300) {
      const r = box.current.getBoundingClientRect();
      setZoom(z > 1 ? 1 : 2.5, e.clientX - r.left, e.clientY - r.top);
    }
    lastTap.current = t;
  };
  return (
    <div class="viewer">
      <div class="viewer-top">
        <div class="viewer-t">
          <b>{p.title}</b>
          <span>{p.artist}, {p.year}</span>
        </div>
        <button class="icon-btn" aria-label="Close" onClick={onClose}><Icon name="x" /></button>
      </div>
      <div class="viewer-box" ref={box} onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={() => (pinch.current = null)} onClick={onTap}>
        <div class="pv-wrap viewer-wrap" style={{ width: `${z * 100}%` }}>
          <img src={paintingUrl(p)} alt={p.title} draggable={false} />
          {showA && <AnnoLayer anno={anno} />}
        </div>
      </div>
      <div class="viewer-bar">
        <button class="btn ghost sm" onClick={() => setZoom(z - 0.5)}>−</button>
        <span class="muted small">{Math.round(z * 100)}% · pinch or double-tap</span>
        {anno && <button class="btn ghost sm" style={{ width: 'auto', fontSize: '13px' }} onClick={(e) => { e.stopPropagation(); setShowA(!showA); }}>{showA ? 'Hide marks' : 'Show marks'}</button>}
        <button class="btn ghost sm" onClick={() => setZoom(z + 0.5)}>+</button>
      </div>
    </div>
  );
}

export default function PaintingView({ p, compact = false }) {
  const st = useStore();
  const anno = compact ? null : annoOf(st, p);
  const [state, setState] = useState('loading');
  const [key, setKey] = useState(0);
  const [open, setOpen] = useState(false);
  return (
    <>
      <div class={`pv ${compact ? 'compact' : ''} ${state}`}>
        {state !== 'error' && (
          <div class="pv-wrap">
            <img
              key={key}
              src={paintingUrl(p)}
              alt={p.title}
              onLoad={() => setState('ok')}
              onError={() => setState('error')}
              onClick={() => state === 'ok' && setOpen(true)}
            />
            {state === 'ok' && <AnnoLayer anno={anno} />}
          </div>
        )}
        {state === 'loading' && <div class="pv-load"><span class="spin" />Loading painting…</div>}
        {state === 'error' && (
          <button class="pv-err" onClick={() => { setState('loading'); setKey(key + 1); }}>
            <b>Couldn't load the painting</b>
            <span>Check your connection, then tap to retry.</span>
          </button>
        )}
        {state === 'ok' && !compact && (
          <button class="pv-zoom" onClick={() => setOpen(true)} aria-label="Zoom">
            <Icon name="lens" size={18} />
          </button>
        )}
      </div>
      {!compact && (
        <div class="pv-cap">
          <span>
            <b>{p.artist}</b> — <i>{p.title}</i>, {p.year}. {p.museum}.
          </span>
          <a href={paintingPage(p)} target="_blank" rel="noopener">Public domain · Wikimedia Commons</a>
        </div>
      )}
      {open && createPortal(<Viewer p={p} onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}
