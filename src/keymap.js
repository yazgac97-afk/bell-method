// Configurable global shortcuts. Stored overrides live in settings.keymap { action: 'ctrl+n' }.
// Exercise keys (Space, R, S, H, N inside an exercise) are handled by the ExerciseShell first.
export const ACTIONS = [
  ['palette', 'ctrl+k', 'Command palette'],
  ['search', 'ctrl+f', 'Search (command palette)'],
  ['newObs', 'ctrl+n', 'New field observation'],
  ['newPred', 'ctrl+p', 'New prediction'],
  ['journal', 'ctrl+j', 'Quick journal'],
  ['save', 'ctrl+s', 'Save (main button)'],
  ['submit', 'ctrl+enter', 'Submit (main button)'],
  ['next', 'n', 'Next recommended exercise'],
  ['theme', 'd', 'Switch visual mode'],
  ['lexicon', 'l', 'Language tools'],
  ['focus', 'f', 'Focus mode'],
  ['help', '?', 'Shortcut guide'],
  ['home', '1', 'Command Center'],
  ['train', '2', "Today's training"],
  ['gym', '3', 'Observation Gym'],
  ['behaviour', '4', 'Human Behaviour Lab'],
  ['calib', '5', 'Prediction & Calibration'],
  ['bayes', '6', 'Bayesian Reasoning Lab'],
  ['gaze', '7', 'Gaze lab'],
  ['field', '8', 'Field notebook'],
  ['stats', '9', 'Performance analytics'],
  ['settings', 's', 'Settings'],
  ['workout', 'w', "Today's gym workout"],
  ['trophies', 't', 'Trophies'],
];
export const DEFAULTS = Object.fromEntries(ACTIONS.map(([a, k]) => [a, k]));
// keys a user may not take away from the browser / text editing
export const RESERVED = ['ctrl+c', 'ctrl+v', 'ctrl+x', 'ctrl+z', 'ctrl+y', 'ctrl+a', 'ctrl+w', 'ctrl+t', 'ctrl+r', 'ctrl+l', 'escape', 'tab', 'enter', 'backspace'];

export function keyOf(e) {
  const k = e.key === ' ' ? 'space' : e.key.length === 1 ? e.key.toLowerCase() : e.key.toLowerCase();
  if (['control', 'shift', 'alt', 'meta'].includes(k)) return null;
  const mods = [];
  if (e.ctrlKey || e.metaKey) mods.push('ctrl');
  if (e.altKey) mods.push('alt');
  // shift is part of symbols like '?', keep it only for letters/named keys
  if (e.shiftKey && /^[a-z0-9]$|^f\d+$|^(arrow\w+|space)$/.test(k)) mods.push('shift');
  return [...mods, k].join('+');
}

export function keymapOf(settings) { return { ...DEFAULTS, ...((settings && settings.keymap) || {}) }; }
export function actionFor(km, combo) { return Object.keys(km).find((a) => km[a] === combo) || null; }
export function conflicts(km) {
  const seen = {}, out = [];
  Object.entries(km).forEach(([a, k]) => { if (!k) return; if (seen[k]) out.push([seen[k], a, k]); else seen[k] = a; });
  return out;
}
export const pretty = (k) => (k || '—').split('+').map((p) => (p === 'ctrl' ? 'Ctrl' : p === 'shift' ? 'Shift' : p === 'alt' ? 'Alt' : p === 'space' ? 'Space' : p.length === 1 ? p.toUpperCase() : p[0].toUpperCase() + p.slice(1))).join(' + ');
