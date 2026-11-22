// 9.0 information architecture: 18 numbered sections, each with its sub-pages (existing routes are kept).
export const SECTIONS = [
  { n: '01', id: 'cc', name: 'Command Center', path: '/', items: [['', 'Dashboard'], ['today', 'Daily program (classic)']] },
  { n: '02', id: 'train', name: "Today's Training", path: '/train', items: [['train', 'Training plan'], ['week', 'Weeks & days']] },
  { n: '03', id: 'academy', name: 'Observation Academy', path: '/week', items: [['studio', 'Art Observation Studio'], ['week', 'Bell Method lessons'], ['guide', 'Why it works']] },
  { n: '04', id: 'gym', name: 'Observation Gym', path: '/gym', items: [['gym', 'All games']] },
  { n: '05', id: 'behaviour', name: 'Human Behaviour Lab', path: '/okuma', items: [['okuma', 'Cards & tests'], ['lab/test', 'Live reading'], ['scene', 'Scene'], ['lab/review', 'Smart review']] },
  { n: '06', id: 'nonverbal', name: 'Nonverbal Communication', path: '/pease', items: [['pease', 'Pease · Body Language'], ['etkili', 'Etkili Beden Dili'], ['6mx', 'Chase Hughes · 6MX'], ['pandora', "Pandora's Box"]] },
  { n: '07', id: 'gaze', name: 'Gaze & Facial Expression', path: '/bakis', items: [['bakis', 'Gaze lab'], ['ekman', 'Ekman · Faces'], ['nlp', 'NLP eye movements']] },
  { n: '08', id: 'cases', name: 'Sherlock Case Files', path: '/lab/cases', items: [['lab/cases', 'Case files']] },
  { n: '09', id: 'bayes', name: 'Bayesian Reasoning Lab', path: '/bayes', items: [['bayes', 'Lessons'], ['bayes/practice', 'Practice'], ['bayes/sequence', 'Sequential updating'], ['bayes/correlated', 'Correlated evidence']] },
  { n: '10', id: 'field', name: 'Field Observation', path: '/field', items: [['field', 'Field notebook'], ['logs', 'Logs']] },
  { n: '11', id: 'calib', name: 'Prediction & Calibration', path: '/calib', items: [['calib', 'Queue'], ['calib/new', 'New prediction'], ['calib/stats', 'Calibration']] },
  { n: '12', id: 'memory', name: 'Memory & Attention', path: '/gym', items: [['gym', 'Memory & attention games']] },
  { n: '13', id: 'mentor', name: 'AI Investigative Mentor', path: '/ai', items: [['mentor', 'Mentor modes'], ['ai', 'AI reading'], ['sor', 'Ask the books']] },
  { n: '14', id: 'books', name: 'Books & Research', path: '/okuma', items: [['okuma', 'Library'], ['sor', 'Search with AI']] },
  { n: '15', id: 'journal', name: 'Personal Intelligence Journal', path: '/journal', items: [['journal', 'Journal']] },
  { n: '16', id: 'tree', name: 'Skill Tree', path: '/lab/tree', items: [['lab/tree', 'Skill tree']] },
  { n: '17', id: 'stats', name: 'Performance Analytics', path: '/stats', items: [['analytics', 'Analytics terminal'], ['stats', 'Stats'], ['lab/stats', 'Lab analytics'], ['trophies', 'Trophies']] },
  { n: '18', id: 'settings', name: 'Settings & Asset Manager', path: '/settings', items: [['settings', 'Settings'], ['settings/keys', 'Keyboard shortcuts'], ['videos', 'Clip library'], ['photos', 'Photo album'], ['board', 'Photo board']] },
];

export const TONES = [
  ['midnight', 'Midnight'],
  ['graphite', 'Graphite'],
  ['light', 'Light'],
  ['sepia', 'Sepia notebook'],
  ['system', 'System'],
];

export function applyTone(tone) {
  let t = tone || 'midnight';
  if (t === 'system') t = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'midnight';
  const base = t === 'light' || t === 'sepia' ? 'light' : 'dark';
  const el = document.documentElement;
  el.setAttribute('data-theme', base);
  if (t === 'graphite' || t === 'sepia') el.setAttribute('data-tone', t); else el.removeAttribute('data-tone');
  const m = document.querySelector('meta[name=theme-color]');
  if (m) m.setAttribute('content', { light: '#f4f0e7', sepia: '#efe4cc', graphite: '#121417' }[t] || '#0a0b0e');
}

// keep the legacy `theme` field (read by older screens) in step with the tone
export const themeOf = (tone) => (tone === 'light' || tone === 'sepia' ? 'light' : tone === 'system' ? 'system' : 'dark');
