import { useEffect, useRef, useState } from 'preact/hooks';
import { getState, update, dayRec } from '../store.js';
import { CORE, getModule } from '../modules/index.js';
import { DRILLS, workoutFor } from '../screens/Gym.jsx';
import { EXTRAS, addToToday, shuffleExtras } from '../extras.js';
import { currentPosition } from '../screens/Home.jsx';
import { go, toast } from './ui.jsx';
import { keyOf, keymapOf, actionFor, ACTIONS, pretty } from '../keymap.js';
import { THEMES, resolveTheme, themeOfId } from '../prefs11.js';
import { ALL_PAGES, navState, labelOf, DESTS } from '../nav10.js';
import { tr } from '../i18n.js';
import { QUICK, startQuick } from '../screens/Today.jsx';

export function nextUp() {
  const s = getState();
  const pos = currentPosition(s);
  const rec = dayRec(s, pos.week, pos.n);
  const c = CORE.find((x) => !rec.core[x.key]);
  if (c) return { label: c.label, path: `/drill/${c.route}/${pos.week}/${pos.n}` };
  if (!rec.special.done) return { label: "Today's assignment", path: `/day/${pos.week}/${pos.n}` };
  const today = new Date().toISOString().slice(0, 10);
  const w = workoutFor(today).find((id) => !((s.gym || {})[id] || []).some((e) => e.t.slice(0, 10) === today));
  if (w) return { label: `Workout: ${DRILLS.find((x) => x.id === w).name}`, path: `/gym/${w}/w` };
  return { label: 'All done today — review your stats', path: '/stats' };
}

export function cycleTheme() {
  // 11.0: D flips between your preferred dark and light theme (Settings → Appearance has all eight)
  const cur = resolveTheme(getState().settings.tone);
  let u = {}; try { u = JSON.parse(localStorage.getItem('sg-ui11') || '{}'); } catch (e) {}
  const nxt = cur.light ? (u.lastDark || 'obsidian') : (u.lastLight || 'ivory');
  if (cur.light) u.lastLight = cur.id; else u.lastDark = cur.id;
  try { localStorage.setItem('sg-ui11', JSON.stringify(u)); } catch (e) {}
  update((s) => { s.settings.tone = nxt; s.settings.theme = themeOfId(nxt); });
  toast(`Theme: ${THEMES.find((t) => t.id === nxt).label}`);
}

