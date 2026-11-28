// 11.0 navigation model. Every 10.x destination and route is kept (nav10.js still
// drives section tabs, breadcrumbs and favourites); this file only adds grouping,
// descriptions and the configurable mobile bar.
export const GROUPS = [
  { id: 'workspace', label: 'Workspace', items: [
    { id: 'cc', label: 'Command Center', icon: 'home', path: '', match: ['', 'today'], desc: 'Today’s priorities, reviews and progress' },
    { id: 'train', label: 'Daily Training', icon: 'calendar', path: 'train', match: ['train', 'week', 'day', 'drill', 'guide'], desc: 'Training plan, weekly programme and drills' },
    { id: 'field', label: 'Field Notebook', icon: 'notebook', path: 'field', match: ['field'], desc: 'Real-world observations, facts vs. impressions' },
    { id: 'journal', label: 'Journal', icon: 'journal', path: 'journal', match: ['journal'], desc: 'Evening reflections and lessons' },
    { id: 'logs', label: 'Logs', icon: 'logs', path: 'logs', match: ['logs'], desc: 'Everything you have recorded, searchable' },
  ] },
  { id: 'labs', label: 'Training labs', items: [
    { id: 'gym', label: 'Observation Gym', icon: 'gym', path: 'gym', match: ['gym'], desc: '23 games for attention, speed, memory and judgment' },
    { id: 'art', label: 'Art Observation Studio', icon: 'frame', path: 'studio', match: ['studio'], desc: 'Seven-stage painting observation sessions' },
    { id: 'people', label: 'Human Behaviour', icon: 'person', path: 'okuma', match: ['okuma', 'lab/test', 'scene', 'lab/review', 'review', 'bakis', 'ekman', 'nlp'], desc: 'Cards, live reading, gaze, Ekman faces' },
    { id: 'cases', label: 'Sherlock Cases', icon: 'folder', path: 'lab/cases', match: ['lab/cases', 'lab/case'], desc: '12 case files: evidence, hypotheses, report' },
    { id: 'bayes', label: 'Bayesian Reasoning', icon: 'sigma', path: 'bayes', match: ['bayes'], desc: 'Priors, likelihood ratios, updating' },
    { id: 'calib', label: 'Predictions & Calibration', icon: 'trend', path: 'calib', match: ['calib'], desc: 'Forecasts, resolution, Brier score' },
  ] },
  { id: 'knowledge', label: 'Knowledge', items: [
    { id: 'library', label: 'Library', icon: 'book', path: 'pease', match: ['pease', 'etkili', '6mx', 'pandora', 'videos', 'photos', 'board'], desc: 'Books, clip library, photo album and board' },
    { id: 'ai', label: 'AI Coach', icon: 'spark', path: 'mentor', match: ['mentor', 'ai', 'sor'], desc: 'Mentor modes, AI reading, ask the books' },
  ] },
  { id: 'dev', label: 'Development', items: [
    { id: 'progress', label: 'Progress', icon: 'chart', path: 'stats', match: ['stats'], desc: 'Rank, XP, Brier, personal records' },
    { id: 'analytics', label: 'Analytics', icon: 'trend', path: 'analytics', match: ['analytics', 'lab/stats'], desc: 'Trends over time, error types' },
    { id: 'tree', label: 'Skill Tree', icon: 'tree', path: 'lab/tree', match: ['lab/tree'], desc: 'Mastery per skill and criteria' },
    { id: 'rewards', label: 'Rewards', icon: 'trophy', path: 'trophies', match: ['trophies'], desc: 'Badges, daily quests' },
  ] },
  { id: 'system', label: 'System', items: [
    { id: 'settings', label: 'Settings', icon: 'gear', path: 'settings', match: ['settings'], exact: true, desc: 'Appearance, AI, data and backup' },
    { id: 'keys', label: 'Keyboard Shortcuts', icon: 'keyboard', path: 'settings/keys', match: ['settings/keys'], desc: 'View and remap shortcuts' },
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
export const BOTTOM_DEFAULT = ['cc', 'train', 'labs', 'library'];
export const BOTTOM_CHOICES = [
  { id: 'labs', label: 'Labs', icon: 'lab', desc: 'All training labs' },
  ...ALL_ITEMS.filter((i) => i.id !== 'settings' && i.id !== 'keys' && i.id !== 'help'),
];
export const SHORT = { cc: 'Today', train: 'Train', labs: 'Labs', library: 'Library', people: 'People', gym: 'Gym', art: 'Art', ai: 'AI', field: 'Field', progress: 'Progress', cases: 'Cases', bayes: 'Bayes', calib: 'Predict', journal: 'Journal', logs: 'Logs', analytics: 'Stats', tree: 'Skills', rewards: 'Rewards' };
