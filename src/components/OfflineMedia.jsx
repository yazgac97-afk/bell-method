import { useState, useEffect } from 'preact/hooks';
import { Card, Icon, toast } from './ui.jsx';
import { useStore } from '../store.js';
import { PACKS, packStatus, storageInfo, downloadPack, pausePack, isRunning, removePack, fmtBytes } from '../media.js';

// 11.7 offline media: size, progress, free space, pause / resume, verification, removal
export function OfflineMedia({ bare = false }) {
  const lang = useStore().settings.lang === 'tr' ? 'tr' : 'en';
  const [st, setSt] = useState({});
  const [space, setSpace] = useState(null);
  const refresh = async () => {
    const out = {};
    for (const id of Object.keys(PACKS)) out[id] = { ...(await packStatus(id)), running: isRunning(id) };
    setSt((o) => { const n = { ...o }; for (const id in out) n[id] = { ...(o[id] || {}), ...out[id] }; return n; });
    setSpace(await storageInfo());
  };
  useEffect(() => { refresh(); }, []);
  const start = (id) => {
    setSt((o) => ({ ...o, [id]: { ...(o[id] || {}), running: true, msg: null } }));
    downloadPack(id, (pr) => setSt((o) => ({ ...o, [id]: { ...(o[id] || {}), ...pr, have: pr.have, running: pr.state === 'running' } }))).done.then(refresh);
  };
  const NAME = { paintings: 'Paintings (Art Studio and daily drills)', clips: 'Behaviour clips (library, tests, Ekman)' };
  return (
    <Wrap bare={bare}>
      {!bare && <div class="kicker brass">Offline media</div>}
      <p class="small muted">Store paintings and clips on this device so drills work without a connection. Each file is checked after download; files that fail the check are not kept.</p>
      {space && space.quota > 0 && <p class="small" data-notr>{`${lang === 'tr' ? 'Kullanılan' : 'Used'}: ${fmtBytes(space.used, lang)} · ${lang === 'tr' ? 'boş alan' : 'free'}: ${fmtBytes(Math.max(0, space.quota - space.used), lang)}`}</p>}
      {Object.keys(PACKS).map((id) => {
        const x = st[id] || {};
        const pct = x.total ? Math.round(((x.done != null ? x.done : x.have) || 0) / x.total * 100) : 0;
        return (
          <section class="dl-pack" data-pack={id}>
            <b>{NAME[id]}</b>
            <p class="small" data-notr>{x.total ? `${x.have || 0} / ${x.total} ${lang === 'tr' ? 'dosya cihazda' : 'files on this device'} · ${fmtBytes(x.bytes || 0, lang)}${x.fail ? ` · ${x.fail} ${lang === 'tr' ? 'başarısız' : 'failed'}` : ''}` : '…'}</p>
            <div class="dl-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={pct} aria-label={NAME[id]}><i style={{ width: `${pct}%` }} /></div>
            <div class="btn-row">
              {x.running
                ? <button class="btn ghost sm" onClick={() => pausePack(id)}><Icon name="pause" size={14} /> Pause</button>
                : <button class="btn primary sm" disabled={x.total && x.have === x.total} onClick={() => start(id)}><Icon name="download" size={14} /> {x.have ? (x.have === x.total ? 'All on this device' : 'Resume download') : 'Download'}</button>}
              <button class="btn ghost sm" disabled={x.running || !x.have} onClick={async () => { const n = await removePack(id); toast(lang === 'tr' ? `${n} dosya silindi` : `${n} files removed`); refresh(); }}><Icon name="trash" size={14} /> Remove from device</button>
            </div>
            {x.errors && x.errors.length > 0 && <ul class="small dl-err" data-notr>{x.errors.map((e) => <li>{`${e.key.slice(4)} — ${whyText(e.why, lang)}`}</li>)}</ul>}
          </section>
        );
      })}
    </Wrap>
  );
}
// reasons from the download check, in the app language (HTTP codes and file types stay as they are)
function whyText(w, lang) {
  if (lang !== 'tr') return w;
  return w.replace(/^not an image/, 'resim değil').replace(/^not a video/, 'video değil').replace(/^image does not decode/, 'resim açılamıyor')
    .replace(/^not an MP4 file/, 'MP4 dosyası değil').replace(/^empty file/, 'boş dosya').replace(/^Failed to fetch/, 'sunucuya ulaşılamadı veya izin vermedi');
}
const Wrap = ({ bare, children }) => (bare ? <div class="dl-wrap">{children}</div> : <Card>{children}</Card>);

