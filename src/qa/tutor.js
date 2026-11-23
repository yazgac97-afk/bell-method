// AI tutor + AI question generation. The Claude API key stays on this device
// (same key as the Lexicon tool). Every call is grounded in the app's own source cards
// and every output is checked before it is shown or stored.
import { getLang } from '../i18n.js';
import { LEVELS } from './engine.js';

export const AI_KEY = 'bell-lexicon-key';
const key = () => { try { return localStorage.getItem(AI_KEY) || ''; } catch (e) { return ''; } };

const RULES = `Rules:
- Use ONLY the source cards given. If they do not support something, say so; never invent books, studies, page numbers or quotes.
- Behaviour is evidence, not proof: never say a single cue proves lying, hidden intent or romantic interest; eye direction is not a lie detector.
- Separate what is observed from what is inferred; mention context, clusters and baseline where relevant.`;

async function call(system, user, max = 900) {
  const k = key();
  if (!k) return { ok: false, text: 'AI needs your Claude API key. Enter it once in the language tool (Aa); it is stored only on this device.' };
  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': k, 'anthropic-version': '2023-06-01', 'content-type': 'application/json', 'anthropic-dangerous-direct-browser-access': 'true' },
      body: JSON.stringify({ model: 'claude-sonnet-5-5', max_tokens: max, system, messages: [{ role: 'user', content: user }] }),
    });
    const j = await res.json();
    const text = j.content ? j.content.map((b) => b.text || '').join('') : (j.error && j.error.message) || 'No answer.';
    return { ok: !!j.content, text };
  } catch (e) { return { ok: false, text: 'Connection error: ' + e.message }; }
}

const CERT = /(kesinlikle yalan|kesin olarak yalan|yalan söylediğini kanıtlar|proves (he|she|they) (is|are) lying|definitely lying|kesinlikle (hoşlan|ilgi))/i;
const INVENTED = /(sayfa \d+|page \d+|ISBN|doi:|\(\d{4}\) çalışma)/i;
export function checkText(t) {
  const f = [];
  if (CERT.test(t)) f.push('certainty-language');
  if (INVENTED.test(t)) f.push('possible-invented-reference');
  return f;
}

const cardText = (cards) => cards.map((c, i) => `[${i + 1}] ${c.title} (${c.src}): ${c.back}${c.context ? ' ' + c.context : ''}`).join('\n');

export async function askTutor(sq, pick, cards) {
  const tr = getLang() === 'tr';
  const sys = `You are the tutor of a behaviour-reading training app. Answer in ${tr ? 'natural Turkish' : 'English'}. ${RULES}
Explain in plain, simple language for someone who did not understand the short explanation, with these headed sections: (1) the idea in one or two sentences, (2) what the source cards say, citing card numbers like [1], (3) why the best-supported answer follows from that, step by step, (4) for EACH other option why it is weaker, (5) if the learner chose a wrong option, the exact misunderstanding behind that choice, (6) one everyday example of the idea, (7) one line to remember. 250–400 words.`;
  const user = `${sq.context ? 'Scene: ' + sq.context + '\n' : ''}Question: ${sq.question}
Options:\n${sq.options.map((o, i) => `${String.fromCharCode(65 + i)}. ${o.t}${o.ok ? '  (best-supported)' : ''}`).join('\n')}
Learner chose: ${sq.options[pick] ? sq.options[pick].t : 'nothing'}
Source reference: ${sq.source.ref}
Source cards:\n${cardText(cards) || '(none linked)'}`;
  const r = await call(sys, user);
  if (!r.ok) return r;
  const flags = checkText(r.text);
  return { ok: true, text: r.text, flags, t: Date.now() };
}

// ---------------- AI question generation with validation ----------------
const FORBID = [/göz(ler)? (sola|sağa|yukarı).{0,30}(yalan|uydur)/i, /eye(s)? (left|right|up).{0,30}(lie|lying)/i, /tek (bir )?(hareket|jest).{0,20}(kanıtlar|kesin)/i, /kesinlikle (yalan|hoşlan|ilgi)/i];
const norm = (s) => (s || '').toLocaleLowerCase('tr').replace(/[^\p{L}\p{N} ]/gu, ' ');
const words = (s) => new Set(norm(s).split(/\s+/).filter((w) => w.length > 3));

