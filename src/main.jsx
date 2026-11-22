import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import './fonts.css';
import './style.css';
import Home from './screens/Home.jsx';
import Week from './screens/Week.jsx';
import Day from './screens/Day.jsx';
import Painting from './screens/Painting.jsx';
import People from './screens/People.jsx';
import Predict from './screens/Predict.jsx';
import Review from './screens/Review.jsx';
import Logs from './screens/Logs.jsx';
import Stats from './screens/Stats.jsx';
import { Guide, Settings } from './screens/More.jsx';
import { Icon, go, useToastHost, Toast } from './components/ui.jsx';
import Lexicon from './components/Lexicon.jsx';
import Gym, { workoutFor, DRILLS } from './screens/Gym.jsx';
import Trophies from './screens/Trophies.jsx';
import Okuma from './screens/Okuma.jsx';
import Scene from './screens/Scene.jsx';
import AiRead from './screens/AiRead.jsx';
import Hughes from './screens/Hughes.jsx';
import Pandora from './screens/Pandora.jsx';
import Ekman from './screens/Ekman.jsx';
import { Pease, Etkili, Nlp, AskAll } from './screens/BookModules.jsx';
import Board from './screens/Board.jsx';
import Photos from './screens/Photos.jsx';
import Videos, { ABScreen } from './screens/Videos.jsx';
import Lab from './screens/Lab.jsx';
import Gaze from './screens/Gaze.jsx';
import CommandCenter, { TrainPage } from './screens/Command.jsx';
import Bayes from './screens/Bayes.jsx';
import Calib from './screens/Calib.jsx';
import Studio from './screens/Studio.jsx';
import Analytics from './screens/Analytics.jsx';
import Mentor from './screens/Mentor.jsx';
import { Field, Journal, QuickSheet } from './screens/Field.jsx';
import { KeySettings } from './screens/More.jsx';
import { SECTIONS, applyTone } from './nav9.js';
import { currentPosition } from './screens/Home.jsx';
import { syncProgress } from './game.js';
import { sfx, confetti } from './components/fx.js';
import { Palette, Help, handleKey } from './components/Palette.jsx';
import { useStore } from './store.js';
import { xpBreakdown, rankOf } from './extras.js';
import { toast } from './components/ui.jsx';

function parse() {
  const h = (location.hash || '#/').slice(1);
  return h.split('/').filter(Boolean);
}

function Route({ parts }) {
  const [a, b, c, d] = parts;
  const num = (x) => parseInt(x, 10) || 1;
  if (!a) return <CommandCenter />;
  if (a === 'today') return <Home />;
  if (a === 'train') return <TrainPage />;
  if (a === 'bayes') return <Bayes a={b} />;
  if (a === 'calib') return <Calib a={b} />;
  if (a === 'studio') return <Studio a={b} />;
  if (a === 'analytics') return <Analytics />;
  if (a === 'mentor') return <Mentor />;
  if (a === 'field') return <Field a={b} />;
  if (a === 'journal') return <Journal />;
  if (a === 'settings' && b === 'keys') return <KeySettings />;
  if (a === 'week') return <Week />;
  if (a === 'day') return <Day week={num(b)} n={num(c)} />;
  if (a === 'drill') {
    const p = { week: num(c), n: num(d) };
    if (b === 'painting') return <Painting {...p} />;
    if (b === 'people') return <People {...p} />;
    if (b === 'predict') return <Predict {...p} />;
    if (b === 'review') return <Review {...p} />;
  }
  if (a === 'gym') return <Gym drill={b} workout={c} />;
  if (a === 'logs') return <Logs tab={b} />;
  if (a === 'stats') return <Stats />;
  if (a === 'trophies') return <Trophies />;
  if (a === 'okuma') return <Okuma a={b} b={c} c={d} />;
  if (a === 'scene') return <Scene />;
  if (a === 'ai') return <AiRead />;
  if (a === '6mx') return <Hughes />;
  if (a === 'pandora') return <Pandora />;
  if (a === 'ekman') return <Ekman />;
  if (a === 'pease') return <Pease />;
  if (a === 'etkili') return <Etkili />;
  if (a === 'nlp') return <Nlp />;
  if (a === 'sor') return <AskAll />;
  if (a === 'board') return <Board />;
  if (a === 'photos') return <Photos />;
  if (a === 'videos' && b === 'ab') return <ABScreen k1={c} k2={d} />;
  if (a === 'videos') return <Videos />;
  if (a === 'lab') return <Lab a={b} b={c} />;
  if (a === 'bakis') return <Gaze a={b} />;
  if (a === 'guide') return <Guide />;
  if (a === 'settings') return <Settings />;
  return <Home />;
}

