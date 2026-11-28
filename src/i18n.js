// 10.0 i18n: render-time translation (no DOM observation).
// Source strings are English and act as message keys into the TR dictionaries
// (i18n_tr.js, i18n_tr9.js, i18n_tr10.js). Translation happens while Preact creates
// virtual nodes, before anything reaches the DOM: text children of host elements and
// the placeholder / title / aria-label / alt attributes are looked up per render.
// Switching language just re-renders the tree, so component state (timers, inputs,
// zoom, scroll, chat) is untouched. Numbers are matched as {n}; {s} matches any text.
// Code that builds strings outside JSX (document.title, confirm()) calls tr() directly.
import { TR as TR0 } from './i18n_tr.js';
import { TR9 } from './i18n_tr9.js';
import { TR10 } from './i18n_tr10.js';
import { TR11 } from './i18n_tr11.js';
import { options } from 'preact';
const TR = { ...TR0, ...TR9, ...TR10, ...TR11 };

const NUM = /\d+(?:[.,]\d+)?/g;
let dict = null;
let patterns = [];
const misses = new Set();

function esc(s) { return s.replace(/[.*+?^$()|[\]\\]/g, '\\$&'); }
function build() {
  dict = TR;
  patterns = Object.keys(TR).filter((k) => k.includes('{s}')).map((k) => {
    const types = [];
    const re = esc(k).replace(/\\?\{(n|s)\\?\}/g, (m, t) => { types.push(t); return t === 'n' ? '(\\d+(?:[.,]\\d+)?)' : '(.+?)'; });
    return { re: new RegExp('^' + re + '$'), types, tr: TR[k], len: k.length, joiner: TR[k] === k };
  }).sort((a, b) => b.len - a.len);
}
function fill(tpl, vals) {
  if (/\{\d\}/.test(tpl)) return tpl.replace(/\{(\d)\}/g, (m, i) => vals[i - 1] ?? '');
  let i = 0;
  return tpl.replace(/\{(n|s)\}/g, () => vals[i++] ?? '');
}
export function t(core, depth = 0) {
  if (!dict) build();
  if (!core) return null;
  // Turkish writes the percent sign first: "40%" → "%40", "12.5%" → "%12,5"
  const pc = core.match(/^([+−-]?)(\d+(?:[.,]\d+)?)%$/);
  if (pc) return `${pc[1]}%${pc[2].replace('.', ',')}`;
  if (!/[A-Za-z]/.test(core)) return null;
  if (dict[core] != null) return dict[core];
  const nums = core.match(NUM);
  if (nums) { const k = core.replace(NUM, '{n}'); if (dict[k] != null) return fill(dict[k], nums); }
  // icon / number prefix, e.g. "◫ Kim's Game" or "1 · ☺ Witness"
  const pm = core.match(/^([^A-Za-z]+?\s)([A-Za-z].*)$/);
  if (pm && depth < 3) { const r = t(pm[2], depth + 1); if (r != null && r !== pm[2]) return pm[1] + r; }
  if (depth < 2) {
    for (const p of patterns) {
      const m = core.match(p.re);
      if (!m) continue;
      // a joiner such as "{s} · {s}" only counts when every text part translates;
      // otherwise the caller falls back to translating the pieces one by one
      if (p.joiner && m.slice(1).some((v, i) => p.types[i] === 's' && /[A-Za-z]{2}/.test(v) && t(v.trim(), depth + 1) == null)) continue;
      const vals = m.slice(1).map((v, i) => (p.types[i] === 's' ? (t(v.trim(), depth + 1) ?? v) : v));
      const r = fill(p.tr, vals);
      if (r === core) continue; // a generic joiner that translated nothing: keep looking
      return r;
    }
  }
  return null;
}

// ---------------- render-time layer ----------------
let lang = 'en';
const cache = new Map();
export function getLang() { return lang; }
export const isTR = () => lang === 'tr';

