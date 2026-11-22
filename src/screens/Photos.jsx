// Photo album + photo test: every movement from the books as a still photo of a real-looking person.
// The photos are frames taken from the Higgsfield video clips (the same 10 figures as the Videolar
// screen), frozen at the peak of the gesture. Tap a photo to see the whole clip and what the books say.
import { useEffect, useState } from 'preact/hooks';
import { useStore, update } from '../store.js';
import { Header, Icon, buzz } from '../components/ui.jsx';
import { sfx } from '../components/fx.js';
import { TOPICS, topicOf, shuffle } from '../okuma.js';
import { CLIPS } from '../videos.js';
import { Player, Cards, Still, FIG10, FRAME } from './Videos.jsx';

const TORDER = TOPICS.map((t) => t[0]);

function Viewer({ clip, list, onClose, onGo }) {
  const i = list.findIndex((c) => c.k === clip.k);
  const [video, setVideo] = useState(false);
  useEffect(() => setVideo(false), [clip.k]);
  return (
    <div class="alb-view" onClick={onClose}>
      <div class="alb-view-in" onClick={(e) => e.stopPropagation()}>
        <div class="alb-big">{video ? <Player clip={clip} /> : <Still clip={clip} eager />}</div>
        <div class="alb-meta">
          <span class="chip">{topicOf(clip.t)[1]}</span> <span class="chip">{FIG10[clip.g]}</span> <span class="chip">{FRAME[clip.fr]}</span>
          <h3>{clip.n}</h3>
          {!video && <button class="btn ghost block" onClick={() => setVideo(true)}>▶ Hareketi videoda izle</button>}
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
  const [video, setVideo] = useState(false);
  const [score, setScore] = useState({ n: 0, r: 0 });
  const next = () => {
    const c = clips[Math.floor(Math.random() * clips.length)];
    const same = CLIPS.filter((x) => x.k !== c.k && x.t === c.t && x.n !== c.n);
    const other = CLIPS.filter((x) => x.k !== c.k && x.t !== c.t && x.n !== c.n);
    const opts = [];
    for (const x of [...shuffle(same).slice(0, 2), ...shuffle(other)]) { if (opts.length >= 3) break; if (!opts.some((o) => o.n === x.n)) opts.push(x); }
    setQ({ c, opts: shuffle([c, ...opts]) }); setPick(null); setVideo(false);
  };
  useEffect(next, []);
  if (!q) return null;
  const answer = (k) => {
    if (pick) return;
    const right = k === q.c.k; setPick(k || 'none');
    buzz(right ? 10 : 45); sfx(right ? 'win' : 'tap');
    setScore((s) => ({ n: s.n + 1, r: s.r + (right ? 1 : 0) }));
    update((st) => { st.photoTest = st.photoTest || { log: [] }; st.photoTest.log = [...st.photoTest.log, { t: new Date().toISOString(), k: q.c.k, pick: k, right }].slice(-500); });
  };
  return (
    <div class="pt">
      <div class="pt-top"><button class="btn ghost" onClick={onExit}>← Albüm</button><span class="small muted">{score.r}/{score.n} doğru</span></div>
      {video ? <Player clip={q.c} hideTitle /> : <div class="pt-photo"><Still clip={q.c} eager /></div>}
      <p class="lbl">Bu fotoğraftaki hareket ne? Önce eller, kollar, baş ve duruşa bak, sonra cevapla.</p>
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
          {!video && <button class="btn ghost block" onClick={() => setVideo(true)}>▶ Hareketi videoda izle</button>}
          <h4 class="sr-h">Kitaplar ne diyor</h4>
          <Cards clip={q.c} />
          <button class="btn primary block" data-primary onClick={next}>Sonraki fotoğraf</button>
        </div>
      )}
    </div>
  );
}

export default function Photos() {
  const s = useStore();
  const [topic, setTopic] = useState('all');
  const [fig, setFig] = useState('all');
  const [open, setOpen] = useState(null);
  const [testing, setTesting] = useState(false);
  const topics = [...new Set(CLIPS.map((c) => c.t))].sort((a, b) => TORDER.indexOf(a) - TORDER.indexOf(b));
  const shown = CLIPS.filter((c) => (topic === 'all' || c.t === topic) && (fig === 'all' || c.g === +fig));
  const log = (s.photoTest || {}).log || [];
  const scope = topic === 'all' ? 'Tüm bölgeler' : topicOf(topic)[1];
  if (testing && shown.length) return <div class="screen"><Header back title="Fotoğraf testi" kicker={scope} /><Test clips={shown} onExit={() => setTesting(false)} /></div>;
  const ordered = (t) => shown.filter((c) => c.t === t);
  const flat = (topic === 'all' ? topics : [topic]).flatMap(ordered);
  return (
    <div class="screen photos-screen">
      <Header back title="Fotoğraf albümü" kicker={`${CLIPS.length} fotoğraf · ${log.filter((r) => r.right).length}/${log.length} doğru`} />
      <p class="small muted">Kitaplardaki her hareket, 10 figüranımızın videolarından alınmış gerçek insan fotoğraflarıyla. Fotoğrafa dokun: hareketin videosu ve kitapların açıklaması açılır.</p>
      <div class="scene-top">
        <select class="scene-part" value={fig} onChange={(e) => setFig(e.currentTarget.value)} aria-label="Figüran">
          <option value="all">Tüm figüranlar</option>
          {Object.entries(FIG10).map(([k, l]) => <option value={k}>{k}. {l}</option>)}
        </select>
      </div>
      <div class="chip-row">
        <button class={`chip ${topic === 'all' ? 'on' : ''}`} onClick={() => setTopic('all')}>Tümü</button>
        {topics.map((t) => <button class={`chip ${topic === t ? 'on' : ''}`} onClick={() => setTopic(t)}>{topicOf(t)[2]} {topicOf(t)[1]}</button>)}
      </div>
      <button class="continue" data-primary disabled={!shown.length} onClick={() => setTesting(true)}>
        <span class="c-l"><span class="c-k">Fotoğraf testi</span><span class="c-t">{scope} · {shown.length} fotoğraf</span></span>
        <span class="c-go"><Icon name="chevron" size={22} /></span>
      </button>
      {!shown.length && <p class="small muted">Bu figüranla bu bölümde fotoğraf yok.</p>}
      {(topic === 'all' ? topics : [topic]).filter((t) => ordered(t).length).map((t) => (
        <section class="alb-sec">
          <h3 class="alb-h">{topicOf(t)[2]} {topicOf(t)[1]}</h3>
          <div class="alb-grid">
            {ordered(t).map((c) => (
              <button class="alb-tile" onClick={() => setOpen(c)}>
                <Still clip={c} />
                <span class="alb-cap">{c.n}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
      {open && <Viewer clip={open} list={flat} onClose={() => setOpen(null)} onGo={setOpen} />}
    </div>
  );
}
