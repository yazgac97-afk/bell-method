// 10.0 application shell: collapsible sidebar (desktop / unfolded), top bar with
// history, breadcrumb, global search, favourite and language; section sub-navigation;
// bottom navigation + "More" sheet on the folded phone.
import { useEffect, useState } from 'preact/hooks';
import { Icon, go } from './ui.jsx';
import { DESTS, BOTTOM, destOf, subOf, navState, toggleFav, labelOf } from '../nav10.js';
import { update } from '../store.js';

// ---- in-app history stack (for back/forward enabled states) ----
const H = { stack: [location.hash || '#/'], i: 0 };
export function trackHistory() {
  const h = location.hash || '#/';
  if (H.stack[H.i] === h) return;
  if (H.stack[H.i - 1] === h) H.i--;
  else if (H.stack[H.i + 1] === h) H.i++;
  else { H.stack = H.stack.slice(0, H.i + 1); H.stack.push(h); H.i = H.stack.length - 1; if (H.stack.length > 60) { H.stack.shift(); H.i--; } }
}

function useNavState() {
  const [s, set] = useState(navState());
  useEffect(() => { const on = () => set(navState()); window.addEventListener('sg-nav', on); window.addEventListener('hashchange', on); return () => { window.removeEventListener('sg-nav', on); window.removeEventListener('hashchange', on); }; }, []);
  return s;
}

export function SideNav({ parts }) {
  const cur = destOf(parts);
  const ns = useNavState();
  const collapsed = typeof document !== 'undefined' && document.body.classList.contains('side-collapsed');
  const [, force] = useState(0);
  const toggle = () => {
    const w = window.innerWidth;
    if (w < 1024) { document.body.classList.toggle('side-pinned'); }
    else {
      const c = document.body.classList.toggle('side-collapsed');
      try { localStorage.setItem('sg-side-collapsed', c ? '1' : '0'); } catch (e) {}
    }
    force((x) => x + 1);
  };
  const nav = (p) => { document.body.classList.remove('side-pinned'); go('/' + p); };
  return (
    <aside class="sg-side" aria-label="Main navigation">
      <div class="sg-brand">
        <span class="sg-logo" aria-hidden="true">SG</span>
        <b>Sherlock Gym</b>
        <button class="sg-tb sg-collapse" onClick={toggle} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-label="Toggle sidebar"><Icon name="panel" size={20} /></button>
      </div>
      {DESTS.slice(0, 11).map((d) => (
        <button class={`sg-item ${cur.id === d.id ? 'on' : ''}`} data-tip={d.label} title={d.label} aria-current={cur.id === d.id ? 'page' : undefined} onClick={() => nav(d.path)}>
          <Icon name={d.icon} size={20} /><span class="sg-l">{d.label}</span>
        </button>
      ))}
      {ns.fav.length > 0 && (
        <div class="sg-favs">
          <div class="sg-gap" />
          <div class="sg-h">Favourites</div>
          {ns.fav.map((p) => (
            <button class={`sg-item sg-fav ${parts.join('/') === p ? 'on' : ''}`} onClick={() => nav(p)}><Icon name="starOn" size={16} /><span class="sg-l">{labelOf(p) || p}</span></button>
          ))}
        </div>
      )}
      <div class="sg-foot">
        <button class="sg-item" data-tip="Search  Ctrl K" title="Search (Ctrl K)" onClick={() => window.dispatchEvent(new Event('bm:palette'))}><Icon name="search" size={20} /><span class="sg-l">Search</span><kbd style={{ marginLeft: 'auto' }}>Ctrl K</kbd></button>
        {(() => { const d = DESTS[11]; return (
          <button class={`sg-item ${cur.id === d.id ? 'on' : ''}`} data-tip={d.label} title={d.label} onClick={() => nav(d.path)}><Icon name={d.icon} size={20} /><span class="sg-l">{d.label}</span></button>
        ); })()}
      </div>
    </aside>
  );
}