/** Translate one UI string (keeps surrounding whitespace). Returns the input when no entry exists. */
export function tr(s) {
  if (lang !== 'tr' || typeof s !== 'string') return s;
  const out = core(s);
  return out == null ? s : out;
}
function core(s) {
  const c = s.replace(/\s+/g, ' ').trim();
  if (!c) return null;
  let out = cache.get(c);
  if (out === undefined) {
    out = t(c);
    cache.set(c, out);
    if (out == null && /[A-Za-z]{2}/.test(c)) misses.add(c);
  }
  if (out == null) return null;
  const lead = /^\s/.test(s) ? ' ' : '', trail = /\s$/.test(s) ? ' ' : '';
  return lead + out + trail;
}

const prim = (x) => typeof x === 'string' || typeof x === 'number';
// translate runs of adjacent primitives (e.g. ["Scored ", 3, " of ", 5]) as one message,
// falling back to the individual strings.
function trKids(ch) {
  if (typeof ch === 'string') { const o = core(ch); return o == null ? ch : o; }
  if (!Array.isArray(ch)) return ch;
  const out = [];
  let run = [];
  const flush = () => {
    if (!run.length) return;
    if (run.some((x) => typeof x === 'string')) {
      const joined = run.join('');
      const o = run.length > 1 ? core(joined) : null;
      if (o != null) out.push(o);
      else run.forEach((x) => { if (typeof x === 'string') { const y = core(x); out.push(y == null ? x : y); } else out.push(x); });
    } else out.push(...run);
    run = [];
  };
  for (const x of ch) {
    if (prim(x)) run.push(x);
    else { flush(); out.push(Array.isArray(x) ? trKids(x) : x); }
  }
  flush();
  return out;
}

const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
const SKIP = new Set(['script', 'style', 'textarea', 'code', 'pre']);
let notr = 0; // >0 while diffing inside a [data-notr] subtree

function restore(ch) {
  if (Array.isArray(ch)) { ch.forEach(restore); return; }
  if (!ch || typeof ch !== 'object' || !ch.props) return;
  const o = ch.sgo;
  if (o) { ch.props.children = o.c; for (const a in o.a) ch.props[a] = o.a[a]; ch.sgo = null; }
  restore(ch.props.children);
}

const prevVnode = options.vnode, prevDiff = options.__b, prevDiffed = options.diffed;
options.vnode = (v) => {
  if (lang === 'tr' && typeof v.type === 'string' && v.props && typeof v.props === 'object') {
    const p = v.props;
    if (p['data-notr'] != null) restore(p.children);
    else if (!notr && v.type !== 'script' && v.type !== 'style') {
      let rec = null;
      // textarea / code / pre: keep the content as typed, but still translate placeholder, title and labels
      if (!SKIP.has(v.type) && p.children != null && !p.dangerouslySetInnerHTML) {
        const n = trKids(p.children);
        if (n !== p.children) { rec = { c: p.children, a: {} }; p.children = n; }
      }
      for (const a of ATTRS) {
        if (typeof p[a] !== 'string') continue;
        const o = core(p[a]);
        if (o != null && o !== p[a]) { rec = rec || { c: p.children, a: {} }; rec.a[a] = p[a]; p[a] = o; }
      }
      if (rec) v.sgo = rec;
    }
  }
  if (prevVnode) prevVnode(v);
};
options.__b = (v) => {
  if (v && v.props && typeof v.type === 'string' && v.props['data-notr'] != null) notr++;
  if (prevDiff) prevDiff(v);
};
options.diffed = (v) => {
  if (v && v.props && typeof v.type === 'string' && v.props['data-notr'] != null && notr > 0) notr--;
  if (prevDiffed) prevDiffed(v);
};

/** Set the UI language. Call before rendering; the next render uses it. Never reloads. */
export function setLang(l) {
  const n = l === 'tr' ? 'tr' : 'en';
  document.documentElement.lang = n;
  if (n === lang) return;
  lang = n;
  notr = 0;
}
// kept for older call sites
export function startI18n(l) { setLang(l); }
if (typeof window !== 'undefined') window.__i18nMisses = misses;
