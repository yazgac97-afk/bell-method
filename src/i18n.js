// Runtime UI translation. The app is written in English; when the language is Turkish,
// a MutationObserver translates every rendered text run, placeholder and title through
// a dictionary. Numbers are matched as {n}; {s} in a key matches any text (translated too).
import { TR as TR0 } from './i18n_tr.js';
import { TR9 } from './i18n_tr9.js';
const TR = { ...TR0, ...TR9 };

const NUM = /\d+(?:[.,]\d+)?/g;
let dict = null;
let patterns = [];
let active = false;
const orig = new WeakMap(); // text node -> { o: original, w: written }
const attrOrig = new WeakMap(); // element -> { attr: { o, w } }
const misses = new Set();

function esc(s) { return s.replace(/[.*+?^$()|[\]\\]/g, '\\$&'); }
function build() {
  dict = TR;
  patterns = Object.keys(TR).filter((k) => k.includes('{s}')).map((k) => {
    const types = [];
    const re = esc(k).replace(/\\?\{(n|s)\\?\}/g, (m, t) => { types.push(t); return t === 'n' ? '(\\d+(?:[.,]\\d+)?)' : '(.+?)'; });
    return { re: new RegExp('^' + re + '$'), types, tr: TR[k], len: k.length };
  }).sort((a, b) => b.len - a.len);
}
function fill(tpl, vals) {
  if (/\{\d\}/.test(tpl)) return tpl.replace(/\{(\d)\}/g, (m, i) => vals[i - 1] ?? '');
  let i = 0;
  return tpl.replace(/\{(n|s)\}/g, () => vals[i++] ?? '');
}
export function t(core, depth = 0) {
  if (!dict) build();
  if (!core || !/[A-Za-z]/.test(core)) return null;
  if (dict[core] != null) return dict[core];
  const nums = core.match(NUM);
  if (nums) { const k = core.replace(NUM, '{n}'); if (dict[k] != null) return fill(dict[k], nums); }
  // icon / number prefix, e.g. "◫ Kim's Game" or "1 · ☺ Witness"
  const pm = core.match(/^([^A-Za-z]+?\s)([A-Za-z].*)$/);
  if (pm && depth < 3) { const r = t(pm[2], depth + 1); if (r != null) return pm[1] + r; }
  if (depth < 2) {
    for (const p of patterns) {
      const m = core.match(p.re);
      if (!m) continue;
      const vals = m.slice(1).map((v, i) => (p.types[i] === 's' ? (t(v.trim(), depth + 1) ?? v) : v));
      return fill(p.tr, vals);
    }
  }
  return null;
}
function translateRun(nodes) {
  const os = nodes.map((n) => { const r = orig.get(n); if (r && n.data === r.w) return r.o; orig.set(n, { o: n.data, w: null }); return n.data; });
  const full = os.join('');
  const core = full.replace(/\s+/g, ' ').trim();
  const out = t(core);
  if (out == null) { if (core && /[A-Za-z]{2}/.test(core)) misses.add(core); return; }
  const lead = /^\s/.test(full) ? ' ' : '', trail = /\s$/.test(full) && full.trim() ? ' ' : '';
  nodes.forEach((n, i) => {
    const w = i === 0 ? lead + out + trail : '';
    if (n.data !== w) n.data = w;
    orig.set(n, { o: os[i], w });
  });
}
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'SELECT', 'svg', 'SVG']);
function walk(el) {
  if (!el || el.nodeType !== 1 || SKIP.has(el.tagName) || el.closest('[data-notr]')) return;
  let run = [];
  const flush = () => { if (run.length) translateRun(run); run = []; };
  for (const c of el.childNodes) {
    if (c.nodeType === 3) run.push(c);
    else { flush(); if (c.nodeType === 1) walk(c); }
  }
  flush();
  for (const a of ['placeholder', 'title', 'aria-label']) {
    if (!el.hasAttribute(a)) continue;
    const cur = el.getAttribute(a);
    const m = attrOrig.get(el) || {};
    const rec = m[a];
    const o = rec && rec.w === cur ? rec.o : cur;
    const out = t(o.replace(/\s+/g, ' ').trim());
    if (out != null && out !== cur) { el.setAttribute(a, out); m[a] = { o, w: out }; attrOrig.set(el, m); }
  }
}
let queued = new Set();
function schedule(el) { if (el) queued.add(el); }
function drain() { const q = queued; queued = new Set(); q.forEach((e) => e.isConnected && walk(e)); }
export function startI18n(lang) {
  document.documentElement.lang = lang === 'tr' ? 'tr' : 'en';
  if (lang !== 'tr' || active) return;
  active = true;
  walk(document.body);
  new MutationObserver((ms) => {
    for (const m of ms) {
      if (m.type === 'characterData') { const r = orig.get(m.target); if (r && m.target.data === r.w) continue; schedule(m.target.parentElement); }
      else if (m.type === 'attributes') { const r = (attrOrig.get(m.target) || {})[m.attributeName]; if (r && m.target.getAttribute(m.attributeName) === r.w) continue; schedule(m.target); }
      else schedule(m.target);
    }
    drain();
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title', 'aria-label'] });
  window.__i18nMisses = misses;
}
export const isTR = () => document.documentElement.lang === 'tr';
