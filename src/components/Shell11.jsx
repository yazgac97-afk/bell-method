// 11.0 application shell. Grouped, resizable, collapsible sidebar with pinned pages
// (drag to reorder) and recent sessions; top bar with history, breadcrumb, search,
// pin, context panel, focus, theme and language; section tabs (a selector on phones);
// a page strip that says what the page is for; a resizable right context panel
// (about / glossary / notes / shortcuts); configurable bottom navigation on phones.
// All 10.x destinations and routes are unchanged.
import { useEffect, useRef, useState } from 'preact/hooks';
import { Icon, go } from './ui.jsx';
import { DESTS, destOf, subOf, navState, toggleFav, labelOf } from '../nav10.js';
import { useStore } from '../store.js';
import { GROUPS, ALL_ITEMS, activeItem, BOTTOM_DEFAULT, SHORT } from '../nav11.js';
import { pageInfo, PAGES, GLOSSARY, SKILLS_TR } from '../pageinfo11.js';
import { update, getState } from '../store.js';
import { getLang, tr } from '../i18n.js';
import { THEMES, themeId, resolveTheme, themeOfId } from '../prefs11.js';
import { Tex } from './Tex.jsx';
// glossary text may hold inline TeX between $…$; render those parts as typeset math
const withMath = (s) => String(s).split(/(\$\$[^$]+\$\$|\$[^$]+\$)/g).map((part) => (part.startsWith('$$') && part.endsWith('$$') && part.length > 4 ? <Tex block tex={part.slice(2, -2)} /> : part.length > 2 && part[0] === '$' && part[part.length - 1] === '$' ? <Tex tex={part.slice(1, -1)} /> : part));

// ---------- small persisted UI state (separate key; never touches training data) ----------
const UKEY = 'sg-ui11';
function ui() { try { return JSON.parse(localStorage.getItem(UKEY) || '{}'); } catch (e) { return {}; } }
function setUi(patch) { const o = { ...ui(), ...patch }; try { localStorage.setItem(UKEY, JSON.stringify(o)); } catch (e) {} window.dispatchEvent(new Event('sg-ui')); return o; }
function useUi() {
  const [s, set] = useState(ui());
  useEffect(() => { const on = () => set(ui()); window.addEventListener('sg-ui', on); return () => window.removeEventListener('sg-ui', on); }, []);
  return s;
}
function useNav() {
  const [s, set] = useState(navState());
  useEffect(() => { const on = () => set(navState()); window.addEventListener('sg-nav', on); window.addEventListener('hashchange', on); return () => { window.removeEventListener('sg-nav', on); window.removeEventListener('hashchange', on); }; }, []);
  return s;
}

// ---------- in-app history (for back / forward enabled state) ----------
const H = { stack: [location.hash || '#/'], i: 0 };
export function trackHistory() {
  const h = location.hash || '#/';
  if (H.stack[H.i] === h) return;
  if (H.stack[H.i - 1] === h) H.i--;
  else if (H.stack[H.i + 1] === h) H.i++;
  else { H.stack = H.stack.slice(0, H.i + 1); H.stack.push(h); H.i = H.stack.length - 1; if (H.stack.length > 60) { H.stack.shift(); H.i--; } }
}

export function Mark({ size = 28 }) {
  return (
    <svg class="sg-mark" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="14" fill="var(--background-elevated)" />
      <circle cx="32" cy="32" r="22.5" fill="none" stroke="var(--accent-primary)" stroke-width="3.4" />
      <path d="M11 30 C 18 19.5, 44 20.5, 53 34 C 46 44.5, 20 43.5, 11 30 Z" fill="var(--foreground-primary)" />
      <path d="M38.2 28.4 A 7.2 7.2 0 1 0 39.2 33.6 L 32.6 33.6" fill="none" stroke="var(--background-elevated)" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  );
}