/** Validate one generated MCQ against its source cards. Returns a list of problems (empty = accepted). */
export function validateGenerated(q, cards) {
  const p = [];
  if (!q || typeof q !== 'object') return ['not an object'];
  if (!q.q || q.q.length < 20) p.push('question missing or too short');
  if (!Array.isArray(q.opts) || q.opts.length !== 4) p.push('needs exactly 4 options');
  else {
    if (new Set(q.opts.map((o) => norm(o).trim())).size !== 4) p.push('duplicate options');
    if (!(Number.isInteger(q.a) && q.a >= 0 && q.a < 4)) p.push('answer index out of range');
    else {
      const L = q.opts.map((o) => o.length);
      const others = L.filter((_, i) => i !== q.a);
      if (L[q.a] > 1.6 * (others.reduce((a, b) => a + b, 0) / 3)) p.push('correct option much longer than the others');
      const src = words(cards.map((c) => c.back + ' ' + c.title + ' ' + (c.context || '')).join(' '));
      const ans = [...words(q.opts[q.a] + ' ' + (q.why || ''))];
      const hit = ans.filter((w) => src.has(w) || [...src].some((s) => s.startsWith(w.slice(0, 5)))).length;
      if (hit < 2) p.push('answer/explanation not grounded in the source cards');
    }
    if (q.opts.some((o) => /hepsi|hiçbiri|all of the above|none of the above/i.test(o))) p.push('all/none-of-the-above option');
  }
  if (!q.why || q.why.length < 40) p.push('explanation too short');
  if (!q.wrong || typeof q.wrong !== 'object' || Object.keys(q.wrong).length < 3) p.push('needs a reason for each wrong option');
  const all = [q.scene, q.q, ...(q.opts || []), q.why, ...Object.values(q.wrong || {})].join(' ');
  for (const re of FORBID) if (re.test(all)) p.push('forbidden claim (single cue as proof / eye direction as lie detector)');
  if (INVENTED.test(all)) p.push('possible invented reference');
  return p;
}

export async function generateQuestions(cards, n = 4, level = 3) {
  const tr = getLang() === 'tr';
  const sys = `You write multiple-choice training questions for a behaviour-reading app, in ${tr ? 'natural Turkish' : 'English'}. ${RULES}
Return ONLY a JSON array. Each item: {"scene": optional short realistic situation, "q": question that names the source ("Kitaba göre…"),
"opts": [4 options of similar length and specificity], "a": index of the best-supported option, "why": 1-3 sentence explanation from the cards,
"wrong": {"<index>": "why this option is weaker, from the cards"} for every wrong option, "remember": one short line, "card": number of the main source card}.
No "all/none of the above". Distractors must be plausible but clearly contradicted or unsupported by the cards.`;
  const L = LEVELS[Math.min(5, Math.max(1, level)) - 1];
  const r = await call(sys, `Write ${n} questions at difficulty ${L.n}/5 (${L.l}: ${L.d}) from these source cards:\n${cardText(cards)}`, 2600);
  if (!r.ok) return { ok: false, text: r.text, accepted: [], rejected: [] };
  let arr = [];
  try { arr = JSON.parse(r.text.slice(r.text.indexOf('['), r.text.lastIndexOf(']') + 1)); } catch (e) { return { ok: false, text: 'The AI did not return valid JSON.', accepted: [], rejected: [] }; }
  const accepted = [], rejected = [];
  for (const q of arr) {
    const main = cards[(q.card || 1) - 1] || cards[0];
    const probs = validateGenerated(q, cards);
    if (probs.length) rejected.push({ q, probs });
    else accepted.push({ ...q, id: 'gen-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6), book: main.book, topic: main.topic, src: main.src, cardIds: cards.map((c) => c.id), origin: 'ai', difficulty: L.n, t: new Date().toISOString() });
  }
  return { ok: true, accepted, rejected };
}
