import { useEffect, useRef, useState } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import { Icon } from './ui.jsx';
import { useStore } from '../store.js';
import { AnnoLayer, annoOf } from './Annotator.jsx';
import { InspectImage } from './Inspector.jsx';
import { usePaintingSrc } from '../media.js';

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

// 11.2: full-screen inspection with the Inspector — pointer-centred zoom, pinch, minimap, 100 % view,
// and progressive resolution (the high-resolution Commons file loads only when you zoom in).
export function hiresUrl(p) {
  const f = encodeURIComponent(p.file);
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${f}?width=3840`;
}
function Viewer({ p, onClose }) {
  const pre = usePaintingSrc(p);
  const st = useStore();
  const anno = annoOf(st, p);
  const [showA, setShowA] = useState(true);
  useEffect(() => {
    const onKey = () => onClose();
    window.addEventListener('hashchange', onKey);
    window.addEventListener('bm:close', onKey);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('hashchange', onKey); window.removeEventListener('bm:close', onKey); document.body.style.overflow = ''; };
  }, []);
  return (
    <div class="viewer viewer2">
      <div class="viewer-top">
        <div class="viewer-t">
          <b>{p.title}</b>
          <span>{p.artist}, {p.year} · {p.museum}</span>
        </div>
        {anno && <button class="btn ghost sm" style={{ width: 'auto' }} onClick={() => setShowA(!showA)}>{showA ? 'Hide marks' : 'Show marks'}</button>}
        <button class="icon-btn" aria-label="Close" onClick={onClose}><Icon name="x" /></button>
      </div>
      <div class="viewer-ins">
        <InspectImage preview={pre || paintingUrl(p)} hires={p.width ? hiresUrl(p) : null} alt={p.title} stateKey={`pv:${p.file}`}>
          {showA && <AnnoLayer anno={anno} />}
        </InspectImage>
      </div>
      <div class="viewer-cap small"><a href={paintingPage(p)} target="_blank" rel="noopener">Public domain · Wikimedia Commons — source file and resolution</a></div>
    </div>
  );
}

export default function PaintingView({ p, compact = false }) {
  const st = useStore();
  const anno = compact ? null : annoOf(st, p);
  const [state, setState] = useState('loading');
  const [key, setKey] = useState(0);
  const src = usePaintingSrc(p);
  const [open, setOpen] = useState(false);
  return (
    <>
      <div class={`pv ${compact ? 'compact' : ''} ${state}`}>
        {state !== 'error' && src && (
          <div class="pv-wrap">
            <img
              key={key}
              src={src}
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