function actions() {
  const s = getState();
  const pos = currentPosition(s);
  const day = getModule(pos.week).days[pos.n - 1];
  const nu = nextUp();
  const a = [
    { k: 'n', label: `Next up: ${nu.label}`, run: () => go(nu.path) },
    { label: 'Command Center', run: () => go('/') },
    { label: "Today's training plan", run: () => go('/train') },
    { label: 'Bayesian Reasoning Lab — lessons', run: () => go('/bayes') },
    { label: 'Bayes practice (unlimited)', run: () => go('/bayes/practice') },
    { label: 'Bayes: sequential updating case', run: () => go('/bayes/sequence') },
    { label: 'Bayes: correlated evidence', run: () => go('/bayes/correlated') },
    ...QUICK.map((x) => ({ label: x.label, tag: 'Quick session', run: () => startQuick(x.id) })),
    { label: 'My mistakes — observation notebook', run: () => go('/obs/mistakes') },
    { label: 'Prediction queue', run: () => go('/calib') },
    { label: 'New prediction', run: () => go('/calib/new') },
    { label: 'Calibration: Brier, reliability diagram', run: () => go('/calib/stats') },
    { label: 'Field notebook', run: () => go('/field') },
    { label: 'Quick observation', run: () => window.dispatchEvent(new CustomEvent('bm:quick', { detail: 'field' })) },
    { label: 'Quick journal', run: () => window.dispatchEvent(new CustomEvent('bm:quick', { detail: 'journal' })) },
    { label: 'Intelligence journal', run: () => go('/journal') },
    { label: 'Gaze exam (spaced repetition)', run: () => go('/bakis/sinav') },
    { label: 'Keyboard shortcut settings', run: () => go('/settings/keys') },
    { label: 'Data safety: snapshots & rollback', run: () => go('/settings') },
    { k: '1', label: 'Today', run: () => go('/') },
    { k: '2', label: 'Program — weeks & days', run: () => go('/week') },
    { k: '3', label: 'Gym — observation games', run: () => go('/gym') },
    { k: '4', label: 'Reading people — cards, tests, scenarios', run: () => go('/okuma') },
    { k: '5', label: 'Logs', run: () => go('/logs') },
    { k: '6', label: 'Stats', run: () => go('/stats') },
    { label: 'Reading people: review due cards', run: () => go('/okuma/study/all/all') },
    { label: 'Reading people: mixed test', run: () => go('/okuma/test/all/all') },
    { label: 'Sahne: hareketi tahmin et (gerçek insanlar)', run: () => go('/scene') },
    { label: 'AI’ye sor: tüm kitaplar hakkında soru sor', run: () => go('/sor') },
    { label: 'Pease · Beden Dili: bölüm bölüm kurs, test, AI', run: () => go('/pease') },
    { label: 'Etkili Beden Dili: konu konu kurs, test, AI', run: () => go('/etkili') },
    { label: 'NLP göz hareketleri: iddia ve bilimsel test', run: () => go('/nlp') },
    { label: 'Chase Hughes · 6MX: bölüm bölüm kurs, video drill, pusula, 25 hafta', run: () => go('/6mx') },
    { label: 'Paul Ekman: yüz haritaları, duygular, yalan ipuçları (3 kitap)', run: () => go('/ekman') },
    { label: "Pandora's Box (DiCarlo): bölüm bölüm, figüran sahneleriyle", run: () => go('/pandora') },
    { label: 'AI okuma: Claude videoyu analiz eder, okumanı değerlendirir', run: () => go('/ai') },
    { label: 'Photo board: mark up your own photos', run: () => go('/board') },
    { label: 'Videolar & video testi: kitaplardaki her hareket, gerçek insanlarla', run: () => go('/videos') },
    { label: 'Fotoğraf albümü ve testi: gerçek insan fotoğrafları', run: () => go('/photos') },
    { k: 'g', label: 'Guide — why it works', run: () => go('/guide') },
    { k: 's', label: 'Settings', run: () => go('/settings') },
    { label: `Open today: Day ${pos.n} · ${day.title}`, run: () => go(`/day/${pos.week}/${pos.n}`) },
    ...CORE.map((c) => ({ label: `Start: ${c.label}`, run: () => go(`/drill/${c.route}/${pos.week}/${pos.n}`) })),
    { label: 'Open reads to resolve', run: () => go('/logs/open') },
    { k: 'w', label: "Start today's gym workout (3 games)", run: () => { const t = new Date().toISOString().slice(0, 10); const st = getState(); const wo = workoutFor(t); const nx = wo.find((id) => !((st.gym || {})[id] || []).some((e) => e.t.slice(0, 10) === t)) || wo[0]; go(`/gym/${nx}/w`); } },
    { k: 't', label: 'Trophies — badges, quests, stars', run: () => go('/trophies') },
    { label: 'Language: English / Türkçe', run: () => { update((st) => { st.settings.lang = st.settings.lang === 'tr' ? 'en' : 'tr'; }); } },
    { label: 'Game sounds on / off', run: () => { update((st) => { st.settings.sound = st.settings.sound === false; }); toast(getState().settings.sound === false ? 'Sounds off' : 'Sounds on'); } },
    { k: 'x', label: "Today's optional extras", run: () => go(`/day/${pos.week}/${pos.n}`) },
    { label: 'Shuffle today\'s optional extras', run: () => { shuffleExtras(pos.week, pos.n); toast('New extras dealt'); } },
    { label: 'Random gym game', run: () => go(`/gym/${DRILLS[Math.floor(Math.random() * DRILLS.length)].id}`) },
    ...DRILLS.map((d) => ({ label: `Gym: ${d.name}`, run: () => go(`/gym/${d.id}`) })),
    ...EXTRAS.map((e) => ({ label: `Extra: ${e.title}`, run: () => { addToToday(pos.week, pos.n, e.id); go(`/day/${pos.week}/${pos.n}`); toast('Added to today'); } })),
    { k: 'l', label: 'Lexicon — translate / dictionary / grammar / conjugate', run: () => window.dispatchEvent(new Event('bm:lexicon')) },
    { k: 'd', label: 'Switch visual mode (dark / light)', run: cycleTheme },
    { label: 'Focus mode (hide navigation)', run: () => document.body.classList.toggle('focus-mode') },
    ...ALL_PAGES.map((p) => ({ label: `${p.dest} › ${p.label}`, run: () => go('/' + p.path) })),
    { label: 'Backup & restore', run: () => go('/settings') },
    { k: '?', label: 'Keyboard shortcuts', run: () => window.dispatchEvent(new Event('bm:help')) },
  ];
  return a;
}

