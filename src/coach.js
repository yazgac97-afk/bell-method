// 11.7 AI coach shared by every module. The coach receives only what the screen knows: the module's own
// data and the verified answer key. It is told it has not seen any picture, must not contradict the
// answer key, and must say when the data does not contain something. Without an API key the sheet
// shows the module's local, data-derived text instead, labelled as such.
import { getKey, hasKey, fastModel, HEADERS, explainError } from './ai11.js';

export { hasKey };
export const COACH_ACTIONS = [
  ['missed', 'What did I miss?', 'Neyi kaçırdım?'],
  ['counter', 'Find counter-evidence', 'Karşı kanıt bul'],
  ['simplify', 'Simplify this step', 'Bu adımı sadeleştir'],
  ['example', 'A new example of the same idea', 'Aynı fikirde yeni bir örnek ver'],
  ['level', 'Assess my level', 'Seviyemi değerlendir'],
];
const TASK = {
  missed: 'Point out what the user missed or got wrong, using only the data. Name the exact item.',
  counter: 'Give the strongest evidence in the data that goes against the user\'s current conclusion. If there is none in the data, say so.',
  simplify: 'Explain this step again in simpler words, with one small worked example built from the given numbers.',
  example: 'Make up one new, short practice example of the same idea (clearly marked as invented) and give its answer.',
  level: 'Judge the user\'s level only from the attempt records given (counts, scores); name one thing to practise next. Do not guess beyond the records.',
};

export function coachSystem(lang) {
  return [
    'You are the coach inside Sherlock Gym, an observation and reasoning training app.',
    'You have NOT seen any picture, video or table: you receive the structured data the app holds and its verified answer key.',
    'Never contradict the answer key or the data. If something is not in the data, say you cannot tell from it.',
    'Do not infer personality, motives, profession or honesty from appearance. Keep what is observed apart from interpretation.',
    `Answer in ${lang === 'tr' ? 'Turkish' : 'English'}, at most 120 words, plain text, short sentences.`,
  ].join('\n');
}

export async function askCoach(action, ctx, lang, signal) {
  const key = getKey();
  if (!key) throw new Error('no-key');
  const payload = { module: ctx.module, task: TASK[action], screen: ctx.title, data: ctx.data, answer_key: ctx.key || null, records: ctx.records || null };
  const req = { model: fastModel(), max_tokens: 500, system: coachSystem(lang), messages: [{ role: 'user', content: `Request: ${action}\n${JSON.stringify(payload)}` }] };
  const res = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: HEADERS(key), body: JSON.stringify(req), signal });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(explainError(res.status, j));
  return (j.content || []).map((b) => b.text || '').join('').trim();
}