export function TopBar({ parts, lang }) {
  const cur = destOf(parts);
  const sub = subOf(parts, cur);
  const ns = useNavState();
  const path = parts.join('/');
  const favPath = sub ? sub[0] : path;
  const fav = ns.fav.includes(favPath);
  const showSub = sub && sub[1] !== cur.label && cur.subs.length > 1;
  return (
    <header class="sg-top">
      <button class="sg-tb" disabled={H.i <= 0} onClick={() => history.back()} title="Back (Alt ←)" aria-label="Back"><Icon name="back" size={20} /></button>
      <button class="sg-tb sg-hide-s" disabled={H.i >= H.stack.length - 1} onClick={() => history.forward()} title="Forward (Alt →)" aria-label="Forward"><Icon name="forward" size={20} /></button>
      <nav class="sg-crumb" aria-label="Breadcrumb">
        {showSub ? (<><button onClick={() => go('/' + cur.path)}>{cur.label}</button><span aria-hidden="true">›</span><b>{sub[1]}</b></>) : <b>{cur.label}</b>}
      </nav>
      <button class="sg-search" onClick={() => window.dispatchEvent(new Event('bm:palette'))} aria-label="Search">
        <Icon name="search" size={18} /><span>Search everything</span><kbd>Ctrl K</kbd>
      </button>
      <button class={`sg-tb ${fav ? 'on' : ''}`} onClick={() => toggleFav(favPath)} title={fav ? 'Remove from favourites' : 'Add to favourites'} aria-pressed={fav} aria-label="Favourite"><Icon name={fav ? 'starOn' : 'star'} size={20} /></button>
      <button class="sg-tb sg-hide-s" onClick={() => document.body.classList.toggle('focus-mode')} title="Focus mode (F)" aria-label="Focus mode"><Icon name="focus" size={20} /></button>
      <button class="sg-tb sg-lang" data-notr onClick={() => update((s) => { s.settings.lang = lang === 'tr' ? 'en' : 'tr'; })} title={lang === 'tr' ? 'Switch to English' : 'Türkçe’ye geç'} aria-label={lang === 'tr' ? 'Dil' : 'Language'}>{lang === 'tr' ? 'TR' : 'EN'}</button>
    </header>
  );
}

export function SubNav({ parts }) {
  const cur = destOf(parts);
  if (cur.subs.length < 2) return null;
  const sub = subOf(parts, cur);
  return (
    <div class="sg-sub" role="tablist" aria-label={cur.label}>
      {cur.subs.map(([k, l]) => (
        <button role="tab" aria-selected={sub && sub[0] === k} class={sub && sub[0] === k ? 'on' : ''} onClick={() => go('/' + k)}>{l}</button>
      ))}
    </div>
  );
}

export function BottomNav({ parts }) {
  const cur = destOf(parts);
  const [more, setMore] = useState(false);
  useEffect(() => { const on = () => setMore(false); window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on); }, []);
  const items = BOTTOM.map((id) => DESTS.find((d) => d.id === id));
  const inMore = !BOTTOM.includes(cur.id);
  const short = { Dashboard: 'Home', 'Daily Training': 'Training', 'Art Observation': 'Art', 'Human Behaviour': 'People' };
  return (
    <>
      <nav class="sg-bottom" aria-label="Main navigation">
        {items.map((d) => (
          <button class={cur.id === d.id ? 'on' : ''} aria-current={cur.id === d.id ? 'page' : undefined} onClick={() => go('/' + d.path)}><Icon name={d.icon} size={22} /><span>{short[d.label] || d.label}</span></button>
        ))}
        <button class={inMore ? 'on' : ''} onClick={() => setMore(true)} aria-haspopup="dialog"><Icon name="grid" size={22} /><span>More</span></button>
      </nav>
      {more && (
        <>
          <div class="sg-sheet-bg" onClick={() => setMore(false)} />
          <div class="sg-sheet" role="dialog" aria-label="All sections">
            <div class="sg-grab" />
            <div class="sg-sheet-grid">
              {DESTS.map((d) => (
                <button class={cur.id === d.id ? 'on' : ''} onClick={() => { setMore(false); go('/' + d.path); }}><Icon name={d.icon} size={22} /><span>{d.label}</span></button>
              ))}
              <button onClick={() => { setMore(false); window.dispatchEvent(new Event('bm:palette')); }}><Icon name="search" size={22} /><span>Search</span></button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
