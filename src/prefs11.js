// 11.0 appearance preferences: theme, accent, typography, density, motion.
// Stored inside settings (no schema change); legacy tone values keep working.
export const THEMES = [
  { id: 'spreader', label: 'Spreader (TT Autospreader)', light: false, sw: ['#000000', '#141414', '#F8F8F8', '#51DADC'] },
  { id: 'spreader-light', label: 'Spreader Light', light: true, sw: ['#FFFFFF', '#F8F8F8', '#212121', '#1A8284'] },
  { id: 'obsidian', label: 'Obsidian Dark', light: false, sw: ['#111318', '#181B21', '#F4F5F7', '#5686F5'] },
  { id: 'navy', label: 'Midnight Navy', light: false, sw: ['#0E1629', '#141E35', '#F2F5FA', '#6E9DFF'] },
  { id: 'graphite', label: 'Graphite', light: false, sw: ['#141414', '#222222', '#ECECEC', '#7EA6F7'] },
  { id: 'oled', label: 'OLED Black', light: false, sw: ['#000000', '#0B0B0C', '#F5F5F6', '#5C8DFF'] },
  { id: 'ivory', label: 'Ivory Light', light: true, sw: ['#F3F0E8', '#FFFFFF', '#1C1A16', '#2D5BC8'] },
  { id: 'hc-light', label: 'High Contrast Light', light: true, sw: ['#F2F3F5', '#FFFFFF', '#000000', '#0A4BD1'] },
  { id: 'hc-dark', label: 'High Contrast Dark', light: false, sw: ['#0A0A0A', '#0A0A0A', '#FFFFFF', '#8DB8FF'] },
  { id: 'system', label: 'System', light: null, sw: ['#111318', '#FFFFFF', '#F4F5F7', '#5686F5'] },
];
export const ACCENTS = [
  ['theme', 'Theme default', null], ['blue', 'Blue', '#5686F5'], ['teal', 'Teal', '#2FA898'], ['violet', 'Violet', '#8573F2'],
  ['amber', 'Amber', '#D49A45'], ['rose', 'Rose', '#E26A7D'], ['slate', 'Slate', '#8E99A9'],
];
// 10.x tone values → 11 themes (keeps each user's look as close as possible)
const LEGACY = { dark: 'obsidian', midnight: 'navy', graphite: 'graphite', light: 'hc-light', sepia: 'ivory' };
export const themeId = (tone) => (THEMES.some((t) => t.id === tone) ? tone : LEGACY[tone] || 'spreader');

export function resolveTheme(tone) {
  let id = themeId(tone);
  if (id === 'system') id = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'spreader-light' : 'spreader';
  return THEMES.find((t) => t.id === id);
}

export function applyAppearance(settings = {}, override) {
  const s = { ...settings, ...(override || {}) };
  const th = resolveTheme(s.tone || (s.theme === 'light' ? 'light' : s.theme === 'system' ? 'system' : 'dark'));
  const el = document.documentElement;
  el.setAttribute('data-ds', '11');
  el.setAttribute('data-sg-theme', th.id);
  el.setAttribute('data-theme', th.light ? 'light' : 'dark');
  el.removeAttribute('data-tone');
  const set = (k, v, def) => (v && v !== def ? el.setAttribute(k, v) : el.removeAttribute(k));
  set('data-sg-accent', s.accent, 'theme');
  set('data-sg-density', s.density, 'comfortable');
  set('data-sg-lh', s.lineHeight, 'normal');
  set('data-sg-readw', s.readWidth, 'normal');
  set('data-sg-uifont', s.uiFont, 'inter');
  set('data-sg-readfont', s.readFont, 'serif');
  set('data-sg-motion', s.motion, 'on');
  const scale = Math.min(1.4, Math.max(0.85, +s.textScale || 1));
  el.style.setProperty('--ui-scale', String(scale));
  el.style.fontSize = scale !== 1 ? `${Math.round(16 * scale)}px` : '';
  const m = document.querySelector('meta[name=theme-color]');
  if (m) m.setAttribute('content', th.sw[0]);
  return th;
}

export const themeOfId = (id) => (id === 'system' ? 'system' : (THEMES.find((t) => t.id === id) || {}).light ? 'light' : 'dark');
