// Photo album + photo test: every movement from the books as a still photo of a real-looking person.
// The photos are frames taken from the Higgsfield video clips (the same 10 figures as the Videolar
// screen), frozen at the peak of the gesture. Tap a photo to see the whole clip and what the books say.
import { useEffect, useRef, useState } from 'preact/hooks';
import { ZoomBox, useViewerKeys } from '../components/MediaView.jsx';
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
  const zref = useRef(null);
  useEffect(() => setVideo(false), [clip.k]);
  const prev = () => i > 0 && onGo(list[i - 1]), next = () => i < list.length - 1 && onGo(list[i + 1]);
  useViewerKeys({ prev, next, close: onClose, zoom: video ? null : (d) => zref.current && zref.current(d) });
  return (
    <div class="alb-view" role="dialog" aria-modal="true" aria-label={clip.n} onClick={onClose}>
      <div class="alb-view-in" onClick={(e) => e.stopPropagation()}>
        <div class="alb-big">{video ? <Player clip={clip} /> : <ZoomBox resetKey={clip.k} zref={zref}><Still clip={clip} eager /></ZoomBox>}</div>
        <div class="alb-meta">
          <div class="alb-count small muted">{`${i + 1} / ${list.length}`} · <span>← → · Esc</span></div>
          <span class="chip">{topicOf(clip.t)[1]}</span> <span class="chip">{FIG10[clip.g]}</span> <span class="chip">{FRAME[clip.fr]}</span>
          <h3>{clip.n}</h3>
          {!video ? <button class="btn ghost block" onClick={() => setVideo(true)}><Icon name="play" size={16} /> Watch the movement on video</button> : <button class="btn ghost block" onClick={() => setVideo(false)}><Icon name="image" size={16} /> Back to the photo</button>}
          <h4 class="sr-h">What the books say</h4>
          <Cards clip={clip} />
          <div class="vid-nav">
            <button class="btn ghost" disabled={i <= 0} onClick={prev}><Icon name="left" size={16} /> Previous</button>
            <button class="btn ghost" onClick={onClose}>Close</button>
            <button class="btn ghost" disabled={i >= list.length - 1} onClick={next}>Next <Icon name="chevron" size={16} /></button>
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
      <div class="pt-top"><button class="btn ghost" onClick={onExit}><Icon name="back" size={16} /> Album</button><span class="small muted">{`${score.r}/${score.n} correct`}</span></div>
      {video ? <Player clip={q.c} hideTitle /> : <div class="pt-photo"><Still clip={q.c} eager /></div>}
      <p class="lbl">Which movement is in this photo? Look at the hands, arms, head and posture first, then answer.</p>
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
          {!video && <button class="btn ghost block" onClick={() => setVideo(true)}><Icon name="play" size={16} /> Watch the movement on video</button>}
          <h4 class="sr-h">What the books say</h4>
          <Cards clip={q.c} />
          <button class="btn primary block" data-primary onClick={next}>Next photo</button>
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
  const [more, setMore] = useState({});
  const topics = [...new Set(CLIPS.map((c) => c.t))].sort((a, b) => TORDER.indexOf(a) - TORDER.indexOf(b));
  const shown = CLIPS.filter((c) => (topic === 'all' || c.t === topic) && (fig === 'all' || c.g === +fig));
  const log = (s.photoTest || {}).log || [];
  const scope = topic === 'all' ? 'All regions' : topicOf(topic)[1];
  if (testing && shown.length) return <div class="screen"><Header back title="Photo test" kicker={scope} /><Test clips={shown} onExit={() => setTesting(false)} /></div>;
  const ordered = (t) => shown.filter((c) => c.t === t);
  const flat = (topic === 'all' ? topics : [topic]).flatMap(ordered);
  return (
    <div class="screen photos-screen">
      <Header back title="Photo album" kicker={`${CLIPS.length} photos · ${log.filter((r) => r.right).length}/${log.length} correct`} />
      <p class="small muted">Every movement from the books as a photo of a real-looking person, taken from the clips. Tap a photo to open the clip and what the books say; zoom in to study details.</p>
      <div class="scene-top">
        <select class="scene-part" value={fig} onChange={(e) => setFig(e.currentTarget.value)} aria-label="Actor">
          <option value="all">All actors</option>
          {Object.entries(FIG10).map(([k, l]) => <option value={k}>{k}. {l}</option>)}
        </select>
      </div>
      <div class="chip-row">
        <button class={`chip ${topic === 'all' ? 'on' : ''}`} onClick={() => setTopic('all')}>All</button>
        {topics.map((t) => <button class={`chip ${topic === t ? 'on' : ''}`} onClick={() => setTopic(t)}>{topicOf(t)[2]} {topicOf(t)[1]}</button>)}
      </div>
      <button class="continue" data-primary disabled={!shown.length} onClick={() => setTesting(true)}>
        <span class="c-l"><span class="c-k">Photo test</span><span class="c-t">{scope} · <span>{`${shown.length} photos`}</span></span></span>
        <span class="c-go"><Icon name="chevron" size={22} /></span>
      </button>
      {!shown.length && <div class="sg-state"><Icon name="images" size={18} /><p>No photos of this actor in this region.</p><div class="row"><button class="btn sm" onClick={() => { setFig('all'); setTopic('all'); }}>Show all photos</button></div></div>}
      {(topic === 'all' ? topics : [topic]).filter((t) => ordered(t).length).map((t) => (
        <section class="alb-sec">
          <h3 class="alb-h">{topicOf(t)[2]} {topicOf(t)[1]}</h3>
          <div class="alb-grid">
            {ordered(t).slice(0, more[t] || topic !== 'all' ? undefined : 24).map((c) => (
              <button class="alb-tile" onClick={() => setOpen(c)}>
                <Still clip={c} />
                <span class="alb-cap">{c.n}</span>
              </button>
            ))}
          </div>
          {topic === 'all' && !more[t] && ordered(t).length > 24 && <button class="btn ghost sm vl-more" onClick={() => setMore({ ...more, [t]: true })}>{`Show all ${ordered(t).length} photos`}</button>}
        </section>
      ))}
      {open && <Viewer clip={open} list={flat} onClose={() => setOpen(null)} onGo={setOpen} />}
    </div>
  );
}