const NAV = [
  ['', 'home', 'Center'],
  ['train', 'calendar', 'Training'],
  ['gym', 'gym', 'Gym'],
  ['okuma', 'eye', 'People'],
  ['bayes', 'target', 'Bayes'],
  ['calib', 'list', 'Predict'],
];

const SIDE = [
  ['Saha', [['bakis', 'Bakış: etkileniyor mu?'], ['lab/test', 'Canlı okuma'], ['lab/cases', 'Vaka dosyaları'], ['lab/review', 'Akıllı tekrar'], ['lab/tree', 'Yetenek ağacı'], ['lab/stats', 'Analitik']]],
  ['Kitaplar', [['sor', 'AI’ye sor (tüm kitaplar)'], ['pease', 'Pease · Beden Dili'], ['etkili', 'Etkili Beden Dili'], ['6mx', 'Chase Hughes · 6MX'], ['ekman', 'Ekman · Yüz ve duygu'], ['pandora', "Pandora's Box"], ['nlp', 'NLP göz hareketleri']]],
  ['Arşiv', [['videos', 'Klip arşivi'], ['scene', 'Sahne'], ['ai', 'AI okuma'], ['photos', 'Fotoğraf albümü'], ['board', 'Photo board']]],
  ['Sistem', [['stats', 'Stats'], ['trophies', 'Trophies'], ['guide', 'Guide'], ['settings', 'Settings']]],
];

function applyTheme(pref) {
  let t = pref || 'dark';
  if (t === 'system') t = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', t);
  const m = document.querySelector('meta[name=theme-color]');
  if (m) m.setAttribute('content', t === 'light' ? '#f4f0e7' : '#0a0b0e');
}

