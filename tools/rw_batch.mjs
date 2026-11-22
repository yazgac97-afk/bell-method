// Prints the next batch of audited questions that still need a rewrite (giveaway / short why), with the
// best-matching source card text for grounding. Usage: node tools/rw_batch.mjs <size> [offset]
import { QUIZ, SCEN, CARDS } from '../src/okuma_data.js';
import { REWRITES } from '../src/qa/rewrites.js';
import { RW2 } from '../src/qa/rewrites2.js';
import { RW3 } from '../src/qa/rewrites3.js';
import { LINKS } from '../src/qa/links.js';
import fs from 'fs';
const A = JSON.parse(fs.readFileSync('tools/qa_audit.json'));
const RW = { ...RW2, ...REWRITES };
for (const [id, r] of Object.entries(RW3)) RW[id] = { ...(RW[id] || {}), ...r };
const all = Object.fromEntries([...QUIZ, ...SCEN].map((q) => [q.id, { ...q, ...(RW[q.id] || {}) }]));
const card = Object.fromEntries(CARDS.map((c) => [c.id, c]));
const need = A.issues.filter((x) => (x.f.includes('correct-option-longest-giveaway') || x.f.includes('all-none-of-the-above') || x.f.includes('question-too-short'))); // qa_audit.json already audits the merged (rewritten) items
const n = +process.argv[2] || 30, off = +process.argv[3] || 0;
console.log('remaining', need.length);
for (const x of need.slice(off, off + n)) {
  const q = all[x.id];
  const c = (LINKS[x.id] || []).slice(0, 2).map((id) => card[id]).filter(Boolean);
  console.log(`## ${q.id} a=${q.a}${q.scene ? '\nS: ' + q.scene : ''}\nQ: ${q.q}\nO: ${q.opts.map((o, i) => i + '=' + o).join(' | ')}\nW: ${q.why}\nC: ${c.map((k) => k.title + ': ' + k.back.slice(0, 120)).join(' || ')}`);
}
