// Extract user-visible strings from src: string literals, template quasis, JSX text.
import { parse } from '@babel/parser';
import fs from 'fs'; import path from 'path';
const files = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (/\.(jsx?|mjs)$/.test(f)) files.push(p); } })('src');
const out = new Map();
const norm = (s) => s.replace(/\s+/g, ' ').trim().replace(/\d+(?:[.,]\d+)?/g, '{n}');
function add(s, file) {
  const k = norm(s);
  if (!k || !/[A-Za-z]{2}/.test(k)) return;
  if (/^[a-z0-9_\-:./#\[\]=' ]+$/.test(k) && !/ /.test(k)) return; // ids, classes, routes
  if (/^(M|L|Q|C)[\d .,-]/.test(k)) return;
  if (/^[a-z\-]+( [a-z\-]+)+$/.test(k) && k.split(' ').every((w) => /^[a-z]+(-[a-z0-9]+)+$|^(btn|ghost|primary|sm|block|card|row|on|yes|no|done|kicker|muted|small|seg|chip|tag|icon|lit|ok|bad|wide|dim|right|wrong|opt|sym|wrap|played|got|cur|open|warm|brass|center|lbl|big|pct|x|cb)$/.test(w))) return;
  if (/^(https?:|data:|var\(|#[0-9a-f]{3}|rgba?\(|translate|rotate|scale)/.test(k)) return;
  if (/^[a-z]+(\.[a-z]+)+$/.test(k)) return;
  if (!out.has(k)) out.set(k, new Set());
  out.get(k).add(path.basename(file));
}
for (const f of files) {
  const code = fs.readFileSync(f, 'utf8');
  const ast = parse(code, { sourceType: 'module', plugins: ['jsx'] });
  (function visit(n, parent) {
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'ImportDeclaration' || n.type === 'ExportAllDeclaration') return;
    if (n.type === 'StringLiteral') {
      if (parent && (parent.type === 'JSXAttribute') && !['placeholder', 'title', 'aria-label', 'label'].includes(parent.name.name)) return;
      if (parent && parent.type === 'ObjectProperty' && parent.key === n) return;
      if (parent && parent.type === 'MemberExpression') return;
      add(n.value, f);
    } else if (n.type === 'TemplateLiteral') {
      add(n.quasis.map((q) => q.value.cooked).join('{n}'), f);
    } else if (n.type === 'JSXText') add(n.value, f);
    for (const k of Object.keys(n)) { if (k === 'loc' || k === 'start' || k === 'end') continue; const v = n[k];
      if (Array.isArray(v)) v.forEach((c) => visit(c, n)); else if (v && typeof v.type === 'string') visit(v, n); }
  })(ast.program, null);
}
const arr = [...out.entries()].map(([k, fs]) => ({ k, f: [...fs].join(',') }));
fs.writeFileSync('tools/strings.json', JSON.stringify(arr, null, 1));
console.log(arr.length, arr.reduce((a, x) => a + x.k.length, 0), 'chars');
const byf = {}; arr.forEach((x) => { byf[x.f] = (byf[x.f] || 0) + 1; }); console.log(byf);
