// Video album + video test: every body-language movement from the books, acted by real-looking people
// (Higgsfield Seedance 2.5 clips, 480p, 4 s). Clips stream from the web; each section can be saved
// on the device for offline use (kept in IndexedDB).
import { useEffect, useRef, useState } from 'preact/hooks';
import { useStore, update } from '../store.js';
import { Header, Icon, buzz, toast } from '../components/ui.jsx';
import { sfx } from '../components/fx.js';
import { CARDS, BOOKS, TOPICS, topicOf, shuffle } from '../okuma.js';
import { CLIPS, VBASE } from '../videos.js';
import { putImg, getImg } from '../idb.js';
import { useViewerKeys } from '../components/MediaView.jsx';

export const CARD = Object.fromEntries(CARDS.map((c) => [c.id, c]));
// the 10 Meshy figures used as references on Higgsfield
export const FIG10 = { 1: 'Erkek · lacivert takım', 2: 'Kadın · çiçekli bluz', 3: 'Kadın · kot ceket', 4: 'Erkek · yeşil kazak', 5: 'Kadın · deve tüyü palto', 6: 'Erkek · gri tişört', 7: 'Erkek · açık mavi gömlek', 8: 'Kadın · siyah bomber', 9: 'Erkek · siyah ceket', 10: 'Kadın · yeşil blazer', 11: 'Erkek · tüvit ceket (60\'lar)', 12: 'Kadın · lacivert trençkot (50\'ler)', 13: 'Erkek · beyaz hoodie (20\'ler)', 14: 'Kadın · krem kazak (20\'ler)', 15: 'Erkek · bordo polo (40\'lar)', 16: 'Kadın · kırmızı elbise (30\'lar)', 17: 'Erkek · beyaz gömlek (30\'lar)', 18: 'Kadın · gri takım (40\'lar)', 19: 'Erkek · yelek ve kravat (50\'ler)', 20: 'Kadın · yeşil eşofman (20\'ler)', 21: 'Kadın · siyah elbise (20\'ler)', 22: 'Kadın · bej blazer (40\'lar)', 23: 'Kadın · bordo elbise (40\'lar)', 24: 'Kadın · beyaz bluz ve jean (30\'lar)', 25: 'Kadın · lacivert kazak, gümüş saç (50\'ler)' };
const figName = (c) => FIG10[c.g] || '';
export const FRAME = { full: 'Full body', upper: 'Upper body', face: 'Close-up face', seated: 'Seated', two: 'Two people', cu: 'Close-up', med: 'Medium shot', group: 'Group', grp: 'Group', bar: 'At the bar' };
export const urlOf = (c) => VBASE + c.p + '.mp4';
const TORDER = TOPICS.map((t) => t[0]);
const byK = Object.fromEntries(CLIPS.map((c) => [c.k, c]));

export function useSrc(clip, nonce = 0) {
  const [src, setSrc] = useState(null);
  useEffect(() => {
    let u, live = true;
    if (!clip) return;
    setSrc(null);
    getImg('vid:' + clip.k).then((b) => { if (!live) return; if (b) { u = URL.createObjectURL(b); setSrc(u); } else setSrc(urlOf(clip)); }).catch(() => live && setSrc(urlOf(clip)));
    return () => { live = false; u && URL.revokeObjectURL(u); };
  }, [clip && clip.k, nonce]);
  return src;
}

