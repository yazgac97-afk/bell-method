// 11.6 the numbers written in the page descriptions must match the real content (counted by tools/inventory.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { PAGES } from '../src/pageinfo11.js';
import { inventory } from '../tools/inventory.mjs';
import { QUIZ, SCEN, CARDS } from '../src/okuma_data.js';

const inv = inventory;
const qBook = (b) => [...QUIZ, ...SCEN].filter((q) => q.book === b).length;
const cBook = (b) => CARDS.filter((c) => c.book === b).length;
const both = (k) => [PAGES[k].en[1], PAGES[k].tr[1]];
const fmtEN = (n) => n.toLocaleString('en-US'), fmtTR = (n) => n.toLocaleString('tr-TR');
const has = (k, n) => { const [en, tr] = both(k); assert.ok(en.includes(fmtEN(n)), `${k} EN: ${n} in “${en}”`); assert.ok(tr.includes(fmtTR(n)), `${k} TR: ${n} in “${tr}”`); };

test('studio: one public-domain painting per programme day', () => has('studio', inv.programme.studioWorks));
test('cards & tests: cards, questions and topics', () => { has('okuma', inv.cards); has('okuma', inv.questions); has('okuma', inv.topics); });
test('ask the books: card count', () => has('sor', inv.cards));
test('Ekman card count', () => has('ekman', inv.cardsByBook.ekman));
test('book pages: cards and book-test questions', () => {
  has('pease', cBook('pease')); has('pease', qBook('pease'));
  has('etkili', cBook('etkili')); has('etkili', qBook('etkili'));
  has('6mx', cBook('6mx')); has('6mx', qBook('6mx'));
  has('pandora', cBook('pb'));
});
test('gym: games', () => has('gym', inv.gym.games));
test('stats: games', () => has('stats', inv.gym.games));