// reorder favourites (nav10 keeps them in its own key)
function setFavOrder(list) {
  try { const o = JSON.parse(localStorage.getItem('sg-nav-v1') || '{}'); o.fav = list; localStorage.setItem('sg-nav-v1', JSON.stringify(o)); } catch (e) {}
  window.dispatchEvent(new Event('sg-nav'));
}

export function SideNav({ parts }) {
  const path = parts.join('/');
  const cur = activeItem(path);
  const ns = useNav();
  const u = useUi();
  const closed = u.groups || {};
  const [drag, setDrag] = useState(null);
  const [over, setOver] = useState(null);
  const collapsed = typeof document !== 'undefined' && document.body.classList.contains('side-collapsed');
  const [, force] = useState(0);
  const toggle = () => {
    if (window.innerWidth < 1024) document.body.classList.toggle('side-pinned');
    else { const c = document.body.classList.toggle('side-collapsed'); try { localStorage.setItem('sg-side-collapsed', c ? '1' : '0'); } catch (e) {} }
    force((x) => x + 1);
  };
  const nav = (p) => { document.body.classList.remove('side-pinned'); go('/' + p); };
  const grp = (id) => setUi({ groups: { ...closed, [id]: !closed[id] } });
  const recent = (ns.recent || []).filter((p) => p !== path && labelOf(p) != null).slice(0, 3);
  const drop = (to) => {
    if (drag == null || drag === to) return;
    const l = [...ns.fav]; const [m] = l.splice(drag, 1); l.splice(to, 0, m); setFavOrder(l); setDrag(null); setOver(null);
  };
  return (
    <aside class="sg-side" aria-label="Main navigation">
      <div class="sg-brand">
        <Mark />
        <div class="sg-l" style={{ minWidth: 0 }}><b data-notr>Sherlock Gym</b><small data-notr>Observe. Reason. Verify.</small></div>
        <button class="sg-tb sg-collapse" onClick={toggle} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-label="Toggle sidebar" aria-expanded={!collapsed}><Icon name="panel" size={18} /></button>
      </div>
      <nav aria-label="Sections">
        {GROUPS.map((g) => (
          <div class="sg-group" key={g.id}>
            <div class="sg-group-h">
              <span>{g.label}</span>
              <button onClick={() => grp(g.id)} aria-expanded={!closed[g.id]} aria-label={(closed[g.id] ? 'Show ' : 'Hide ') + g.label} title={closed[g.id] ? 'Show' : 'Hide'}><Icon name={closed[g.id] ? 'chevron' : 'down'} size={14} /></button>
            </div>
            {(!closed[g.id] || collapsed) && g.items.map((it) => (
              <button class={`sg-item ${cur && cur.id === it.id ? 'on' : ''}`} data-tip={it.label} title={it.label} aria-current={cur && cur.id === it.id ? 'page' : undefined} onClick={() => nav(it.path)}>
                <Icon name={it.icon} size={18} /><span class="sg-l">{it.label}</span>
              </button>
            ))}
            {g.id === 'knowledge' && ns.fav.length > 0 && !collapsed && (
              <>
                <div class="sg-group-h" style={{ marginTop: 10 }}><span>Pinned</span></div>
                {ns.fav.map((p, i) => (
                  <div class={`sg-item ${path === p ? 'on' : ''} ${over === i ? 'drag-over' : ''}`} role="button" tabIndex={0} draggable="true"
                    onDragStart={() => setDrag(i)} onDragOver={(e) => { e.preventDefault(); setOver(i); }} onDragLeave={() => setOver(null)} onDrop={() => drop(i)}
                    onClick={() => nav(p)} onKeyDown={(e) => { if (e.key === 'Enter') nav(p); if (e.altKey && e.key === 'ArrowUp' && i > 0) { const l = [...ns.fav]; [l[i - 1], l[i]] = [l[i], l[i - 1]]; setFavOrder(l); } if (e.altKey && e.key === 'ArrowDown' && i < ns.fav.length - 1) { const l = [...ns.fav]; [l[i + 1], l[i]] = [l[i], l[i + 1]]; setFavOrder(l); } }}
                    title={`${labelOf(p) || p} — drag or Alt+↑/↓ to reorder`}>
                    <Icon name="pin" size={16} /><span class="sg-l">{labelOf(p) || p}</span>
                    <button class="sg-unpin" onClick={(e) => { e.stopPropagation(); toggleFav(p); }} aria-label={`Unpin ${labelOf(p) || p}`} title="Unpin"><Icon name="x" size={14} /></button>
                  </div>
                ))}
              </>
            )}
            {g.id === 'knowledge' && recent.length > 0 && !collapsed && (
              <>
                <div class="sg-group-h" style={{ marginTop: 10 }}><span>Recent</span>
                  <button onClick={() => setUi({ groups: { ...closed, recent: closed.recent === false } })} aria-expanded={closed.recent === false} aria-label="Toggle recent pages"><Icon name={closed.recent === false ? 'down' : 'chevron'} size={14} /></button></div>
                {closed.recent === false && recent.map((p) => (
                  <button class="sg-item" onClick={() => nav(p)} title={labelOf(p)}><Icon name="history" size={16} /><span class="sg-l">{labelOf(p)}</span></button>
                ))}
              </>
            )}
          </div>
        ))}
      </nav>
      <div class="sg-foot">
        <button class="sg-item" data-tip="Search  Ctrl K" title="Search (Ctrl K)" onClick={() => window.dispatchEvent(new Event('bm:palette'))}><Icon name="search" size={18} /><span class="sg-l">Search</span><kbd class="sg-l" style={{ flex: 'none' }}>Ctrl K</kbd></button>
      </div>
    </aside>
  );
}