// 11.0: player with explicit media states — loading, buffering, offline, error + retry —
// a per-clip "save offline" action, labelled controls and keyboard shortcuts
// (Space play/pause, , and . frame step, 0 restart). Speed, frame stepping and scrubbing kept.
export function Player({ clip, hideTitle }) {
  const [nonce, setNonce] = useState(0);
  const src = useSrc(clip, nonce);
  const v = useRef(null);
  const [rate, setRate] = useState(1);
  const [err, setErr] = useState(false);
  const [paused, setPaused] = useState(false);
  const [phase, setPhase] = useState('loading'); // loading | ready | buffering
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine !== false);
  const [saving, setSaving] = useState(false);
  const cached = !!(src && src.startsWith('blob:'));
  useEffect(() => { setErr(false); setPhase('loading'); }, [clip.k, nonce]);
  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false);
    addEventListener('online', on); addEventListener('offline', off);
    return () => { removeEventListener('online', on); removeEventListener('offline', off); };
  }, []);
  const play = () => { const el = v.current; if (el) el.play().catch(() => setPaused(true)); };
  const toggle = () => (v.current && v.current.paused ? play() : v.current && v.current.pause());
  useEffect(() => { if (v.current) v.current.playbackRate = rate; }, [rate, src]);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  const step = (d) => { const el = v.current; if (!el) return; el.pause(); el.currentTime = Math.max(0, Math.min(el.duration || 0, el.currentTime + d / 24)); setT(el.currentTime); };
  const restart = () => { if (v.current) { v.current.currentTime = 0; v.current.play().catch(() => {}); } };
  const retry = () => { setErr(false); setNonce((n) => n + 1); };
  const saveOffline = async () => {
    setSaving(true);
    try { const r = await fetch(urlOf(clip)); if (!r.ok) throw new Error(String(r.status)); await putImg('vid:' + clip.k, await r.blob()); toast('Clip saved for offline use'); setNonce((n) => n + 1); }
    catch { toast('Could not save the clip — check the connection'); }
    setSaving(false);
  };
  const onKey = (e) => {
    if (e.target.closest('input, textarea, select')) return;
    if (e.key === ' ' || e.key === 'k') { e.preventDefault(); toggle(); }
    else if (e.key === ',') { e.preventDefault(); step(-1); }
    else if (e.key === '.') { e.preventDefault(); step(1); }
    else if (e.key === '0') { e.preventDefault(); restart(); }
  };
  const offlineMiss = !online && !cached;
  const showErr = err || offlineMiss;
  return (
    <div class="vid-wrap" tabIndex={0} onKeyDown={onKey} aria-label="Video player. Space plays or pauses; comma and full stop step one frame.">
      <div class="vid-box">
        {src && !showErr && <video key={nonce} ref={v} class="vid" src={src} autoplay loop muted playsInline preload="auto"
          onError={() => setErr(true)} onPlay={() => setPaused(false)} onPause={() => setPaused(true)} onClick={toggle}
          onWaiting={() => setPhase('buffering')} onStalled={() => phase !== 'ready' && setPhase('buffering')} onPlaying={() => setPhase('ready')} onCanPlay={() => setPhase((p) => (p === 'loading' || p === 'buffering' ? 'ready' : p))}
          onLoadedData={() => { if (v.current) { v.current.playbackRate = rate; setDur(v.current.duration || 0); } setPhase('ready'); play(); }}
          onTimeUpdate={() => v.current && setT(v.current.currentTime)} />}
        {(!src || showErr) && <div class="vid vid-off" />}
        {!showErr && phase === 'loading' && <div class="vp-state" role="status"><span class="spin" /><b>Loading clip…</b>{!cached && <p>Streaming from the internet. Save it offline to open it instantly next time.</p>}</div>}
        {!showErr && phase === 'buffering' && <div class="vp-state thin" role="status"><span class="spin" /><b>Buffering…</b></div>}
        {offlineMiss && <div class="vp-state" role="alert"><Icon name="wifiOff" size={26} /><b>You are offline</b><p>This clip is not saved on the device. Connect to the internet, or save sections offline from the album while you are online.</p><div class="row"><button class="btn sm" onClick={retry}><Icon name="refresh" size={14} /> Try again</button></div></div>}
        {err && !offlineMiss && <div class="vp-state" role="alert"><Icon name="alert" size={26} /><b>The clip could not be played</b><p>The connection may have dropped or the file is unavailable. Your progress is not affected.</p><div class="row"><button class="btn sm primary" onClick={retry}><Icon name="refresh" size={14} /> Retry</button></div></div>}
        {paused && phase === 'ready' && !showErr && <button class="vid-big-play" aria-label="Play" onClick={play}><Icon name="play" size={28} /></button>}
      </div>
      <div class="vid-ctl" role="toolbar" aria-label="Playback controls">
        <span class="seg vp-rate" role="group" aria-label="Speed">{[0.25, 0.5, 1].map((r) => <button class={`chip ${rate === r ? 'on' : ''}`} aria-pressed={rate === r} onClick={() => setRate(r)}>{r === 1 ? 'Normal' : r === 0.5 ? 'Slow' : '¼×'}</button>)}</span>
        <button class="chip icon-chip" title="Previous frame (,)" aria-label="Previous frame" onClick={() => step(-1)}><Icon name="stepBack" size={16} /></button>
        <button class="chip icon-chip" title="Play / pause (Space)" aria-label={paused ? 'Play' : 'Pause'} onClick={toggle}><Icon name={paused ? 'play' : 'pause'} size={16} /></button>
        <button class="chip icon-chip" title="Next frame (.)" aria-label="Next frame" onClick={() => step(1)}><Icon name="stepFwd" size={16} /></button>
        <button class="chip icon-chip" title="Restart (0)" aria-label="Restart" onClick={restart}><Icon name="rotate" size={16} /></button>
        {cached ? <span class="sg-badge ok" title="Saved on this device"><Icon name="check" size={12} /> Offline</span>
          : <button class="chip" disabled={saving || !online} onClick={saveOffline} aria-label="Save offline: this clip"><Icon name="download" size={14} /> {saving ? 'Saving…' : 'Save offline'}</button>}
        {!hideTitle && <span class="small muted vp-meta">{figName(clip)} · {FRAME[clip.fr]}</span>}
      </div>
      {dur > 0 && <input type="range" class="vid-scrub" aria-label="Scrub" min="0" max={dur} step="0.04" value={t} onInput={(e) => { if (v.current) { v.current.pause(); v.current.currentTime = +e.currentTarget.value; setT(+e.currentTarget.value); } }} />}
    </div>
  );
}