const fold = (x) => x.toLowerCase().replace(/[ıİ]/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export function Palette({ onClose }) {
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const inp = useRef(null);
  const all = actions();
  const ns = navState();
  const pageItem = (p, tag) => ({ label: labelOf(p) || (DESTS.find((d) => d.path === p) || {}).label || p, run: () => go('/' + p), tag });
  // matches on both the English source and the on-screen (translated) label
  const words = fold(q).split(/\s+/).filter(Boolean);
  const hit = (a) => { const h = fold(a.label + ' ' + tr(a.label)); return words.every((w) => h.includes(w)); };
  const list = q
    ? all.filter(hit)
    : [...ns.fav.map((p) => pageItem(p, 'Favourite')), ...ns.recent.slice(0, 5).map((p) => pageItem(p, 'Recent')), ...all];
  useEffect(() => { setTimeout(() => inp.current && inp.current.focus(), 20); }, []);
  useEffect(() => setSel(0), [q]);
  useEffect(() => { const el = document.querySelector('.pal-item.on'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' }); }, [sel]);
  const run = (a) => { onClose(); setTimeout(a.run, 10); };
  return (
    <div class="pal-bg" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div class="pal" role="dialog" aria-label="Search">
        <input
          ref={inp}
          class="pal-in"
          placeholder="Search pages, exercises, commands…"
          value={q}
          aria-label="Search"
          onInput={(e) => setQ(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setSel(Math.min(sel + 1, list.length - 1)); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setSel(Math.max(sel - 1, 0)); }
            else if (e.key === 'Enter' && list[sel]) { e.preventDefault(); run(list[sel]); }
            else if (e.key === 'Escape') onClose();
          }}
        />
        <div class="pal-list" role="listbox">
          {list.map((a, i) => (
            <button role="option" aria-selected={i === sel} class={`pal-item ${i === sel ? 'on' : ''}`} onMouseEnter={() => setSel(i)} onClick={() => run(a)}>
              <span>{a.label}</span>
              {a.tag && <small class="pal-tag">{a.tag}</small>}
              {a.k && <kbd>{a.k}</kbd>}
            </button>
          ))}
          {list.length === 0 && <div class="muted small" style={{ padding: '12px' }}>No matching command.</div>}
        </div>
      </div>
    </div>
  );
}

export const SHORTCUTS = [
  ['Ctrl + K  or  /', 'Command palette'],
  ['N', 'Next up (first unfinished task)'],
  ['1 – 6', 'Today · Program · Gym · People · Logs · Stats'],
  ['G / S', 'Guide / Settings'],
  ['L', 'Lexicon (translator, dictionary…)'],
  ['D', 'Switch theme'],
  ['W', "Today's gym workout"],
  ['X', "Today's optional extras"],
  ['T', 'Trophies (badges, quests, stars)'],
  ['M / Space', 'In N-back / Go-No-go: answer'],
  ['R', 'Gym: play again (on a result screen)'],
  ['Space', 'Start / pause the timer'],
  ['F', 'Focus mode for the timer'],
  ['Ctrl + Enter', 'Main button on the screen (save, next…)'],
  ['Esc', 'Close panel / go back'],
  ['?', 'This list'],
];

export function Help({ onClose }) {
  const km = keymapOf(getState().settings);
  const SHORTCUTS = [...ACTIONS.map(([a, , l]) => [pretty(km[a]), l]), ['Space', 'Exercise: start / pause'], ['R', 'Exercise: restart'], ['S', 'Exercise: skip'], ['H', 'Exercise: hint'], ['N', 'Exercise: next (after answering)'], ['Esc', 'Close panel / go back']];
  return (
    <div class="pal-bg" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div class="pal help">
        <div class="kicker brass" style={{ padding: '14px 14px 4px' }}>Keyboard shortcuts</div>
        {SHORTCUTS.map(([k, l]) => (
          <div class="help-row"><kbd>{k}</kbd><span>{l}</span></div>
        ))}
        <div class="small muted" style={{ padding: '10px 14px 14px' }}>Single-key shortcuts work when you are not typing in a box; Ctrl combinations work everywhere. Change them in Settings → Keyboard shortcuts.</div>
      </div>
    </div>
  );
}

export function handleKey(e, { openPalette, openHelp, closeAll, anyOpen }) {
  const t = e.target;
  const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
  if (e.key === 'Escape') {
    if (document.body.classList.contains('focus-mode') && !anyOpen()) { document.body.classList.remove('focus-mode'); return; }
    if (anyOpen() || document.querySelector('.lx-sheet, .viewer, .focus-timer, .qe-bg')) { closeAll(); window.dispatchEvent(new Event('bm:close')); return; }
    if (typing) { t.blur(); return; }
    if (location.hash && location.hash !== '#/') history.back();
    return;
  }
  const combo = keyOf(e);
  if (!combo) return;
  const km = keymapOf(getState().settings);
  const a = actionFor(km, combo);
  const withMod = combo.startsWith('ctrl+') || combo.startsWith('alt+');
  // 11.6: while a game or exercise is on screen, plain keys belong to it (digits answer, letters act) —
  // they never switch screens, change the theme or open other tools; Ctrl/Alt combos and ? still work
  if (!withMod && combo !== '?' && document.querySelector('.xs, .obs-run')) return;
  // plain keys never fire while typing; Ctrl/Alt combos do (they cannot collide with text input)
  if (!a) {
    if (typing || withMod) return;
    if (combo === '/') { e.preventDefault(); openPalette(); return; }
    // legacy single keys kept from 8.x
    if (combo === 'space' && document.querySelector('.timer')) { e.preventDefault(); window.dispatchEvent(new Event('bm:timer')); return; }
    if (combo === 'r' && location.hash.startsWith('#/gym')) { const b = [...document.querySelectorAll('.btn')].find((x) => /Play again|Again/.test(x.textContent)); if (b) b.click(); return; }
    if (combo === 'x') { const pos = currentPosition(getState()); go(`/day/${pos.week}/${pos.n}`); return; }
    if (combo === 'g') { go('/guide'); return; }
    return;
  }
  if (typing && !withMod) return;
  const primary = () => { const b = [...document.querySelectorAll('[data-primary], .btn.primary')].filter((x) => x.offsetParent !== null && !x.disabled).pop(); if (b) { b.click(); return true; } return false; };
  const quick = (k) => window.dispatchEvent(new CustomEvent('bm:quick', { detail: k }));
  const nav = { home: '/', train: '/train', gym: '/gym', behaviour: '/okuma', calib: '/calib', bayes: '/bayes', gaze: '/bakis', field: '/field', stats: '/stats', settings: '/settings', trophies: '/trophies' };
  const run = {
    palette: openPalette, search: openPalette, newObs: () => quick('field'), newPred: () => go('/calib/new'), journal: () => quick('journal'),
    save: () => primary(), submit: () => primary(), next: () => go(nextUp().path), theme: cycleTheme,
    lexicon: () => window.dispatchEvent(new Event('bm:lexicon')), help: openHelp,
    focus: () => { if (document.querySelector('.timer')) window.dispatchEvent(new Event('bm:focus')); else document.body.classList.toggle('focus-mode'); },
    workout: () => { const td = new Date().toISOString().slice(0, 10); const st = getState(); const wo = workoutFor(td); const nx = wo.find((id) => !((st.gym || {})[id] || []).some((x) => x.t.slice(0, 10) === td)) || wo[0]; go(`/gym/${nx}/w`); },
  };
  e.preventDefault();
  if (nav[a]) go(nav[a]); else if (run[a]) run[a]();
}
