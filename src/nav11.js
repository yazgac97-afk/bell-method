// 11.0 navigation model. Every 10.x destination and route is kept (nav10.js still
// drives section tabs, breadcrumbs and favourites); this file only adds grouping,
// descriptions and the configurable mobile bar.
// 11.1: fewer, clearer entries. "Today" (the Bell Method day) comes first; notes and
// progress are one entry each, with their pages as tabs. Every route still opens.
export const GROUPS = [
  { id: 'workspace', label: 'Daily', items: [
    { id: 'cc', label: 'Today', icon: 'home', path: '', match: ['', 'day', 'drill', 'week', 'train', 'guide'], desc: 'Today’s painting, assignment and the four daily drills' },
    { id: 'field', label: 'Notebook', icon: 'notebook', path: 'field', match: ['field', 'journal', 'logs'], desc: 'Field notes, journal and everything you recorded' },
    { id: 'progress', label: 'Overview & progress', icon: 'chart', path: 'cc', match: ['cc', 'today', 'stats', 'analytics', 'lab/stats', 'lab/tree', 'trophies'], desc: 'Reviews due, rank, statistics, skill tree, trophies' },
  ] },
  { id: 'labs', label: 'Training labs', items: [
    { id: 'obs', label: 'Observation Lab', icon: 'lens', path: 'obs', match: ['obs'], desc: 'Endless generated scenes and tables with full answer review' },
    { id: 'gym', label: 'Observation Gym', icon: 'gym', path: 'gym', match: ['gym'], desc: '23 games for attention, speed, memory and judgment' },
    { id: 'art', label: 'Art Observation Studio', icon: 'frame', path: 'studio', match: ['studio'], desc: 'Seven-stage painting observation sessions' },
    { id: 'people', label: 'Human Behaviour', icon: 'person', path: 'okuma', match: ['okuma', 'lab/test', 'scene', 'lab/review', 'review', 'bakis', 'ekman', 'nlp'], desc: 'Cards, live reading, gaze, Ekman faces' },
    { id: 'cases', label: 'Sherlock Cases', icon: 'folder', path: 'lab/cases', match: ['lab/cases', 'lab/case'], desc: '12 case files: evidence, hypotheses, report' },
    { id: 'bayes', label: 'Bayesian Reasoning', icon: 'sigma', path: 'bayes', match: ['bayes'], desc: 'Priors, likelihood ratios, updating' },
    { id: 'calib', label: 'Predictions & Calibration', icon: 'target', path: 'calib', match: ['calib'], desc: 'Forecasts, resolution, Brier score' },
  ] },
  { id: 'knowledge', label: 'Knowledge', items: [
    { id: 'library', label: 'Library', icon: 'book', path: 'pease', match: ['pease', 'etkili', '6mx', 'pandora', 'videos', 'photos', 'board'], desc: 'Books, clip library, photo album and board' },
    { id: 'ai', label: 'AI Coach', icon: 'spark', path: 'mentor', match: ['mentor', 'ai', 'sor'], desc: 'Mentor modes, AI reading, ask the books' },
  ] },
  { id: 'system', label: 'System', items: [
    { id: 'settings', label: 'Settings', icon: 'gear', path: 'settings', match: ['settings'], desc: 'Appearance, AI, data, backup and keyboard' },
    { id: 'help', label: 'Help', icon: 'help', path: 'help', match: ['help'], desc: 'How Sherlock Gym works' },
  ] },
];
export const ALL_ITEMS = GROUPS.flatMap((g) => g.items.map((i) => ({ ...i, group: g.id })));

// longest matching prefix wins (so settings/keys beats settings)
export function activeItem(path) {
  let best = null, len = -1;
  for (const it of ALL_ITEMS) {
    for (const m of it.match) {
      const ok = m === '' ? path === '' : path === m || path.startsWith(m + '/');
      if (ok && m.length > len) { best = it; len = m.length; }
    }
  }
  return best;
}

// mobile bottom bar: up to 4 configurable destinations + More
export const BOTTOM_DEFAULT = ['cc', 'labs', 'field', 'library'];
export const BOTTOM_CHOICES = [
  { id: 'labs', label: 'Labs', icon: 'lab', desc: 'All training labs' },
  ...ALL_ITEMS.filter((i) => i.id !== 'settings' && i.id !== 'help'),
];
export const SHORT = { cc: 'Today', obs: 'Observe', field: 'Notebook', train: 'Train', labs: 'Labs', library: 'Library', people: 'People', gym: 'Gym', art: 'Art', ai: 'AI', progress: 'Progress', cases: 'Cases', bayes: 'Bayes', calib: 'Predict', journal: 'Journal', logs: 'Logs', analytics: 'Stats', tree: 'Skills', rewards: 'Rewards' };