// A/B: two clips side by side on one clock — same speed, same frame, same scrub position.
export function ABCompare({ a, b }) {
  const sa = useSrc(a), sb = useSrc(b);
  const va = useRef(null), vb = useRef(null);
  const [rate, setRate] = useState(1);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  const [paused, setPaused] = useState(true);
  const both = (f) => [va.current, vb.current].forEach((el) => el && f(el));
  useEffect(() => both((el) => { el.playbackRate = rate; }), [rate, sa, sb]);
  const play = () => { both((el) => { el.currentTime = va.current ? va.current.currentTime : 0; el.play().catch(() => {}); }); setPaused(false); };
  const pause = () => { both((el) => el.pause()); setPaused(true); };
  const seek = (x) => { pause(); both((el) => { el.currentTime = Math.max(0, Math.min(el.duration || 0, x)); }); setT(x); };
  const step = (d) => seek((va.current ? va.current.currentTime : 0) + d / 24);
  const meta = () => { const d = Math.min(va.current && va.current.duration || 0, vb.current && vb.current.duration || 0); if (d) setDur(d); };
  return (
    <div class="ab-wrap">
      <div class="ab-grid">
        {[[a, sa, va, 'A'], [b, sb, vb, 'B']].map(([c, src, ref, lab]) => (
          <figure class="ab-cell">
            {src ? <video ref={ref} class="vid" src={src} loop muted playsInline preload="auto" onLoadedMetadata={meta} onTimeUpdate={lab === 'A' ? () => va.current && setT(va.current.currentTime) : undefined} /> : <div class="vid vid-off"><span class="spin" /></div>}
            <figcaption class="small"><b>{lab}</b> · {c.n}<br /><span class="muted">{figName(c)} · {FRAME[c.fr]}</span></figcaption>
          </figure>
        ))}
      </div>
      <div class="vid-ctl">
        {[0.25, 0.5, 1].map((r) => <button class={`chip ${rate === r ? 'on' : ''}`} onClick={() => setRate(r)}>{r === 1 ? 'Normal' : r === 0.5 ? 'Slow' : '¼×'}</button>)}
        <button class="chip" title="Previous frame" aria-label="Previous frame" onClick={() => step(-1)}><Icon name="stepBack" size={16} /></button>
        <button class="chip ab-play" onClick={() => (paused ? play() : pause())}><Icon name={paused ? 'play' : 'pause'} size={16} /> {paused ? 'Play both' : 'Pause'}</button>
        <button class="chip" title="Next frame" aria-label="Next frame" onClick={() => step(1)}><Icon name="stepFwd" size={16} /></button>
        <button class="chip" aria-label="Restart" onClick={() => { seek(0); play(); }}><Icon name="rotate" size={16} /></button>
      </div>
      {dur > 0 && <input type="range" class="vid-scrub" min="0" max={dur} step="0.04" value={t} onInput={(e) => seek(+e.currentTarget.value)} />}
      <p class="small muted">İki klip aynı saatle oynar: aynı hız, aynı kare. Önce farkı kendi kelimelerinle yaz, sonra kartlara bak.</p>
    </div>
  );
}

