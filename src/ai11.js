// 11.0 AI configuration: one place for the Claude API key, model choice and
// connection checks. The key stays in this device's local storage under its
// original name (so earlier setups keep working); it is never written into
// the training store, backups, exports or logs.
export const AI_KEY = 'bell-lexicon-key';
const BEST = 'sg-ai-best', FAST = 'sg-ai-fast', LIST = 'sg-ai-models';
export const DEFAULT_BEST = 'claude-sonnet-5-5';
export const DEFAULT_FAST = 'claude-haiku-5-5';

const ls = {
  get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} },
};
// Older builds stored the key JSON-encoded (Lexicon) while others stored it raw; accept both.
export const getKey = () => { let v = (ls.get(AI_KEY) || '').trim(); if (v.startsWith('"')) { try { v = String(JSON.parse(v)); } catch (e) {} } return v.trim(); };
export const hasKey = () => !!getKey();
export function setKey(v) { ls.set(AI_KEY, (v || '').trim() || null); window.dispatchEvent(new Event('sg-ai')); }
export function clearKey() { ls.set(AI_KEY, null); window.dispatchEvent(new Event('sg-ai')); }
export const bestModel = () => ls.get(BEST) || DEFAULT_BEST;
export const fastModel = () => ls.get(FAST) || DEFAULT_FAST;
export function setModels(best, fast) { if (best) ls.set(BEST, best); if (fast) ls.set(FAST, fast); window.dispatchEvent(new Event('sg-ai')); }
export function cachedModels() { try { return JSON.parse(ls.get(LIST) || 'null'); } catch (e) { return null; } }
export function openAiSettings() { location.hash = '#/settings'; setTimeout(() => { const el = document.getElementById('set-ai'); el && el.scrollIntoView({ block: 'start' }); }, 350); }
export const maskKey = (k) => (k ? `${k.slice(0, 7)}…${k.slice(-4)}` : '');

export const HEADERS = (key) => ({
  'content-type': 'application/json',
  'x-api-key': key,
  'anthropic-version': '2023-06-01',
  'anthropic-dangerous-direct-browser-access': 'true',
});

// Human-readable explanation of an HTTP/API failure (no key material in messages)
export function explainError(status, body) {
  const t = (body && body.error && body.error.type) || '';
  if (status === 0) return 'No connection to the Claude API. Check the internet connection.';
  if (status === 401 || t === 'authentication_error') return 'The API key was rejected. Check that it is complete and still active.';
  if (status === 403 || t === 'permission_error') return 'This key is not allowed to use that model or endpoint.';
  if (status === 404 || t === 'not_found_error') return 'The selected model was not found for this key. Choose another model.';
  if (status === 429 || t === 'rate_limit_error') return 'Rate limit reached. Wait a moment and try again.';
  if (status === 529 || t === 'overloaded_error') return 'The API is temporarily overloaded. Try again shortly.';
  if (status >= 500) return 'The API had a server error. Try again shortly.';
  return `Request failed (${status}${t ? ', ' + t : ''}).`;
}

// GET /v1/models — validates the key and returns the model ids this key can use
export async function listModels(key = getKey(), signal) {
  if (!key) return { ok: false, error: 'No API key saved.' };
  let res;
  try { res = await fetch('https://api.anthropic.com/v1/models?limit=100', { headers: HEADERS(key), signal }); }
  catch (e) { if (e.name === 'AbortError') return { ok: false, aborted: true }; return { ok: false, error: explainError(0) }; }
  let body = null; try { body = await res.json(); } catch (e) {}
  if (!res.ok) return { ok: false, status: res.status, error: explainError(res.status, body) };
  const models = ((body && body.data) || []).map((m) => ({ id: m.id, name: m.display_name || m.id }));
  ls.set(LIST, JSON.stringify({ at: Date.now(), models }));
  return { ok: true, models };
}