function App() {
  const [parts, setParts] = useState(parse());
  const msg = useToastHost();
  const st = useStore();
  const [pal, setPal] = useState(false);
  const [help, setHelp] = useState(false);
  const rankI = rankOf(xpBreakdown(st).total).i;
  useEffect(() => {
    const msgs = syncProgress(st, currentPosition(st), workoutFor(new Date().toISOString().slice(0, 10)), DRILLS);
    if (!msgs.length) return;
    if (msgs.length > 3) msgs.splice(2, msgs.length, `…and ${msgs.length - 2} more — see Trophies`);
    // let the game's own result sound play first
    setTimeout(() => { sfx('fanfare'); confetti(120); }, 1300);
    msgs.forEach((m, i) => setTimeout(() => toast(m), 1300 + i * 2000));
  }, [st]);
  useEffect(() => {
    let prev = null;
    try { prev = localStorage.getItem('bell-rank'); } catch (e) {}
    if (prev != null && rankI > +prev) setTimeout(() => { toast(`🎖️ Promoted: ${rankOf(xpBreakdown(st).total).name}!`); confetti(160); sfx('fanfare'); }, 900);
    try { localStorage.setItem('bell-rank', String(rankI)); } catch (e) {}
  }, [rankI]);
  const tone = st.settings.tone || (st.settings.theme === 'light' ? 'light' : st.settings.theme === 'system' ? 'system' : 'midnight');
  useEffect(() => {
    applyTone(tone);
    if (tone !== 'system' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const on = () => applyTone('system');
    mq.addEventListener && mq.addEventListener('change', on);
    return () => mq.removeEventListener && mq.removeEventListener('change', on);
  }, [tone]);
  const [quick, setQuick] = useState(null);
  const [openS, setOpenS] = useState(() => { try { return JSON.parse(localStorage.getItem('bell-side-open') || '[]'); } catch (e) { return []; } });
  const toggleSec = (id) => { const n = openS.includes(id) ? openS.filter((x) => x !== id) : [...openS, id]; setOpenS(n); try { localStorage.setItem('bell-side-open', JSON.stringify(n)); } catch (e) {} };
  useEffect(() => { const on = (e) => setQuick(e.detail || 'field'); window.addEventListener('bm:quick', on); return () => window.removeEventListener('bm:quick', on); }, []);
  useEffect(() => {
    const onKey = (e) => handleKey(e, {
      openPalette: () => setPal(true),
      openHelp: () => setHelp(true),
      closeAll: () => { setPal(false); setHelp(false); setQuick(null); },
      anyOpen: () => pal || help || !!quick,
    });
    const op = () => setPal(true), oh = () => setHelp(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener('bm:palette', op);
    window.addEventListener('bm:help', oh);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('bm:palette', op); window.removeEventListener('bm:help', oh); };
  }, [pal, help, quick]);
  useEffect(() => {
    const on = () => {
      setParts(parse());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const top = parts[0] || '';
  useEffect(() => {
    document.body.dataset.route = parts.slice(0, 2).join('-') || 'home';
  }, [parts.join('/')]);
  useEffect(() => {
    // hide floating things while scrolling down; show again on scroll up
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY, dy = y - last;
      if (Math.abs(dy) > 6) { document.body.classList.toggle('scroll-down', dy > 0 && y > 120); last = y; }
    };
    // edge swipe back (mobile)
    let sx = null, sy = 0;
    const ts = (e) => { const t = e.touches[0]; sx = t.clientX < 24 ? t.clientX : null; sy = t.clientY; };
    const te = (e) => {
      if (sx == null) return;
      const t = e.changedTouches[0];
      if (t.clientX - sx > 80 && Math.abs(t.clientY - sy) < 60 && location.hash.replace('#', '').split('/').filter(Boolean).length > 1) history.back();
      sx = null;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('touchstart', ts, { passive: true });
    window.addEventListener('touchend', te, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('touchstart', ts); window.removeEventListener('touchend', te); };
  }, []);
  const showNav = ['', 'today', 'train', 'week', 'logs', 'stats', 'guide', 'bayes', 'calib', 'field', 'journal'].includes(top) && !parts[1] || (top === 'lab' && !parts[1]) || (top === 'gym' && !parts[1]) || (top === 'okuma' && !parts[1]);
  useEffect(() => { document.body.classList.toggle('has-nav', showNav); }, [showNav]);
  return (
    <>
      <main key={parts.join('/')}>
        <Route parts={parts} />
      </main>
      <nav class={`tabbar ${showNav ? '' : 'nav-hide'}`}>
        <div class="side-brand"><span class="sb-seal">SG</span><span><b>Sherlock Gym</b><small>Bell Method · saha defteri</small></span></div>
        {NAV.map(([k, ic, l]) => (
          <button class={top === k ? 'on' : ''} onClick={() => go('/' + k)}>
            <Icon name={ic} size={21} />
            <span>{l}</span>
          </button>
        ))}
        <div class="side-more">
          {SECTIONS.map((sec) => {
            const here = sec.items.some(([k]) => parts.join('/') === k || (k && top === k.split('/')[0] && sec.items.length === 1));
            const closed = !openS.includes(sec.id) && !here;
            return (
              <>
                <div class={`side-h side-sec ${closed ? 'shut' : ''}`} onClick={() => (sec.items.length > 1 ? toggleSec(sec.id) : go(sec.path))}><span class="num">{sec.n}</span>{sec.name}</div>
                {!closed && sec.items.length > 1 && sec.items.map(([k, l]) => (
                  <button class={parts.join('/') === k ? 'on' : ''} onClick={() => go('/' + k)}><span>{l}</span></button>
                ))}
              </>
            );
          })}
          <button onClick={() => window.dispatchEvent(new Event('bm:palette'))}><span>Quick actions</span><kbd>Ctrl K</kbd></button>
        </div>
      </nav>
      <Lexicon />
      {pal && <Palette onClose={() => setPal(false)} />}
      {help && <Help onClose={() => setHelp(false)} />}
      {quick && <QuickSheet kind={quick} onClose={() => setQuick(null)} />}
      <Toast msg={msg} />
    </>
  );
}

import { startI18n } from './i18n.js';
import { getState } from './store.js';
render(<App />, document.getElementById('app'));
startI18n((getState().settings || {}).lang || 'en');
