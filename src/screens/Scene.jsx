// Scene: a real-looking person (one of the 10 Higgsfield figures) performs a movement from the books.
// You write what you saw and your read, pick the movement, then see what the books say.
// (This replaced the earlier 3D-figure scene; the clips are the same ones as the Videolar screen.)
import { useEffect, useState } from 'preact/hooks';
import { useStore, update } from '../store.js';
import { Header, buzz } from '../components/ui.jsx';
import { sfx } from '../components/fx.js';
import { TOPICS, topicOf, shuffle } from '../okuma.js';
import { CLIPS } from '../videos.js';
import { Player, Cards, FIG10 } from './Videos.jsx';

const PREF = 'bell-scene-prefs2';
const TORDER = TOPICS.map((t) => t[0]);

export default function Scene() {
  const s = useStore();
  const prefs0 = (() => { try { return JSON.parse(localStorage.getItem(PREF) || '{}'); } catch (e) { return {}; } })();
  const [fig, setFig] = useState(prefs0.fig || 'all');
  const [topic, setTopic] = useState(prefs0.topic || 'all');
  const [c, setC] = useState(null);
  const [phase, setPhase] = useState('watch');
  const [obs, setObs] = useState('');
  const [guess, setGuess] = useState('');
  const [opts, setOpts] = useState([]);
  const [pick, setPick] = useState(null);
  const topics = [...new Set(CLIPS.map((x) => x.t))].sort((a, b) => TORDER.indexOf(a) - TORDER.indexOf(b));
  const pool = () => {
    const p = CLIPS.filter((x) => (fig === 'all' || x.g === +fig) && (topic === 'all' || x.t === topic));
    return p.length ? p : CLIPS;
  };
  useEffect(() => { try { localStorage.setItem(PREF, JSON.stringify({ fig, topic })); } catch (e) {} next(); }, [fig, topic]);

  function next() {
    const p = pool();
    const done = new Set(((s.scene || {}).log || []).slice(-30).map((r) => r.g));
    const fresh = p.filter((x) => !done.has(x.k));
    const src = fresh.length ? fresh : p;
    const x = src[Math.floor(Math.random() * src.length)];
    const same = CLIPS.filter((y) => y.k !== x.k && y.t === x.t && y.n !== x.n);
    const other = CLIPS.filter((y) => y.k !== x.k && y.t !== x.t && y.n !== x.n);
    const o = [];
    for (const y of [...shuffle(same).slice(0, 2), ...shuffle(other)]) { if (o.length >= 3) break; if (!o.some((z) => z.n === y.n)) o.push(y); }
    setOpts(shuffle([x, ...o]));
    setC(x); setPhase('watch'); setObs(''); setGuess(''); setPick(null);
  }
  function reveal(k) {
    setPick(k);
    const right = k === c.k;
    buzz(right ? 10 : 45); sfx(right ? 'win' : 'tap');
    update((st) => { st.scene = st.scene || { log: [] }; st.scene.log = [...(st.scene.log || []), { t: new Date().toISOString(), g: c.k, obs, guess, pick: k, right }].slice(-400); });
    setPhase('reveal');
  }
  function selfRate(v) {
    update((st) => { const l = st.scene.log; l[l.length - 1].self = v; });
    next();
  }
  const log = (s.scene || {}).log || [];
  const right = log.filter((r) => r.right).length;

  return (
    <div class="screen scene-screen">
      <Header back kicker={`${CLIPS.length} movements · real people · ${right}/${log.length} correct`} title="Scene" />
      <div class="scene-top">
        <select class="scene-part" value={fig} onChange={(e) => setFig(e.currentTarget.value)} aria-label="Actor">
          <option value="all">All actors</option>
          {Object.entries(FIG10).map(([k, l]) => <option value={k}>{k}. {l}</option>)}
        </select>
        <select class="scene-part" value={topic} onChange={(e) => setTopic(e.currentTarget.value)} aria-label="Region">
          <option value="all">All regions</option>
          {topics.map((t) => <option value={t}>{topicOf(t)[1]}</option>)}
        </select>
      </div>
      {c && <Player clip={c} hideTitle />}
      {c && <p class="small muted" style={{ margin: '0 4px 12px' }}>{FIG10[c.g]} · <span>tap the video to pause or play; use “Slow” for slow motion.</span></p>}

      {c && phase !== 'reveal' && (
        <div class="scene-form">
          <label class="lbl">What did you see? (observation only)</label>
          <textarea rows={2} value={obs} placeholder="e.g. the right hand rises to the face, the index finger briefly touches the nose…" onInput={(e) => setObs(e.currentTarget.value)} />
          <label class="lbl">Your interpretation: what could it mean, what else could explain it?</label>
          <textarea rows={2} value={guess} placeholder="Assumptions, alternatives, then what you would check…" onInput={(e) => setGuess(e.currentTarget.value)} />
          <label class="lbl">Hangi hareketti?</label>
          <div class="case-opts">
            {opts.map((o, i) => <button class="btn ghost case-opt" onClick={() => reveal(o.k)}><kbd>{i + 1}</kbd>{o.n}</button>)}
          </div>
          <button class="btn ghost block" style={{ marginTop: 8 }} onClick={() => reveal(null)}>I don't know — show me</button>
        </div>
      )}

      {c && phase === 'reveal' && (
        <div class="scene-reveal">
          <div class={`sr-head ${pick === c.k ? 'ok' : 'no'}`}>
            <span>{pick === c.k ? 'Correct' : pick ? 'Not quite' : 'Answer'}</span>
            <b>{c.n}</b>
          </div>
          {(obs || guess) && (
            <div class="sr-mine">
              {obs && <p><b>What you saw:</b> {obs}</p>}
              {guess && <p><b>Your interpretation:</b> {guess}</p>}
            </div>
          )}
          <h4 class="sr-h">What the books say</h4>
          <Cards clip={c} />
          <label class="lbl">How close was your interpretation?</label>
          <div class="btn-row three">
            <button class="btn ghost" onClick={() => selfRate(0)}>Missed it</button>
            <button class="btn ghost" onClick={() => selfRate(1)}>Partly</button>
            <button class="btn primary" data-primary onClick={() => selfRate(2)}>Spot on</button>
          </div>
        </div>
      )}
    </div>
  );
}