export function ABScreen({ k1, k2 }) {
  const a = byK[k1], b = byK[k2];
  if (!a || !b) return <div class="screen"><Header back title="A/B karşılaştırma" /><div class="empty">Klip bulunamadı.</div></div>;
  const cards = (c) => c.c.map((x) => CARD[x]).filter(Boolean);
  return (
    <div class="screen">
      <Header back title="A/B comparison" kicker="06 · Media player" />
      <ABCompare a={a} b={b} />
      <details class="dossier"><summary>Book cards</summary>
        {[['A', a], ['B', b]].map(([l, c]) => <div><b>{l}:</b> {cards(c).map((x) => <p class="small"><b>{x.title}:</b> {x.back}</p>)}</div>)}
      </details>
    </div>
  );
}

export function Still({ clip, at = 2.6, eager }) {
  const box = useRef(null);
  const [on, setOn] = useState(!!eager);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (eager || !box.current || !('IntersectionObserver' in window)) { setOn(true); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => setOn(e.isIntersecting)), { rootMargin: '300px' });
    io.observe(box.current);
    return () => io.disconnect();
  }, [eager]);
  useEffect(() => setReady(false), [clip.k]);
  const src = useSrc(on ? clip : null);
  return (
    <span class="alb-img" ref={box}>
      {on && src && <video class={`still ${ready ? 'ok' : ''}`} src={src} muted playsInline preload="auto"
        onLoadedMetadata={(e) => { const v = e.currentTarget; try { v.currentTime = Math.min(at, (v.duration || 4) - 0.2); } catch (x) {} }}
        onSeeked={() => setReady(true)} />}
      {!ready && <span class="spin" />}
    </span>
  );
}

export function Cards({ clip }) {
  return clip.c.map((id) => CARD[id]).filter(Boolean).map((c) => (
    <div class="ok-review">
      <b>{c.title}</b>
      <small>{c.back}</small>
      {c.context && <small class="fc-ctx">{c.context}</small>}
      <small class="fc-src">{BOOKS[c.book] ? BOOKS[c.book].short + ' · ' : ''}{c.src}</small>
    </div>
  ));
}

