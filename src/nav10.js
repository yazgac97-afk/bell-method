// 10.0 information architecture: 12 primary destinations. Every pre-10 route is still
// reachable — each belongs to exactly one destination and shows up in its sub-navigation.
// Labels are English keys; render through t() for Turkish.

export const DESTS = [
  { id: 'dash', icon: 'home', label: 'Today', path: '', subs: [['', 'Today'], ['week', 'Weeks & days'], ['train', 'Training plan'], ['guide', 'Why it works']] },
  { id: 'train', icon: 'notebook', label: 'Notebook', path: 'field', subs: [['field', 'Field notebook'], ['journal', 'Journal'], ['logs', 'Logs']] },
  { id: 'gym', icon: 'gym', label: 'Observation Gym', path: 'gym', subs: [['gym', 'All games']] },
  { id: 'obs', icon: 'lens', label: 'Observation Lab', path: 'obs', subs: [['obs', 'Endless observation'], ['obs/stats', 'Analytics'], ['obs/mistakes', 'Mistake notebook']] },
  { id: 'art', icon: 'frame', label: 'Art Observation', path: 'studio', subs: [['studio', 'Art Observation Studio']] },
  { id: 'people', icon: 'person', label: 'Human Behaviour', path: 'okuma', subs: [['okuma', 'Cards & tests'], ['lab/test', 'Live reading'], ['scene', 'Scene'], ['lab/review', 'Smart review'], ['review', 'Mistake review'], ['bakis', 'Gaze lab'], ['ekman', 'Ekman · Faces'], ['nlp', 'Eye-movement claims']] },
  { id: 'cases', icon: 'folder', label: 'Sherlock Cases', path: 'lab/cases', subs: [['lab/cases', 'Case files']] },
  { id: 'bayes', icon: 'target', label: 'Bayesian Reasoning', path: 'bayes', subs: [['bayes', 'Lessons'], ['bayes/practice', 'Practice'], ['bayes/sequence', 'Sequential updating'], ['bayes/correlated', 'Correlated evidence']] },
  { id: 'calib', icon: 'trend', label: 'Predictions', path: 'calib', subs: [['calib', 'Queue'], ['calib/new', 'New prediction'], ['calib/stats', 'Calibration']] },
  { id: 'ai', icon: 'spark', label: 'AI Coach', path: 'mentor', subs: [['mentor', 'Mentor modes'], ['ai', 'AI reading'], ['sor', 'Ask the books']] },
  { id: 'library', icon: 'book', label: 'Library', path: 'pease', subs: [['pease', 'Pease · Body Language'], ['etkili', 'Etkili Beden Dili'], ['6mx', 'Chase Hughes · 6MX'], ['pandora', "Pandora's Box"], ['videos', 'Clip library'], ['photos', 'Photo album'], ['board', 'Photo board']] },
  { id: 'progress', icon: 'chart', label: 'Overview & progress', path: 'cc', subs: [['cc', 'Overview'], ['today', 'Detective file'], ['stats', 'Stats'], ['analytics', 'Analytics'], ['lab/stats', 'Lab analytics'], ['lab/tree', 'Skill tree'], ['trophies', 'Trophies']] },
  { id: 'settings', icon: 'gear', label: 'Settings', path: 'settings', subs: [['settings', 'Settings'], ['settings/keys', 'Keyboard shortcuts']] },
];

// Bottom navigation for the folded phone: 4 destinations + "More" sheet.
export const BOTTOM = ['dash', 'people', 'art', 'train'];

// route prefixes that belong to a destination without being one of its listed subs
const EXTRA = { day: 'dash', drill: 'dash', 'videos/ab': 'library', 'lab/case': 'cases', lab: 'people', help: 'settings' };

export function destOf(parts) {
  const full = parts.join('/');
  let best = null, bestLen = -1;
  for (const d of DESTS) {
    for (const [k] of d.subs) {
      const ok = k === '' ? full === '' : full === k || full.startsWith(k + '/');
      if (ok && k.length > bestLen) { best = d; bestLen = k.length; }
    }
  }
  if (best) return best;
  for (const [k, id] of Object.entries(EXTRA)) if (full === k || full.startsWith(k + '/')) return DESTS.find((d) => d.id === id);
  return DESTS[0];
}

export function subOf(parts, dest) {
  const full = parts.join('/');
  let best = null, bestLen = -1;
  for (const s of dest.subs) {
    const k = s[0];
    const ok = k === '' ? full === '' : full === k || full.startsWith(k + '/');
    if (ok && k.length > bestLen) { best = s; bestLen = k.length; }
  }
  return best;
}

// every route with a human label (palette, recents, favourites)
export const ALL_PAGES = DESTS.flatMap((d) => d.subs.map(([k, l]) => ({ path: k, label: l, dest: d.label, icon: d.icon })));
export const labelOf = (path) => (ALL_PAGES.find((p) => p.path === path) || {}).label;

// ---- recents / favourites (separate key: never touches the training data store) ----
const KEY = 'sg-nav-v1';
function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } }
function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }

export function navState() { const o = load(); return { recent: o.recent || [], fav: o.fav || [] }; }

export function pushRecent(path) {
  if (labelOf(path) == null && path !== '') {
    // deep pages (a specific case, a drill) keep the nearest labelled parent
    const parts = path.split('/');
    while (parts.length && labelOf(parts.join('/')) == null) parts.pop();
    path = parts.join('/');
  }
  const o = load();
  o.recent = [path, ...(o.recent || []).filter((p) => p !== path)].slice(0, 8);
  save(o);
}

export function toggleFav(path) {
  const o = load();
  const f = o.fav || [];
  o.fav = f.includes(path) ? f.filter((p) => p !== path) : [...f, path].slice(-12);
  save(o);
  window.dispatchEvent(new Event('sg-nav'));
  return o.fav.includes(path);
}

export const isFav = (path) => navState().fav.includes(path);
