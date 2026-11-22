// Photo board: add your own photos (street scenes, people), mark them up and take notes.
import { useEffect, useState } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import { useStore, update } from '../store.js';
import { Header, Icon, toast } from '../components/ui.jsx';
import { Editor, AnnoLayer, annoOf } from '../components/Annotator.jsx';
import { putImg, getImg, delImg, shrink } from '../idb.js';

function useUrl(id) {
  const [url, setUrl] = useState(null);
  useEffect(() => { let u; getImg(id).then((b) => { if (b) { u = URL.createObjectURL(b); setUrl(u); } }).catch(() => {}); return () => u && URL.revokeObjectURL(u); }, [id]);
  return url;
}
function Tile({ ph, onOpen }) {
  const s = useStore();
  const url = useUrl(ph.id);
  const p = { file: 'local:' + ph.id };
  const a = annoOf(s, p);
  return (
    <button class="board-tile" onClick={() => url && onOpen({ ...p, src: url, title: ph.title })}>
      <div class="bt-box">{url ? <span class="pv-wrap"><img src={url} alt={ph.title} /><AnnoLayer anno={a} /></span> : <span class="spin" />}</div>
      <span class="bt-t">{ph.title}</span>
      <span class="bt-m">{a ? `${a.shapes.length} marks${a.notes ? ' · notes' : ''}` : 'No marks yet'}</span>
    </button>
  );
}
export default function Board() {
  const s = useStore();
  const list = s.photos || [];
  const [open, setOpen] = useState(null);
  const add = async (files) => {
    for (const f of files) {
      if (!f.type.startsWith('image/')) continue;
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      try { await putImg(id, await shrink(f)); } catch (e) { toast('Could not store the photo on this device'); continue; }
      update((st) => { st.photos = [{ id, title: f.name.replace(/\.[^.]+$/, ''), t: new Date().toISOString() }, ...(st.photos || [])]; });
    }
  };
  const remove = async (ph) => {
    if (!confirmDel[ph.id]) { confirmDel[ph.id] = true; toast('Tap delete again to remove the photo and its marks'); setTimeout(() => delete confirmDel[ph.id], 2500); return; }
    await delImg(ph.id).catch(() => {});
    update((st) => { st.photos = (st.photos || []).filter((x) => x.id !== ph.id); if (st.annos) delete st.annos['local:' + ph.id]; });
  };
  return (
    <div class="screen">
      <Header back kicker={`${list.length} photos`} title="Photo board" />
      <p class="today-task">Add your own photos (a street scene, a meeting, a person in a news picture), mark them up with boxes, circles, arrows and numbers, and write your notes next to them.</p>
      <label class="btn primary block board-add">
        <input type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={(e) => { add([...e.currentTarget.files]); e.currentTarget.value = ''; }} />
        <Icon name="plus" size={16} /> Add photos
      </label>
      <p class="small muted">Photos stay on this device only and are not part of the text backup.</p>
      <div class="board-grid">
        {list.map((ph) => (
          <div class="board-cell">
            <Tile ph={ph} onOpen={setOpen} />
            <button class="x board-del" aria-label="Delete photo" title="Delete photo" onClick={() => remove(ph)}><Icon name="x" size={14} /></button>
          </div>
        ))}
      </div>
      {!list.length && <p class="empty">No photos yet. Add one to start marking.</p>}
      {open && createPortal(<Editor p={open} onClose={() => setOpen(null)} />, document.body)}
    </div>
  );
}
const confirmDel = {};
