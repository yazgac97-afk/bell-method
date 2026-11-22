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

export const CARD = Object.fromEntries(CARDS.map((c) => [c.id, c]));
// the 10 Meshy figures used as references on Higgsfield
export const FIG10 = { 1: 'Erkek · lacivert takım', 2: 'Kadın · çiçekli bluz', 3: 'Kadın · kot ceket', 4: 'Erkek · yeşil kazak', 5: 'Kadın · deve tüyü palto', 6: 'Erkek · gri tişört', 7: 'Erkek · açık mavi gömlek', 8: 'Kadın · siyah bomber', 9: 'Erkek · siyah ceket', 10: 'Kadın · yeşil blazer', 11: 'Erkek · tüvit ceket (60\'lar)', 12: 'Kadın · lacivert trençkot (50\'ler)', 13: 'Erkek · beyaz hoodie (20\'ler)', 14: 'Kadın · krem kazak (20\'ler)', 15: 'Erkek · bordo polo (40\'lar)', 16: 'Kadın · kırmızı elbise (30\'lar)', 17: 'Erkek · beyaz gömlek (30\'lar)', 18: 'Kadın · gri takım (40\'lar)', 19: 'Erkek · yelek ve kravat (50\'ler)', 20: 'Kadın · yeşil eşofman (20\'ler)', 21: 'Kadın · siyah elbise (20\'ler)', 22: 'Kadın · bej blazer (40\'lar)', 23: 'Kadın · bordo elbise (40\'lar)', 24: 'Kadın · beyaz bluz ve jean (30\'lar)', 25: 'Kadın · lacivert kazak, gümüş saç (50\'ler)' };
const figName = (c) => FIG10[c.g] || '';
export const FRAME = { full: 'Boy', upper: 'Belden yukarı', face: 'Yakın yüz', seated: 'Oturarak', two: 'İki kişi' };
export const urlOf = (c) => VBASE + c.p + '.mp4';
const TORDER = TOPICS.map((t) => t[0]);
const byK = Object.fromEntries(CLIPS.map((c) => [c.k, c]));

export function useSrc(clip) {
  const [src, setSrc] = useState(null);
  useEffect(() => {
    let u, live = true;
    if (!clip) return;
    getImg('vid:' + clip.k).then((b) => { if (!live) return; if (b) { u = URL.createObjectURL(b); setSrc(u); } else setSrc(urlOf(clip)); }).catch(() => live && setSrc(urlOf(clip)));
    return () => { live = false; u && URL.revokeObjectURL(u); };
  }, [clip && clip.k]);
  return src;
}