function Viewer({ clip, list, onClose, onGo }) {
  const i = list.findIndex((c) => c.k === clip.k);
  useViewerKeys({ prev: () => i > 0 && onGo(list[i - 1]), next: () => i < list.length - 1 && onGo(list[i + 1]), close: onClose });
  return (
    <div class="alb-view" role="dialog" aria-modal="true" aria-label={clip.n} onClick={onClose}>
      <div class="alb-view-in" onClick={(e) => e.stopPropagation()}>
        <Player clip={clip} />
        <div class="alb-meta">
          <div class="alb-count small muted">{`${i + 1} / ${list.length}`} · <span>← → · Esc</span></div>
          <span class="chip">{topicOf(clip.t)[1]}</span>
          <h3>{clip.n}</h3>
          <h4 class="sr-h">What the books say</h4>
          <Cards clip={clip} />
          <div class="vid-nav">
            <button class="btn ghost" disabled={i <= 0} onClick={() => onGo(list[i - 1])}><Icon name="left" size={16} /> Previous</button>
            <button class="btn ghost" onClick={onClose}>Close</button>
            <button class="btn ghost" disabled={i >= list.length - 1} onClick={() => onGo(list[i + 1])}>Next <Icon name="chevron" size={16} /></button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Test({ clips, onExit }) {
  const [q, setQ] = useState(null);
  const [pick, setPick] = useState(null);
  const [score, setScore] = useState({ n: 0, r: 0 });
  const next = () => {
    const c = clips[Math.floor(Math.random() * clips.length)];
    const same = CLIPS.filter((x) => x.k !== c.k && x.t === c.t && x.n !== c.n);
    const other = CLIPS.filter((x) => x.k !== c.k && x.t !== c.t && x.n !== c.n);
    const opts = [];
    for (const x of [...shuffle(same).slice(0, 2), ...shuffle(other)]) { if (opts.length >= 3) break; if (!opts.some((o) => o.n === x.n)) opts.push(x); }
    setQ({ c, opts: shuffle([c, ...opts]) }); setPick(null);
  };
  useEffect(next, []);
  if (!q) return null;
  const answer = (k) => {
    if (pick) return;
    const right = k === q.c.k; setPick(k || 'none');
    buzz(right ? 10 : 45); sfx(right ? 'win' : 'tap');
    setScore((s) => ({ n: s.n + 1, r: s.r + (right ? 1 : 0) }));
    update((st) => { st.videoTest = st.videoTest || { log: [] }; st.videoTest.log = [...st.videoTest.log, { t: new Date().toISOString(), k: q.c.k, pick: k, right }].slice(-500); });
  };
  return (
    <div class="pt">
      <div class="pt-top"><button class="btn ghost" onClick={onExit}><Icon name="back" size={16} /> Clips</button><span class="small muted">{`${score.r}/${score.n} correct`}</span></div>
      <Player clip={q.c} hideTitle />
      <p class="lbl">Which movement is this? Look at the hands, arms, head and posture first, then answer.</p>
      <div class="case-opts">
        {q.opts.map((o, i) => {
          const st = pick ? (o.k === q.c.k ? 'ok' : o.k === pick ? 'no' : '') : '';
          return <button class={`btn ghost case-opt ${st}`} onClick={() => answer(o.k)}><kbd>{i + 1}</kbd>{o.n}</button>;
        })}
      </div>
      {!pick && <button class="btn ghost block" style={{ marginTop: 8 }} onClick={() => answer(null)}>I don't know — show me</button>}
      {pick && (
        <div class="scene-reveal">
          <div class={`sr-head ${pick === q.c.k ? 'ok' : 'no'}`}><span>{pick === q.c.k ? 'Correct' : 'Answer'}</span><b>{q.c.n}</b></div>
          <h4 class="sr-h">What the books say</h4>
          <Cards clip={q.c} />
          <button class="btn primary block" data-primary onClick={next}>Next clip</button>
        </div>
      )}
    </div>
  );
}

async function saveOffline(list, onProg) {
  let ok = 0, fail = 0;
  for (const c of list) {
    try {
      if (await getImg('vid:' + c.k)) { ok++; onProg(ok, fail); continue; }
      const r = await fetch(urlOf(c), { mode: 'cors' });
      if (!r.ok) throw new Error(r.status);
      await putImg('vid:' + c.k, await r.blob()); ok++;
    } catch (e) { fail++; }
    onProg(ok, fail);
  }
  return { ok, fail };
}

// 11.0 clip library: search (names, figures, book cards), favourites, progressive rendering
// (24 tiles per section until expanded), Lucide tiles with favourite toggles. Topics, test,
// section download and A/B comparison are unchanged.
const PAGE = 12;
const norm = (x) => String(x || '').toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ]/g, '');
function clipHay(c) { return norm(`${c.n} ${figName(c)} ${FRAME[c.fr] || ''} ${(c.c || []).map((id) => (CARD[id] || {}).title || '').join(' ')}`); }
export default function Videos() {
  const s = useStore();
  const [topic, setTopic] = useState('all');
  const [open, setOpen] = useState(null);
  const [testing, setTesting] = useState(false);
  const [dl, setDl] = useState(null);
  const [ab, setAb] = useState(null); // null = off, [] = picking
  const [q, setQ] = useState('');
  const [onlyFav, setOnlyFav] = useState(false);
  const [more, setMore] = useState({});
  const fav = s.vidFav || [];
  const toggleFav = (k) => update((st) => { const f = st.vidFav || []; st.vidFav = f.includes(k) ? f.filter((x) => x !== k) : [...f, k]; });
  const topics = [...new Set(CLIPS.map((c) => c.t))].sort((a, b) => TORDER.indexOf(a) - TORDER.indexOf(b));
  const nq = norm(q.trim());
  const shown = CLIPS.filter((c) => (topic === 'all' || c.t === topic) && (!onlyFav || fav.includes(c.k)) && (!nq || clipHay(c).includes(nq)));
  const log = (s.videoTest || {}).log || [];
  if (testing) return <div class="screen"><Header back title="Video test" kicker={topic === 'all' ? 'All regions' : topicOf(topic)[1]} /><Test clips={shown.length ? shown : CLIPS} onExit={() => setTesting(false)} /></div>;
  const download = async () => {
    setDl({ ok: 0, fail: 0, n: shown.length });
    const r = await saveOffline(shown, (ok, fail) => setDl({ ok, fail, n: shown.length }));
    setDl(null);
    toast(r.fail ? `${r.ok} clips saved, ${r.fail} could not be saved (they will stream)` : `${r.ok} clips saved on the device`);
  };
  const secs = (topic === 'all' ? topics : [topic]).map((t) => [t, shown.filter((c) => c.t === t)]).filter(([, l]) => l.length);
  const pick = (c) => { if (!ab) return setOpen(c); const n = ab.includes(c.k) ? ab.filter((x) => x !== c.k) : [...ab, c.k]; if (n.length === 2) { setAb(null); location.hash = `#/videos/ab/${n[0]}/${n[1]}`; } else setAb(n); };
  return (
    <div class="screen photos-screen">
      <Header back title="Clip library" kicker={`${CLIPS.length} clips · ${log.filter((r) => r.right).length}/${log.length} correct`} />
      <p class="small muted">Every body-language movement from the books, acted out. Clips stream from the internet; save a section on the device to use it offline.</p>
      <div class="vl-tools">
        <span class="vl-search"><Icon name="search" size={16} /><input type="search" aria-label="Search clips" placeholder="Search movements, figures or book cards" value={q} onInput={(e) => setQ(e.currentTarget.value)} /></span>
        <button class={`chip ${onlyFav ? 'on' : ''}`} aria-pressed={onlyFav} onClick={() => setOnlyFav(!onlyFav)}><Icon name={onlyFav ? 'starOn' : 'star'} size={14} /> Favourites ({fav.length})</button>
      </div>
      <div class="chip-row" role="group" aria-label="Region">
        <button class={`chip ${topic === 'all' ? 'on' : ''}`} aria-pressed={topic === 'all'} onClick={() => setTopic('all')}>All</button>
        {topics.map((t) => <button class={`chip ${topic === t ? 'on' : ''}`} aria-pressed={topic === t} onClick={() => setTopic(t)}>{topicOf(t)[2]} {topicOf(t)[1]}</button>)}
      </div>
      <div class="vl-actions">
        <button class="btn primary" data-primary disabled={!shown.length} onClick={() => setTesting(true)}><Icon name="play" size={16} /> {`Video test · ${shown.length} clips`}</button>
        <button class="btn ghost" disabled={!!dl || !shown.length} onClick={download}><Icon name="download" size={16} /> {dl ? `Saving… ${dl.ok + dl.fail} / ${dl.n}` : `Save offline (${shown.length} clips, ~${Math.round(shown.length * 0.6)} MB)`}</button>
        <button class={`btn ghost ${ab ? 'on' : ''}`} aria-pressed={!!ab} onClick={() => setAb(ab ? null : [])}><Icon name="columns" size={16} /> {ab ? (ab.length === 0 ? 'A/B: pick the first clip · cancel' : 'A/B: pick the second clip · cancel') : 'Compare two clips (A/B)'}</button>
      </div>
      {!shown.length && <div class="sg-state"><Icon name="search" size={18} /><b>No clips match</b><p>{onlyFav && !fav.length ? 'You have no favourites yet. Use the star on a clip to keep it here.' : 'Try a shorter search or another region.'}</p><div class="row">{q && <button class="btn sm" onClick={() => setQ('')}>Clear search</button>}{onlyFav && <button class="btn sm" onClick={() => setOnlyFav(false)}>Show all clips</button>}</div></div>}
      {secs.map(([t, list]) => {
        const lim = more[t] || nq || onlyFav ? list.length : PAGE;
        return (
          <section class="alb-sec">
            <h3 class="alb-h">{topicOf(t)[1]} <span class="muted small">· {list.length}</span></h3>
            <div class="vid-list">
              {list.slice(0, lim).map((c) => (
                <div class={`vid-tile ${ab && ab.includes(c.k) ? 'ab-sel' : ''}`}>
                  <button class="vt-main" onClick={() => pick(c)}>
                    <span class="vid-play"><Icon name="play" size={16} /></span>
                    <span class="vid-tx"><b>{c.n}</b><small>{figName(c)} · {FRAME[c.fr]} · <span>{`${c.c.length} cards`}</span></small></span>
                  </button>
                  <button class={`vt-fav ${fav.includes(c.k) ? 'on' : ''}`} aria-pressed={fav.includes(c.k)} aria-label={fav.includes(c.k) ? 'Remove from favourites' : 'Add to favourites'} onClick={() => toggleFav(c.k)}><Icon name={fav.includes(c.k) ? 'starOn' : 'star'} size={18} /></button>
                </div>
              ))}
            </div>
            {list.length > lim && <button class="btn ghost sm vl-more" onClick={() => setMore({ ...more, [t]: true })}>{`Show all ${list.length} clips`}</button>}
          </section>
        );
      })}
      {open && <Viewer clip={open} list={shown} onClose={() => setOpen(null)} onGo={setOpen} />}
    </div>
  );
}
export { byK as VIDEO_BY_KEY };
