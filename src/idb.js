// Tiny IndexedDB store for user photos (too big for localStorage).
const DB = 'bell-photos', ST = 'img';
function open() {
  return new Promise((res, rej) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}
async function tx(mode, fn) { const db = await open(); return new Promise((res, rej) => { const t = db.transaction(ST, mode); const out = fn(t.objectStore(ST)); t.oncomplete = () => res(out && out.result); t.onerror = () => rej(t.error); }); }
export const putImg = (id, blob) => tx('readwrite', (s) => s.put(blob, id));
export const getImg = (id) => tx('readonly', (s) => s.get(id));
export const delImg = (id) => tx('readwrite', (s) => s.delete(id));
// downscale big photos so the store stays small
export function shrink(file, max = 1600) {
  return new Promise((res) => {
    const url = URL.createObjectURL(file); const im = new Image();
    im.onload = () => {
      const k = Math.min(1, max / Math.max(im.width, im.height));
      const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      c.toBlob((b) => res(b), 'image/jpeg', 0.86);
    };
    im.onerror = () => { URL.revokeObjectURL(url); res(file); };
    im.src = url;
  });
}
// 11.7: keys under a prefix (offline media packs: 'pnt:' paintings, 'vid:' clips)
export const keysWith = (prefix) => tx('readonly', (s) => s.getAllKeys(IDBKeyRange.bound(prefix, prefix + '\uffff')));