export function Player({ clip, hideTitle }) {
  const src = useSrc(clip);
  const v = useRef(null);
  const [rate, setRate] = useState(1);
  const [err, setErr] = useState(false);
  const [paused, setPaused] = useState(false);
  useEffect(() => { setErr(false); }, [clip.k]);
  const play = () => { const el = v.current; if (el) el.play().catch(() => setPaused(true)); };
  useEffect(() => { if (v.current) v.current.playbackRate = rate; }, [rate, src]);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  const step = (d) => { const el = v.current; if (!el) return; el.pause(); el.currentTime = Math.max(0, Math.min(el.duration || 0, el.currentTime + d / 24)); setT(el.currentTime); };
  return (
    <div class="vid-wrap">
      {src && !err ? (
        <div class="vid-box">
          <video ref={v} class="vid" src={src} autoplay loop muted playsInline preload="auto" onError={() => setErr(true)} onPlay={() => setPaused(false)} onPause={() => setPaused(true)} onClick={() => (v.current && v.current.paused ? play() : v.current && v.current.pause())} onLoadedData={() => { if (v.current) { v.current.playbackRate = rate; setDur(v.current.duration || 0); } play(); }} onTimeUpdate={() => v.current && setT(v.current.currentTime)} />
          {paused && <button class="vid-big-play" onClick={play}>▶</button>}
        </div>
      ) : (
        <div class="vid vid-off">{err ? <span class="small">Video açılamadı — internet bağlantısını kontrol et.</span> : <span class="spin" />}</div>
      )}
      <div class="vid-ctl">
        {[0.25, 0.5, 1].map((r) => <button class={`chip ${rate === r ? 'on' : ''}`} onClick={() => setRate(r)}>{r === 1 ? 'Normal' : r === 0.5 ? 'Yavaş' : '¼×'}</button>)}
        <button class="chip" title="Previous frame" onClick={() => step(-1)}>◀ kare</button>
        <button class="chip" title="Play / pause" onClick={() => (v.current && v.current.paused ? play() : v.current && v.current.pause())}>{paused ? '▶' : '❚❚'}</button>
        <button class="chip" title="Next frame" onClick={() => step(1)}>kare ▶</button>
        <button class="chip" onClick={() => { if (v.current) { v.current.currentTime = 0; v.current.play(); } }}>Baştan</button>
        {!hideTitle && <span class="small muted">{figName(clip)} · {FRAME[clip.fr]}</span>}
      </div>
      {dur > 0 && <input type="range" class="vid-scrub" min="0" max={dur} step="0.04" value={t} onInput={(e) => { if (v.current) { v.current.pause(); v.current.currentTime = +e.currentTarget.value; setT(+e.currentTarget.value); } }} />}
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
        {[0.25, 0.5, 1].map((r) => <button class={`chip ${rate === r ? 'on' : ''}`} onClick={() => setRate(r)}>{r === 1 ? 'Normal' : r === 0.5 ? 'Yavaş' : '¼×'}</button>)}
        <button class="chip" title="Previous frame" onClick={() => step(-1)}>◀ kare</button>
        <button class="chip ab-play" onClick={() => (paused ? play() : pause())}>{paused ? '▶ ikisini oynat' : '❚❚'}</button>
        <button class="chip" title="Next frame" onClick={() => step(1)}>kare ▶</button>
        <button class="chip" onClick={() => { seek(0); play(); }}>Baştan</button>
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
      <Header back title="A/B karşılaştırma" kicker="06 · Media player" />
      <ABCompare a={a} b={b} />
      <details class="dossier"><summary>Kitap kartları</summary>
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
  return (
    <div class="alb-view" onClick={onClose}>
      <div class="alb-view-in" onClick={(e) => e.stopPropagation()}>
        <Player clip={clip} />
        <div class="alb-meta">
          <span class="chip">{topicOf(clip.t)[1]}</span>
          <h3>{clip.n}</h3>
          <h4 class="sr-h">Kitaplar ne diyor</h4>
          <Cards clip={clip} />
          <div class="vid-nav">
            <button class="btn ghost" disabled={i <= 0} onClick={() => onGo(list[i - 1])}>← Önceki</button>
            <button class="btn ghost" onClick={onClose}>Kapat</button>
            <button class="btn ghost" disabled={i >= list.length - 1} onClick={() => onGo(list[i + 1])}>Sonraki →</button>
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
      <div class="pt-top"><button class="btn ghost" onClick={onExit}>← Videolar</button><span class="small muted">{score.r}/{score.n} doğru</span></div>
      <Player clip={q.c} hideTitle />
      <p class="lbl">Bu hareket ne? Önce eller, kollar, baş ve duruşa bak, sonra cevapla.</p>
      <div class="case-opts">
        {q.opts.map((o, i) => {
          const st = pick ? (o.k === q.c.k ? 'ok' : o.k === pick ? 'no' : '') : '';
          return <button class={`btn ghost case-opt ${st}`} onClick={() => answer(o.k)}><kbd>{i + 1}</kbd>{o.n}</button>;
        })}
      </div>
      {!pick && <button class="btn ghost block" style={{ marginTop: 8 }} onClick={() => answer(null)}>Bilmiyorum — göster</button>}
      {pick && (
        <div class="scene-reveal">
          <div class={`sr-head ${pick === q.c.k ? 'ok' : 'no'}`}><span>{pick === q.c.k ? 'Doğru' : 'Cevap'}</span><b>{q.c.n}</b></div>
          <h4 class="sr-h">Kitaplar ne diyor</h4>
          <Cards clip={q.c} />
          <button class="btn primary block" data-primary onClick={next}>Sonraki video</button>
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

export default function Videos() {
  const s = useStore();
  const [topic, setTopic] = useState('all');
  const [open, setOpen] = useState(null);
  const [testing, setTesting] = useState(false);
  const [dl, setDl] = useState(null);
  const [ab, setAb] = useState(null); // null = off, [] = picking
  const topics = [...new Set(CLIPS.map((c) => c.t))].sort((a, b) => TORDER.indexOf(a) - TORDER.indexOf(b));
  const shown = CLIPS.filter((c) => topic === 'all' || c.t === topic);
  const log = (s.videoTest || {}).log || [];
  if (testing) return <div class="screen"><Header back title="Video testi" kicker={topic === 'all' ? 'Tüm bölgeler' : topicOf(topic)[1]} /><Test clips={shown} onExit={() => setTesting(false)} /></div>;
  const download = async () => {
    setDl({ ok: 0, fail: 0, n: shown.length });
    const r = await saveOffline(shown, (ok, fail) => setDl({ ok, fail, n: shown.length }));
    setDl(null);
    toast(r.fail ? `${r.ok} video kaydedildi, ${r.fail} tanesi kaydedilemedi (internetten oynatılacak)` : `${r.ok} video cihaza kaydedildi`);
  };
  return (
    <div class="screen photos-screen">
      <Header back title="Videolar" kicker={`${CLIPS.length} video · ${log.filter((r) => r.right).length}/${log.length} doğru`} />
      <p class="small muted">Kitaplardaki her beden dili hareketi, gerçek insan görünümlü oyuncularla. Videolar internetten oynar; istersen bölümü cihaza kaydet.</p>
      <div class="chip-row">
        <button class={`chip ${topic === 'all' ? 'on' : ''}`} onClick={() => setTopic('all')}>Tümü</button>
        {topics.map((t) => <button class={`chip ${topic === t ? 'on' : ''}`} onClick={() => setTopic(t)}>{topicOf(t)[2]} {topicOf(t)[1]}</button>)}
      </div>
      <button class="continue" data-primary onClick={() => setTesting(true)}>
        <span class="c-l"><span class="c-k">Video testi</span><span class="c-t">{topic === 'all' ? 'Tüm bölgeler' : topicOf(topic)[1]} · {shown.length} video</span></span>
        <span class="c-go"><Icon name="chevron" size={22} /></span>
      </button>
      <button class="btn ghost block" disabled={!!dl} onClick={download}>
        {dl ? `Kaydediliyor… ${dl.ok + dl.fail} / ${dl.n}` : `Bu bölümü cihaza kaydet (${shown.length} video, ~${Math.round(shown.length * 0.6)} MB)`}
      </button>
      <button class={`btn ghost block ${ab ? 'on' : ''}`} onClick={() => setAb(ab ? null : [])}>{ab ? `A/B: ${ab.length === 0 ? 'birinci klibi seç' : 'ikinci klibi seç'} · iptal` : 'A/B karşılaştır: iki klibi yan yana oynat'}</button>
      {(topic === 'all' ? topics : [topic]).map((t) => (
        <section class="alb-sec">
          <h3 class="alb-h">{topicOf(t)[1]}</h3>
          <div class="vid-list">
            {CLIPS.filter((c) => c.t === t).map((c) => (
              <button class={`vid-tile ${ab && ab.includes(c.k) ? 'ab-sel' : ''}`} onClick={() => { if (!ab) return setOpen(c); const n = ab.includes(c.k) ? ab.filter((x) => x !== c.k) : [...ab, c.k]; if (n.length === 2) { setAb(null); location.hash = `#/videos/ab/${n[0]}/${n[1]}`; } else setAb(n); }}>
                <span class="vid-play">▶</span>
                <span class="vid-tx"><b>{c.n}</b><small>{figName(c)} · {FRAME[c.fr]} · {c.c.length} kart</small></span>
              </button>
            ))}
          </div>
        </section>
      ))}
      {open && <Viewer clip={open} list={shown} onClose={() => setOpen(null)} onGo={setOpen} />}
    </div>
  );
}
export { byK as VIDEO_BY_KEY };
