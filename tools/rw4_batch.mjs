// Items whose wrong options still have no authored reason. Usage: node tools/rw4_batch.mjs <size> <offset>
import { QUIZ, SCEN, CARDS } from '../src/okuma_data.js';
import { REWRITES } from '../src/qa/rewrites.js';
import { RW2 } from '../src/qa/rewrites2.js';
import { RW3 } from '../src/qa/rewrites3.js';
import { RW4 } from '../src/qa/rewrites4.js';
import { LINKS } from '../src/qa/links.js';
const RW = { ...RW2, ...REWRITES };
for (const R of [RW3, RW4]) for (const [id, r] of Object.entries(R)) RW[id] = { ...(RW[id] || {}), ...r };
const card = Object.fromEntries(CARDS.map((c) => [c.id, c]));
const need = [...QUIZ, ...SCEN].map((q) => ({ ...q, ...(RW[q.id] || {}) })).filter((q) => !q.wrong);
const n = +process.argv[2] || 40, off = +process.argv[3] || 0;
console.log('remaining', need.length);
for (const q of need.slice(off, off + n)) {
  const c = (LINKS[q.id] || []).slice(0, 1).map((id) => card[id]).filter(Boolean)[0];
  console.log(`#${q.id} a${q.a}|${q.scene ? 'S:' + q.scene.slice(0, 160) + '|' : ''}${q.q}|${q.opts.map((o, i) => i + ')' + o).join(' ')}|W:${q.why}${c ? '|C:' + c.back.slice(0, 170) : ''}`);
}
