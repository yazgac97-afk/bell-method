import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import './fonts.css';
import './style.css';
import './ds10.css';
import './ds11-tokens.css';
import './ds11.css';
import './katex-lite.css';
import { setLang } from './i18n.js';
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
import Obs from './screens/Obs.jsx';
import CommandCenter, { TrainPage } from './screens/Command.jsx';
import Today from './screens/Today.jsx';
import Bayes from './screens/Bayes.jsx';
import Calib from './screens/Calib.jsx';
import Studio from './screens/Studio.jsx';
import Analytics from './screens/Analytics.jsx';
import Mentor from './screens/Mentor.jsx';
import { Field, Journal, QuickSheet } from './screens/Field.jsx';
import { KeySettings } from './screens/More.jsx';
import { applyAppearance } from './prefs11.js';
import Help11 from './screens/Help11.jsx';
import Settings11 from './screens/Settings11.jsx';
import Onboarding from './screens/Onboarding.jsx';
import Review10 from './screens/Review10.jsx';
import { SideNav, SideResize, TopBar, SubNav, BottomNav, PageStrip, ContextPanel, trackHistory } from './components/Shell11.jsx';
import { pushRecent } from './nav10.js';
import { currentPosition } from './screens/Home.jsx';
import { syncProgress } from './game.js';
import { setTopicLang } from './okuma.js';
import { getLang } from './i18n.js';
setTopicLang(getLang);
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
  if (!a) return <Today />;
  if (a === 'cc') return <CommandCenter />;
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
  if (a === 'obs') return <Obs a={b} />;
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
  if (a === 'help') return <Help11 />;
  if (a === 'review') return <Review10 />;
  if (a === 'settings') return <Settings11 />;
  return <Home />;
}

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
  const lang = (st.settings || {}).lang === 'tr' ? 'tr' : 'en';
  setLang(lang); // render-time i18n: must be set before children are created
  const [pal, setPal] = useState(false);
  const [help, setHelp] = useState(false);
  const rankI = rankOf(xpBreakdown(st).total).i;
  useEffect(() => {
    const msgs = syncProgress(st, currentPosition(st), workoutFor(new Date().toISOString().slice(0, 10)), DRILLS);
    if (!msgs.length) return;
    if ((st.settings.gamify || {}).toasts === false) return; // rewards are still recorded; Trophies lists them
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
  const ap = st.settings;
  const apKey = [ap.tone, ap.theme, ap.accent, ap.density, ap.textScale, ap.lineHeight, ap.readWidth, ap.uiFont, ap.readFont, ap.motion].join('|');
  useEffect(() => {
    applyAppearance(ap);
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const on = () => applyAppearance(getState().settings);
    mq.addEventListener && mq.addEventListener('change', on);
    return () => mq.removeEventListener && mq.removeEventListener('change', on);
  }, [apKey]);
  const [ctx, setCtxRaw] = useState(() => { try { return JSON.parse(localStorage.getItem('sg-ui11') || '{}').ctx === true && window.innerWidth >= 1200; } catch (e) { return false; } });
  const setCtx = (v) => { setCtxRaw(v); try { const o = JSON.parse(localStorage.getItem('sg-ui11') || '{}'); o.ctx = v; localStorage.setItem('sg-ui11', JSON.stringify(o)); } catch (e) {} };
  useEffect(() => {
    const k = (e) => {
      const tg = e.target; const typing = tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable);
      if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'i' || e.key === 'I') { e.preventDefault(); setCtx(!ctx); }
      if (e.key === 'Escape' && ctx && window.innerWidth < 1200) setCtx(false);
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [ctx]);
  const [quick, setQuick] = useState(null);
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
      trackHistory();
      const p = parse();
      pushRecent(p.join('/'));
      setParts(p);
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
  useEffect(() => {
    document.body.classList.add('has-bottom');
    try { if (localStorage.getItem('sg-side-collapsed') === '1') document.body.classList.add('side-collapsed'); } catch (e) {}
    // folded phone: hide the bottom bar while the soft keyboard is up
    const vv = window.visualViewport;
    if (!vv) return;
    const on = () => document.body.classList.toggle('kb-open', vv.height < window.innerHeight * 0.72);
    vv.addEventListener('resize', on);
    return () => vv.removeEventListener('resize', on);
  }, []);
  return (
    <>
      <a class="skip-link" href="#sg-content" onClick={(e) => { e.preventDefault(); const m = document.getElementById('sg-content'); if (m) { m.setAttribute('tabindex', '-1'); m.focus(); } }}>Skip to content</a>
      <SideNav parts={parts} />
      <SideResize />
      <main key={parts.join('/')} id="main">
        <TopBar parts={parts} lang={lang} ctx={ctx} setCtx={setCtx} />
        <SubNav parts={parts} />
        <PageStrip parts={parts} openCtx={() => setCtx(true)} />
        <div id="sg-content"><Route parts={parts} /></div>
      </main>
      <ContextPanel parts={parts} open={ctx} onClose={() => setCtx(false)} />
      <BottomNav parts={parts} />
      <button class="btn sm ghost sg-focus-exit" onClick={() => document.body.classList.remove('focus-mode')}>Exit focus (Esc)</button>
      <Lexicon />
      {pal && <Palette onClose={() => setPal(false)} />}
      {help && <Help onClose={() => setHelp(false)} />}
      {quick && <QuickSheet kind={quick} onClose={() => setQuick(null)} />}
      <Onboarding />
      <Toast msg={msg} />
    </>
  );
}

import { getState } from './store.js';
setLang((getState().settings || {}).lang || 'en');
// lifecycle: if Android killed the app in the background, reopen on the screen the user was on
try {
  const last = JSON.parse(localStorage.getItem('sg-last-route') || 'null');
  if (last && (!location.hash || location.hash === '#/') && last.h && last.h !== '#/' && Date.now() - last.t < 6 * 3600e3) location.replace(last.h);
} catch (e) {}
window.addEventListener('hashchange', () => { try { localStorage.setItem('sg-last-route', JSON.stringify({ h: location.hash, t: Date.now() })); } catch (e) {} });
const splash = document.getElementById('sg-splash');
if (splash) splash.remove(); // static splash shown until the app script runs
render(<App />, document.getElementById('app'));
