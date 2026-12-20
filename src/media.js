// 11.7 Offline media packs: paintings and clips stored on the device (IndexedDB), with size, progress,
// free space, pause / resume, verification and removal. Screens read media through usePaintingSrc /
// useSrc, which prefer the stored copy and fall back to the network.
import { useState, useEffect } from 'preact/hooks';
import { getImg, putImg, delImg, keysWith } from './idb.js';
import { MODULES } from './modules/index.js';
import { CLIPS, VBASE } from './videos.js';

export const paintingNet = (p) => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(p.file)}` + (p.width ? `?width=${p.width}` : '');
const uniq = (xs, k) => { const seen = new Set(); return xs.filter((x) => (seen.has(k(x)) ? false : seen.add(k(x)))); };
export const PACKS = {
  paintings: {
    id: 'paintings', prefix: 'pnt:', kind: 'image',
    items: () => uniq(MODULES.flatMap((m) => m.days.map((d) => d.painting).filter(Boolean)), (p) => p.file).map((p) => ({ key: 'pnt:' + p.file, url: paintingNet(p) })),
  },
  clips: {
    id: 'clips', prefix: 'vid:', kind: 'video',
    items: () => CLIPS.map((c) => ({ key: 'vid:' + c.k, url: VBASE + c.p + '.mp4' })),
  },
};

// what is already on the device for a pack: count and bytes
export async function packStatus(id) {
  const pk = PACKS[id], items = pk.items();
  const keys = new Set(await keysWith(pk.prefix).catch(() => []));
  let bytes = 0, have = 0;
  for (const it of items) if (keys.has(it.key)) { have++; const b = await getImg(it.key).catch(() => null); bytes += (b && b.size) || 0; }
  return { total: items.length, have, bytes };
}
export async function storageInfo() {
  try { const e = await navigator.storage.estimate(); return { used: e.usage || 0, quota: e.quota || 0 }; } catch (e) { return null; }
}

// a downloaded file is kept only if it is what it claims to be
export async function verify(blob, kind) {
  if (!blob || !blob.size) return 'empty file';
  const t = blob.type || '';
  if (kind === 'image') {
    if (t && !t.startsWith('image/')) return `not an image (${t})`;
    try { const bm = await createImageBitmap(blob); const ok = bm.width > 0 && bm.height > 0; bm.close && bm.close(); return ok ? null : 'image does not decode'; } catch (e) { return 'image does not decode'; }
  }
  if (t && !t.startsWith('video/') && t !== 'application/octet-stream') return `not a video (${t})`;
  const head = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
  const box = String.fromCharCode(...head.slice(4, 8));
  return box === 'ftyp' ? null : 'not an MP4 file';
}

// one running download per pack; onProgress({ done, total, have, bytes, fail, errors, state })
const runs = {};
export function downloadPack(id, onProgress) {
  if (runs[id]) return runs[id];
  const pk = PACKS[id];
  const ctl = new AbortController();
  const run = { ctl, state: 'running' };
  runs[id] = run;
  run.done = (async () => {
    const items = pk.items();
    const keys = new Set(await keysWith(pk.prefix).catch(() => []));
    const todo = items.filter((it) => !keys.has(it.key));
    let have = items.length - todo.length, bytes = 0, fail = 0;
    const errors = [];
    const report = (state) => onProgress && onProgress({ done: have + fail, total: items.length, have, bytes, fail, errors: errors.slice(-5), state });
    report('running');
    for (const it of todo) {
      if (ctl.signal.aborted) break;
      try {
        const r = await fetch(it.url, { mode: 'cors', signal: ctl.signal });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const b = await r.blob();
        const bad = await verify(b, pk.kind);
        if (bad) throw new Error(bad);
        await putImg(it.key, b); have++; bytes += b.size;
      } catch (e) {
        if (ctl.signal.aborted) break;
        fail++; errors.push({ key: it.key, why: String(e && e.message || e) });
      }
      report('running');
    }
    run.state = ctl.signal.aborted ? 'paused' : 'finished';
    report(run.state);
    delete runs[id];
    return { have, fail, total: items.length };
  })();
  return run;
}
export const pausePack = (id) => { if (runs[id]) runs[id].ctl.abort(); };
export const isRunning = (id) => !!runs[id];
export async function removePack(id) {
  const keys = await keysWith(PACKS[id].prefix).catch(() => []);
  for (const k of keys) await delImg(k);
  return keys.length;
}

// a painting from the device when stored, otherwise from Wikimedia Commons
export function usePaintingSrc(p) {
  const net = p ? (p.src || paintingNet(p)) : null;
  const [src, setSrc] = useState(null);
  useEffect(() => {
    let u, live = true;
    if (!p) return;
    if (p.src) { setSrc(p.src); return; }
    getImg('pnt:' + p.file).then((b) => { if (!live) return; if (b) { u = URL.createObjectURL(b); setSrc(u); } else setSrc(net); }).catch(() => live && setSrc(net));
    return () => { live = false; u && URL.revokeObjectURL(u); };
  }, [p && (p.src || p.file)]);
  return src;
}
export const fmtBytes = (n, lang) => {
  const u = ['B', 'KB', 'MB', 'GB']; let i = 0; let v = n;
  while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
  const s = (i ? v.toFixed(1) : String(Math.round(v)));
  return `${lang === 'tr' ? s.replace('.', ',') : s} ${u[i]}`;
};