// drag handle that resizes the sidebar (desktop); keyboard: ←/→ on the handle
export function SideResize() {
  const [on, setOn] = useState(false);
  useEffect(() => { const w = ui().navW; if (w) document.documentElement.style.setProperty('--nav-w', w + 'px'); }, []);
  const apply = (w) => { const v = Math.max(200, Math.min(360, Math.round(w))); document.documentElement.style.setProperty('--nav-w', v + 'px'); return v; };
  const down = (e) => {
    e.preventDefault(); setOn(true);
    const move = (ev) => apply((ev.touches ? ev.touches[0].clientX : ev.clientX));
    const up = (ev) => { setOn(false); const w = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-w'), 10); setUi({ navW: w }); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  };
  const key = (e) => {
    const w = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-w'), 10) || 248;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); setUi({ navW: apply(w + (e.key === 'ArrowRight' ? 16 : -16)) }); setOn((x) => x); }
  };
  return <div class={`sg-resize ${on ? 'on' : ''}`} role="separator" aria-orientation="vertical" aria-valuemin={200} aria-valuemax={360} aria-valuenow={ui().navW || 248} tabIndex={0} onPointerDown={down} onKeyDown={key} onDblClick={() => { document.documentElement.style.removeProperty('--nav-w'); setUi({ navW: null }); }} aria-label="Resize sidebar (arrow keys, double-click to reset)" title="Drag to resize · double-click to reset" />;
}

// quick light/dark switch that remembers your preferred theme of each kind
function flipTheme() {
  const s = getState().settings;
  const cur = resolveTheme(s.tone);
  const u = ui();
  // the Spreader pair flips to its own partner; other themes remember the last of each kind
  const pair = { spreader: 'spreader-light', 'spreader-light': 'spreader' };
  const nxt = pair[cur.id] || (cur.light ? (u.lastDark || 'spreader') : (u.lastLight || 'spreader-light'));
  setUi(cur.light ? { lastLight: cur.id } : { lastDark: cur.id });
  update((st) => { st.settings.tone = nxt; st.settings.theme = themeOfId(nxt); });
}

export function TopBar({ parts, lang, ctx, setCtx }) {
  const cur = destOf(parts);
  const sub = subOf(parts, cur);
  const ns = useNav();
  const path = parts.join('/');
  const favPath = sub ? sub[0] : path;
  const fav = ns.fav.includes(favPath);
  const it = activeItem(path);
  const top = it && it.path === cur.path ? it.label : cur.label;
  const showSub = sub && sub[1] !== cur.label && sub[1] !== top && cur.subs.length > 1;
  const light = resolveTheme(getState().settings.tone).light;
  return (
    <header class="sg-top">
      <button class="sg-tb" disabled={H.i <= 0} onClick={() => history.back()} title="Back (Alt ←)" aria-label="Back"><Icon name="back" size={18} /></button>
      <button class="sg-tb sg-hide-s" disabled={H.i >= H.stack.length - 1} onClick={() => history.forward()} title="Forward (Alt →)" aria-label="Forward"><Icon name="forward" size={18} /></button>
      <nav class="sg-crumb" aria-label="Breadcrumb">
        {showSub ? (<><button onClick={() => go('/' + cur.path)}>{top}</button><span aria-hidden="true">›</span><b aria-current="page">{sub[1]}</b></>) : <b aria-current="page">{(it && it.label) || cur.label}</b>}
      </nav>
      <button class="sg-search" onClick={() => window.dispatchEvent(new Event('bm:palette'))} aria-keyshortcuts="Control+K">
        <Icon name="search" size={16} /><span>Search everything</span><kbd>Ctrl K</kbd>
      </button>
      <button class={`sg-tb sg-hide-xs ${fav ? 'on' : ''}`} onClick={() => toggleFav(favPath)} title={fav ? 'Unpin from sidebar' : 'Pin to sidebar'} aria-pressed={fav} aria-label="Pin to sidebar"><Icon name={fav ? 'starOn' : 'star'} size={18} /></button>
      <button class={`sg-tb sg-hide-xs ${ctx ? 'on-ctx' : ''}`} onClick={() => setCtx(!ctx)} title="Page info, glossary and notes (I)" aria-pressed={!!ctx} aria-label="Context panel"><Icon name="panelRight" size={18} /></button>
      <button class="sg-tb sg-hide-s" onClick={() => document.body.classList.toggle('focus-mode')} title="Focus mode (F)" aria-label="Focus mode"><Icon name="focus" size={18} /></button>
      <button class="sg-tb sg-hide-s" onClick={flipTheme} title={light ? 'Switch to dark theme (D)' : 'Switch to light theme (D)'} aria-label="Switch theme"><Icon name={light ? 'moon' : 'sun'} size={18} /></button>
      <button class="sg-tb sg-lang" data-notr onClick={() => update((s) => { s.settings.lang = lang === 'tr' ? 'en' : 'tr'; })} title={lang === 'tr' ? 'Switch to English' : 'Türkçe’ye geç'} aria-label={lang === 'tr' ? 'TR — Switch to English' : 'EN — Türkçe’ye geç'}>{lang === 'tr' ? 'TR' : 'EN'}</button>
    </header>
  );
}

export function SubNav({ parts }) {
  const cur = destOf(parts);
  if (cur.subs.length < 2) return null;
  const sub = subOf(parts, cur);
  return (
    <>
      <div class={`sg-sub ${cur.subs.length > 3 ? 'many' : ''}`} role="tablist" aria-label={cur.label}>
        {cur.subs.map(([k, l]) => (
          <button role="tab" aria-selected={sub && sub[0] === k} class={sub && sub[0] === k ? 'on' : ''} onClick={() => go('/' + k)}>{l}</button>
        ))}
      </div>
      {cur.subs.length > 3 && (
        <div class="sg-subsel">
          <label class="sr-only" for="sg-subsel">{cur.label}</label>
          <select id="sg-subsel" value={sub ? sub[0] : ''} onChange={(e) => go('/' + e.currentTarget.value)} aria-label={`${cur.label}: section`}>
            {cur.subs.map(([k, l]) => <option value={k}>{tr(l)}</option>)}
          </select>
        </div>
      )}
    </>
  );
}

// one-line answer to "what is this page, what does it train, how long" (documented pages only)
export function PageStrip({ parts, openCtx }) {
  const st = useStore();
  if (!(st.settings && st.settings.pageStrip)) return null; // 11.1: off by default; "About this page" stays in the context panel (I)
  const path = parts.join('/');
  const info = PAGES[path] ? pageInfo(path) : null;
  if (!info) return null;
  const tr_ = getLang() === 'tr';
  const t = tr_ ? info.tr : info.en;
  const skill = tr_ ? SKILLS_TR[info.skill] || info.skill : info.skill;
  return (
    <div class="sg-strip" data-notr>
      <p><span class="sg-strip-what">{t[1]}</span></p>
      <div class="sg-strip-meta">
        {info.skill !== 'overview' && info.skill !== 'system' && <span title={tr_ ? 'Çalıştırılan beceri' : 'Skill trained'}><Icon name="brain" size={14} />{skill}</span>}
        {info.mins && <span title={tr_ ? 'Tahmini süre' : 'Estimated time'}><Icon name="clock" size={14} />~{info.mins} {tr_ ? 'dk' : 'min'}</span>}
        <button onClick={openCtx}><Icon name="info" size={14} />{tr_ ? 'Bu sayfa hakkında' : 'About this page'}</button>
      </div>
    </div>
  );
}

// ---------- context panel ----------
export function ContextPanel({ parts, open, onClose }) {
  const u = useUi();
  const [tab, setTab] = useState(u.ctxTab || 'about');
  const [q, setQ] = useState('');
  const path = parts.join('/');
  const info = pageInfo(path);
  const tr_ = getLang() === 'tr';
  const st = getState();
  const noteKey = info ? info.key : path;
  const [note, setNote] = useState(((st.pagenotes || {})[noteKey]) || '');
  const timer = useRef(null);
  useEffect(() => { setNote(((getState().pagenotes || {})[noteKey]) || ''); }, [noteKey]);
  useEffect(() => { const w = ui().ctxW; if (w) document.documentElement.style.setProperty('--ctx-w', w + 'px'); }, []);
  useEffect(() => { document.body.classList.toggle('ctx-open', !!open); }, [open]);
  if (!open) return null;
  const pick = (t) => { setTab(t); setUi({ ctxTab: t }); };
  const saveNote = (v) => {
    setNote(v);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => update((s) => { s.pagenotes = s.pagenotes || {}; if (v.trim()) s.pagenotes[noteKey] = v; else delete s.pagenotes[noteKey]; }), 400);
  };
  const grip = (e) => {
    e.preventDefault();
    const move = (ev) => { const w = Math.max(280, Math.min(560, window.innerWidth - ev.clientX)); document.documentElement.style.setProperty('--ctx-w', w + 'px'); };
    const up = () => { setUi({ ctxW: parseInt(getComputedStyle(document.documentElement).getPropertyValue('--ctx-w'), 10) }); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  };
  const t = info ? (tr_ ? info.tr : info.en) : null;
  const gl = GLOSSARY.filter((g) => !q || (g[0] + g[1] + g[2] + g[3]).toLocaleLowerCase('tr').includes(q.toLocaleLowerCase('tr')));
  const next = info && info.next != null ? ALL_ITEMS.find((i) => i.path === info.next) || { path: info.next, label: labelOf(info.next) } : null;
  return (
    <>
      <div class="sg-ctx-bg" onClick={onClose} />
      <aside class="sg-ctx" aria-label="Context panel" data-notr>
        <button class="sg-ctx-grip" onPointerDown={grip} aria-label="Resize panel" title="Drag to resize" />
        <div class="sg-ctx-h">
          <div class="tabs" role="tablist">
            {[['about', tr_ ? 'Bu sayfa' : 'This page'], ['glossary', tr_ ? 'Sözlük' : 'Glossary'], ['notes', tr_ ? 'Notlarım' : 'My notes'], ['keys', tr_ ? 'Kısayollar' : 'Shortcuts']].map(([k, l]) => (
              <button role="tab" aria-selected={tab === k} class={tab === k ? 'on' : ''} onClick={() => pick(k)}>{l}</button>
            ))}
          </div>
          <button class="sg-tb" onClick={onClose} aria-label={tr_ ? 'Paneli kapat' : 'Close panel'} title="Esc"><Icon name="x" size={18} /></button>
        </div>
        <div class="sg-ctx-b">
          {tab === 'about' && (t ? (
            <>
              <h3>{t[0]}</h3>
              <p>{t[1]}</p>
              <h3>{tr_ ? 'Nasıl başlanır' : 'How to start'}</h3>
              <p>{t[2]}</p>
              <dl>
                {info.skill && <><dt>{tr_ ? 'Çalıştırılan beceri' : 'Skill trained'}</dt><dd>{tr_ ? SKILLS_TR[info.skill] || info.skill : info.skill}</dd></>}
                {info.mins && <><dt>{tr_ ? 'Tahmini süre' : 'Estimated time'}</dt><dd>~{info.mins} {tr_ ? 'dakika' : 'minutes'}</dd></>}
              </dl>
              {next && next.label && <p style={{ marginTop: 16 }}><button class="btn sm" onClick={() => { go('/' + next.path); }}>{tr_ ? 'Sonraki: ' : 'Next: '}{tr(next.label)} →</button></p>}
              <h3>{tr_ ? 'Kural' : 'Ground rule'}</h3>
              <p class="muted">{tr_ ? 'Tek bir işaret hiçbir şeyi kanıtlamaz. Okumaları hüküm olarak değil, olasılık olarak kaydet; baz çizgisi, bağlam ve sormak gerekir.' : 'A single cue proves nothing. Record readings as probabilities, not verdicts; baseline, context and asking are required.'}</p>
            </>
          ) : <p class="muted">{tr_ ? 'Bu ekran için ek açıklama yok. Sözlük ve notlar yine kullanılabilir.' : 'No extra notes for this screen. The glossary and your notes are still available.'}</p>)}
          {tab === 'glossary' && (
            <>
              <input type="search" value={q} onInput={(e) => setQ(e.currentTarget.value)} placeholder={tr_ ? 'Terim ara…' : 'Search terms…'} aria-label={tr_ ? 'Sözlükte ara' : 'Search glossary'} style={{ width: '100%', minHeight: 40, padding: '0 10px', marginBottom: 6 }} />
              <dl>{gl.map((g) => (<><dt>{tr_ ? g[1] : g[0]}</dt><dd>{withMath(tr_ ? g[3] : g[2])}</dd></>))}</dl>
              {!gl.length && <p class="muted">{tr_ ? 'Eşleşen terim yok.' : 'No matching term.'}</p>}
            </>
          )}
          {tab === 'notes' && (
            <>
              <p class="muted" style={{ marginTop: 0 }}>{tr_ ? `“${t ? t[0] : path}” için notların. Otomatik kaydedilir ve yedeğe dahildir.` : `Your notes for “${t ? t[0] : path}”. Saved automatically and included in backups.`}</p>
              <textarea value={note} onInput={(e) => saveNote(e.currentTarget.value)} aria-label={tr_ ? 'Sayfa notu' : 'Page note'} placeholder={tr_ ? 'Bu sayfayla ilgili bir not…' : 'A note about this page…'} />
            </>
          )}
          {tab === 'keys' && (
            <dl>
              {[['Ctrl K', tr_ ? 'Komut paleti / arama' : 'Command palette / search'], ['Ctrl N', tr_ ? 'Hızlı saha gözlemi' : 'Quick field observation'], ['Ctrl P', tr_ ? 'Yeni tahmin' : 'New prediction'], ['Ctrl J', tr_ ? 'Hızlı günlük' : 'Quick journal'], ['N', tr_ ? 'Önerilen sonraki alıştırma' : 'Recommended next exercise'], ['I', tr_ ? 'Bu paneli aç/kapat' : 'Toggle this panel'], ['F', tr_ ? 'Odak modu' : 'Focus mode'], ['D', tr_ ? 'Açık / koyu tema' : 'Light / dark theme'], ['?', tr_ ? 'Tüm kısayollar' : 'All shortcuts'], ['Space · R · S · H', tr_ ? 'Alıştırmada: başlat/duraklat · yeniden · atla · ipucu' : 'In exercises: start/pause · restart · skip · hint']].map(([k, l]) => <><dt><kbd>{k}</kbd></dt><dd>{l}</dd></>)}
              <p style={{ marginTop: 14 }}><button class="btn sm ghost" onClick={() => go('/settings/keys')}>{tr_ ? 'Kısayolları düzenle' : 'Edit shortcuts'}</button></p>
            </dl>
          )}
        </div>
      </aside>
    </>
  );
}

// ---------- bottom navigation (phones) ----------
export function BottomNav({ parts }) {
  const path = parts.join('/');
  const cur = activeItem(path);
  const [sheet, setSheet] = useState(null); // 'more' | 'labs'
  useEffect(() => { const on = () => setSheet(null); window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on); }, []);
  useEffect(() => { if (!sheet) return; const k = (e) => { if (e.key === 'Escape') setSheet(null); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [sheet]);
  const ids = ((getState().settings.nav || {}).bottom || BOTTOM_DEFAULT).slice(0, 4);
  const labsIds = GROUPS.find((g) => g.id === 'labs').items.map((i) => i.id);
  const items = ids.map((id) => (id === 'labs' ? { id: 'labs', label: 'Labs', icon: 'lab' } : ALL_ITEMS.find((i) => i.id === id))).filter(Boolean);
  const isOn = (it) => (it.id === 'labs' ? cur && labsIds.includes(cur.id) && !ids.includes(cur.id) : cur && cur.id === it.id);
  const inMore = cur && !items.some(isOn);
  return (
    <>
      <nav class="sg-bottom" aria-label="Main navigation">
        {items.map((it) => (
          <button class={isOn(it) ? 'on' : ''} aria-current={isOn(it) ? 'page' : undefined} onClick={() => (it.id === 'labs' ? setSheet('labs') : go('/' + it.path))} aria-haspopup={it.id === 'labs' ? 'dialog' : undefined}>
            <Icon name={it.icon} size={22} /><span>{SHORT[it.id] || it.label}</span>
          </button>
        ))}
        <button class={inMore ? 'on' : ''} onClick={() => setSheet('more')} aria-haspopup="dialog"><Icon name="grid" size={22} /><span>Menu</span></button>
      </nav>
      {sheet && (
        <>
          <div class="sg-sheet-bg" onClick={() => setSheet(null)} />
          <div class="sg-sheet" role="dialog" aria-modal="true" aria-label={sheet === 'labs' ? 'Training labs' : 'All sections'}>
            <div class="sg-grab" />
            {(sheet === 'labs' ? GROUPS.filter((g) => g.id === 'labs') : GROUPS).map((g) => (
              <section class="sg-more-g">
                <h4>{g.label}</h4>
                <div class="sg-more-list">
                  {g.items.map((it) => (
                    <button class={cur && cur.id === it.id ? 'on' : ''} onClick={() => { setSheet(null); go('/' + it.path); }}>
                      <Icon name={it.icon} size={22} /><span>{it.label}<small>{it.desc}</small></span>
                    </button>
                  ))}
                  {g.id === 'system' && <button onClick={() => { setSheet(null); window.dispatchEvent(new Event('bm:palette')); }}><Icon name="search" size={22} /><span>Search<small>Pages, exercises, cards, commands</small></span></button>}
                </div>
              </section>
            ))}
          </div>
        </>
      )}
    </>
  );
}
