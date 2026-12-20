import { bestModel, fastModel , getKey, setKey as setAiKey, clearKey } from '../ai11.js';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Icon, toast } from './ui.jsx';

// Floating AI dictionary · translator · grammar corrector · verb conjugator.
// Calls the Claude API directly with the user's own key (stored only on this device).

const LANGS = [
  ['en', 'English'],
  ['fr', 'Français'],
  ['es', 'Español'],
  ['it', 'Italiano'],
  ['tr', 'Türkçe'],
];
const LNAME = { en: 'English', fr: 'French', es: 'Spanish', it: 'Italian', tr: 'Turkish' };
const FLAG = { en: 'EN', fr: 'FR', es: 'ES', it: 'IT', tr: 'TR' };
const MODES = [
  ['translate', 'Translate'],
  ['dict', 'Dictionary'],
  ['grammar', 'Grammar'],
  ['conj', 'Conjugate'],
];
const MODELS = [
  [fastModel(), 'Fast'],
  [bestModel(), 'Best'],
];
const KEY_STORE = 'bell-lexicon-key';
const PREF_STORE = 'bell-lexicon-prefs';
const HIST_STORE = 'bell-lexicon-history';

function lsGet(k, d) {
  try {
    const v = localStorage.getItem(k);
    return v == null ? d : JSON.parse(v);
  } catch (e) {
    return d;
  }
}
function lsSet(k, v) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch (e) {}
}

function systemPrompt(mode, from, to, explain) {
  const ex = LNAME[explain];
  const base = `You are a precise multilingual language assistant (English, French, Spanish, Italian, Turkish). Reply with ONE JSON object only — no markdown fences, no text outside the JSON. Write all explanations and notes in ${ex}.`;
  if (mode === 'translate')
    return `${base}
Translate the user's text from ${LNAME[from]} into ${LNAME[to]}. Keep meaning, tone and register; sound natural to a native speaker.
JSON shape: {"translation": string, "alternatives": [{"label": string (e.g. "more formal", "casual"), "text": string}] (0-2 items), "notes": [string] (0-3 short notes on idioms, register or false friends)}`;
  if (mode === 'dict')
    return `${base}
The user gives a word or short expression in ${LNAME[from]}. Give its dictionary entry with meanings in ${LNAME[to]}.
JSON shape: {"headword": string, "pos": string, "gender": string or null (for nouns in French/Spanish/Italian: "m"/"f"), "pronunciation": string (IPA if known), "senses": [{"meaning": string (in ${LNAME[to]}), "examples": [{"src": string (sentence in ${LNAME[from]}), "tgt": string (its ${LNAME[to]} translation)}]}] (1-4 senses, 1-2 examples each), "synonyms": [string] (in ${LNAME[from]}), "notes": [string]}`;
  if (mode === 'grammar')
    return `${base}
The user wrote a text in ${LNAME[to]}. Correct spelling, grammar, agreement, accents, verb tenses and word choice; keep their meaning and style. If it is already correct, return it unchanged with an empty changes list.
JSON shape: {"corrected": string, "changes": [{"from": string, "to": string, "why": string (short rule, in ${ex})}], "verdict": string (one short sentence in ${ex})}`;
  return `${base}
The user gives a verb (in any language). Conjugate the corresponding ${LNAME[to]} verb. If the input is not ${LNAME[to]}, pick the most common ${LNAME[to]} equivalent.
Include the main tenses a learner needs for ${LNAME[to]} (French: présent, passé composé, imparfait, futur simple, conditionnel présent, subjonctif présent, impératif; Spanish: presente, pretérito indefinido, pretérito imperfecto, futuro, condicional, presente de subjuntivo, imperativo; Italian: presente, passato prossimo, imperfetto, futuro semplice, condizionale presente, congiuntivo presente, imperativo; English: present simple, past simple, present perfect, future, conditional; Turkish: şimdiki zaman, geniş zaman, görülen geçmiş zaman, gelecek zaman, dilek-şart, emir).
JSON shape: {"infinitive": string, "translation": string (meaning in ${ex}), "auxiliary": string or null, "participle": string or null, "tenses": [{"name": string, "forms": [{"person": string, "form": string}]}], "notes": [string] (irregularities, in ${ex})}`;
}

function parseJSON(text) {
  let t = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  const a = t.indexOf('{');
  const b = t.lastIndexOf('}');
  if (a >= 0 && b > a) t = t.slice(a, b + 1);
  return JSON.parse(t);
}

async function askClaude({ key, model, system, input }) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({ model, max_tokens: 2500, system, messages: [{ role: 'user', content: input }] }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = (data && data.error && data.error.message) || `HTTP ${res.status}`;
    const err = new Error(msg);
    err.status = res.status;
    throw err;
  }
  return (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('');
}

function speak(text, lang) {
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = { en: 'en-GB', fr: 'fr-FR', es: 'es-ES', it: 'it-IT', tr: 'tr-TR' }[lang];
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  } catch (e) {}
}
const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

function copy(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => toast('Copied'), () => fallback());
      return;
    }
  } catch (e) {}
  fallback();
  function fallback() {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      toast('Copied');
    } catch (e) {}
    ta.remove();
  }
}

function Say({ text, lang }) {
  return (
    <span class="lx-tools">
      {canSpeak && (
        <button class="lx-mini" aria-label="Listen" onClick={() => speak(text, lang)}>
          ▶
        </button>
      )}
      <button class="lx-mini" aria-label="Copy" onClick={() => copy(text)}>
        ⧉
      </button>
    </span>
  );
}

function Result({ mode, r, from, to }) {
  if (r.raw) return <div class="lx-card"><pre class="lx-raw">{r.raw}</pre></div>;
  if (mode === 'translate')
    return (
      <div class="lx-card">
        <div class="lx-big">{r.translation}</div>
        <Say text={r.translation} lang={to} />
        {(r.alternatives || []).map((a) => (
          <div class="lx-alt">
            <span class="tag">{a.label}</span> {a.text}
          </div>
        ))}
        {(r.notes || []).length > 0 && <ul class="lx-notes">{r.notes.map((n) => <li>{n}</li>)}</ul>}
      </div>
    );
  if (mode === 'dict')
    return (
      <div class="lx-card">
        <div class="lx-head">
          <span class="lx-big">{r.headword}</span>
          <span class="muted small">
            {[r.pos, r.gender, r.pronunciation && `/${String(r.pronunciation).replace(/^\/|\/$/g, '')}/`].filter(Boolean).join(' · ')}
          </span>
        </div>
        <Say text={r.headword} lang={from} />
        <ol class="lx-senses">
          {(r.senses || []).map((s) => (
            <li>
              <b>{s.meaning}</b>
              {(s.examples || []).map((e) => (
                <div class="lx-ex">
                  <i>{e.src}</i>
                  <span>{e.tgt}</span>
                </div>
              ))}
            </li>
          ))}
        </ol>
        {(r.synonyms || []).length > 0 && (
          <div class="small">
            <span class="muted">Synonyms: </span>
            {r.synonyms.join(', ')}
          </div>
        )}
        {(r.notes || []).length > 0 && <ul class="lx-notes">{r.notes.map((n) => <li>{n}</li>)}</ul>}
      </div>
    );
  if (mode === 'grammar')
    return (
      <div class="lx-card">
        <div class="kicker brass">Corrected</div>
        <div class="lx-big lx-corr">{r.corrected}</div>
        <Say text={r.corrected} lang={to} />
        {r.verdict && <p class="small muted">{r.verdict}</p>}
        {(r.changes || []).map((c) => (
          <div class="lx-change">
            <div>
              <s>{c.from}</s> → <b>{c.to}</b>
            </div>
            <div class="small muted">{c.why}</div>
          </div>
        ))}
        {(r.changes || []).length === 0 && <p class="small" style={{ color: 'var(--green)' }}>No mistakes found.</p>}
      </div>
    );
  return (
    <div class="lx-card">
      <div class="lx-head">
        <span class="lx-big">{r.infinitive}</span>
        <span class="muted small">{r.translation}</span>
      </div>
      {(r.auxiliary || r.participle) && (
        <div class="small muted">
          {r.auxiliary && <>Auxiliary: <b>{r.auxiliary}</b> </>}
          {r.participle && <>· Participle: <b>{r.participle}</b></>}
        </div>
      )}
      <div class="lx-tenses">
        {(r.tenses || []).map((t) => (
          <div class="lx-tense">
            <div class="lx-tname">{t.name}</div>
            {(t.forms || []).map((f) => (
              <div class="lx-form">
                <span class="muted">{f.person}</span>
                <b>{f.form}</b>
              </div>
            ))}
          </div>
        ))}
      </div>
      {(r.notes || []).length > 0 && <ul class="lx-notes">{r.notes.map((n) => <li>{n}</li>)}</ul>}
    </div>
  );
}

export default function Lexicon() {
  const prefs0 = lsGet(PREF_STORE, {});
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState(prefs0.mode || 'translate');
  const [from, setFrom] = useState(prefs0.from || 'en');
  const [to, setTo] = useState(prefs0.to || 'fr');
  const [explain, setExplain] = useState(prefs0.explain || 'en');
  const [model, setModel] = useState(prefs0.model || fastModel());
  const [key, setKey] = useState(getKey());
  const [keyDraft, setKeyDraft] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [result, setResult] = useState(null);
  const [hist, setHist] = useState(lsGet(HIST_STORE, []));
  const [showHist, setShowHist] = useState(false);
  const [pos, setPos] = useState(prefs0.pos || null);
  const drag = useRef(null);

  useEffect(() => lsSet(PREF_STORE, { mode, from, to, explain, model, pos }), [mode, from, to, explain, model, pos]);
  useEffect(() => {
    const o = () => setOpen((x) => !x);
    const c = () => setOpen(false);
    window.addEventListener('bm:lexicon', o);
    window.addEventListener('bm:close', c);
    return () => { window.removeEventListener('bm:lexicon', o); window.removeEventListener('bm:close', c); };
  }, []);

  const needsFrom = mode === 'translate' || mode === 'dict';
  const placeholders = {
    translate: `Type ${LNAME[from]} text to translate into ${LNAME[to]}…`,
    dict: `A ${LNAME[from]} word or expression…`,
    grammar: `Write in ${LNAME[to]} — I'll correct it…`,
    conj: `A verb (e.g. aller, tener, andare, gitmek, to go)…`,
  };

  const run = async () => {
    const input = text.trim();
    if (!input) return;
    if (!key) {
      setShowKey(true);
      return;
    }
    setBusy(true);
    setErr('');
    setResult(null);
    try {
      const out = await askClaude({ key, model, system: systemPrompt(mode, from, to, explain), input });
      let r;
      try {
        r = parseJSON(out);
      } catch (e) {
        r = { raw: out };
      }
      setResult(r);
      const h = [{ mode, from, to, input, r, t: Date.now() }, ...hist].slice(0, 40);
      setHist(h);
      lsSet(HIST_STORE, h);
    } catch (e) {
      if (e.status === 401) setErr('Your API key was rejected. Check it in the key settings.');
      else if (e.status === 429) setErr('Rate limit reached — wait a moment and try again.');
      else if (e.status) setErr(`Claude API error: ${e.message}`);
      else setErr('No connection to the Claude API. Check your internet and try again.');
    } finally {
      setBusy(false);
    }
  };

  const swap = () => {
    setFrom(to);
    setTo(from);
  };

  // Draggable FAB (vertical + horizontal), remembered between sessions.
  const onDown = (e) => {
    const p = e.touches ? e.touches[0] : e;
    drag.current = { x: p.clientX, y: p.clientY, moved: false };
  };
  const onMove = (e) => {
    if (!drag.current) return;
    const p = e.touches ? e.touches[0] : e;
    if (Math.abs(p.clientX - drag.current.x) + Math.abs(p.clientY - drag.current.y) > 8) drag.current.moved = true;
    if (drag.current.moved) {
      const x = Math.min(window.innerWidth - 60, Math.max(4, p.clientX - 28));
      const y = Math.min(window.innerHeight - 140, Math.max(60, p.clientY - 28));
      setPos({ x, y });
    }
  };
  const onUp = () => {
    const moved = drag.current && drag.current.moved;
    drag.current = null;
    if (!moved) setOpen(true);
  };

  // the floating button must never sit on a control: when it would cover one (e.g. "Save entry" above
  // the phone's bottom bar) it moves to the other side, and steps aside completely if both sides are taken
  const fabRef = useRef(null);
  const [dodge, setDodge] = useState('');
  useEffect(() => {
    if (open) return;
    let raf = 0;
    const covered = (r) => [...document.querySelectorAll('button, a[href], input, textarea, select, [role="button"]')].some((el) => {
      if (el === fabRef.current || el.closest('.lx-fab, .sg-bottom, .sg-tabbar') || !el.offsetParent) return false;
      const b = el.getBoundingClientRect();
      return b.width > 0 && b.right > r.left + 4 && b.left < r.right - 4 && b.bottom > r.top + 4 && b.top < r.bottom - 4;
    });
    const check = () => {
      raf = 0;
      const f = fabRef.current; if (!f) return;
      const prev = f.className; f.className = 'lx-fab';
      const r = f.getBoundingClientRect();
      f.className = prev;
      if (!covered(r)) { setDodge(''); return; }
      const w = r.width, l = { left: 16, right: 16 + w, top: r.top, bottom: r.bottom };
      setDodge(pos || covered(l) ? 'lx-away' : 'lx-left');
    };
    const later = () => { if (!raf) raf = requestAnimationFrame(check); };
    later();
    const mo = new MutationObserver(later);
    mo.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('scroll', later, { passive: true }); window.addEventListener('resize', later); window.addEventListener('hashchange', later);
    return () => { mo.disconnect(); cancelAnimationFrame(raf); window.removeEventListener('scroll', later); window.removeEventListener('resize', later); window.removeEventListener('hashchange', later); };
  }, [open, pos]);
  const fabStyle = pos ? { left: pos.x + 'px', top: pos.y + 'px', right: 'auto', bottom: 'auto' } : {};

  return (
    <>
      {!open && (
        <button
          ref={fabRef}
          class={`lx-fab ${dodge}`}
          style={fabStyle}
          aria-label="Aa → Open translator"
          onMouseDown={onDown}
          onMouseMove={onMove}
          onMouseUp={onUp}
          onTouchStart={onDown}
          onTouchMove={(e) => {
            e.preventDefault();
            onMove(e);
          }}
          onTouchEnd={(e) => {
            e.preventDefault();
            onUp();
          }}
        >
          <span>Aa</span>
          <i>→</i>
        </button>
      )}
      {open && (
        <div class="lx-sheet-bg" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div class="lx-sheet">
            <div class="lx-top">
              <div>
                <div class="kicker brass">AI language desk</div>
                <b class="lx-title">Lexicon</b>
              </div>
              <div class="lx-top-btns">
                <button class="lx-mini" onClick={() => setShowHist(!showHist)} aria-label="History">
                  ⟲
                </button>
                <button class="lx-mini" onClick={() => setShowKey(!showKey)} aria-label="Settings">
                  ⚙
                </button>
                <button class="icon-btn" aria-label="Close" onClick={() => setOpen(false)}>
                  <Icon name="x" />
                </button>
              </div>
            </div>

            {showKey && (
              <div class="lx-card lx-settings">
                <div class="kicker">Claude API key</div>
                <p class="small muted">
                  Stored only on this device and never included in backups. Create one in the Claude Console (platform.claude.com) → API keys.
                </p>
                <div class="add-row">
                  <input
                    type="password"
                    placeholder={key ? '•••• saved — paste to replace' : 'sk-ant-…'}
                    value={keyDraft}
                    onInput={(e) => setKeyDraft(e.currentTarget.value)}
                  />
                  <button
                    class="btn primary sm"
                    onClick={() => {
                      const k = keyDraft.trim();
                      if (!k) return;
                      setKey(k);
                      setAiKey(k);
                      setKeyDraft('');
                      setShowKey(false);
                      toast('API key saved');
                    }}
                  >
                    Save
                  </button>
                </div>
                {key && (
                  <button
                    class="btn ghost sm"
                    onClick={() => {
                      setKey('');
                      clearKey();
                      toast('Key removed');
                    }}
                  >
                    Remove key
                  </button>
                )}
                <div class="lx-row">
                  <span class="small muted">Model</span>
                  <div class="seg-group">
                    {MODELS.map(([m, l]) => (
                      <button class={`seg ${model === m ? 'yes' : ''}`} onClick={() => setModel(m)}>
                        {l}
                      </button>
                    ))}
                  </div>
                </div>
                <div class="lx-row">
                  <span class="small muted">Explanations in</span>
                  <div class="seg-group">
                    {[['en', 'English'], ['tr', 'Türkçe']].map(([l, n]) => (
                      <button class={`seg ${explain === l ? 'yes' : ''}`} onClick={() => setExplain(l)}>
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div class="lx-modes">
              {MODES.map(([m, l]) => (
                <button class={`tab ${mode === m ? 'on' : ''}`} onClick={() => { setMode(m); setResult(null); setErr(''); }}>
                  {l}
                </button>
              ))}
            </div>

            <div class="lx-langs">
              {needsFrom ? (
                <>
                  <select value={from} onChange={(e) => setFrom(e.currentTarget.value)}>
                    {LANGS.map(([c, n]) => <option value={c}>{n}</option>)}
                  </select>
                  <button class="lx-mini" onClick={swap} aria-label="Swap">⇄</button>
                </>
              ) : (
                <span class="small muted">{mode === 'grammar' ? 'Correct my' : 'Conjugate in'}</span>
              )}
              <select value={to} onChange={(e) => setTo(e.currentTarget.value)}>
                {LANGS.map(([c, n]) => <option value={c}>{n}</option>)}
              </select>
            </div>

            <textarea
              autoFocus
              class="lx-input"
              rows={mode === 'translate' || mode === 'grammar' ? 4 : 2}
              placeholder={placeholders[mode]}
              value={text}
              onInput={(e) => setText(e.currentTarget.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey || mode === 'dict' || mode === 'conj')) {
                  e.preventDefault();
                  run();
                }
              }}
            />
            <div class="lx-actions">
              {text && (
                <button class="btn ghost sm" onClick={() => { setText(''); setResult(null); setErr(''); }}>
                  Clear
                </button>
              )}
              <button class="btn primary" disabled={busy || !text.trim()} onClick={run}>
                {busy ? <span class="spin" /> : null}
                {busy ? 'Thinking…' : { translate: 'Translate', dict: 'Look up', grammar: 'Correct', conj: 'Conjugate' }[mode]}
              </button>
            </div>

            {!key && !showKey && (
              <div class="lx-card small">
                Add your Claude API key once (⚙) to start. <button class="btn ghost sm" onClick={() => setShowKey(true)}>Add key</button>
              </div>
            )}
            {err && <div class="lx-card lx-err small">{err}</div>}
            {result && <Result mode={mode} r={result} from={from} to={to} />}

            {showHist && (
              <div class="lx-card">
                <div class="kicker">Recent</div>
                {hist.length === 0 && <div class="small muted">Nothing yet.</div>}
                {hist.map((h) => (
                  <button
                    class="lx-hist"
                    onClick={() => {
                      setMode(h.mode);
                      setFrom(h.from);
                      setTo(h.to);
                      setText(h.input);
                      setResult(h.r);
                      setShowHist(false);
                    }}
                  >
                    <span class="tag">{FLAG[h.from]}→{FLAG[h.to]}</span>
                    <span class="lx-hist-t">{h.input}</span>
                    <span class="muted small">{MODES.find((m) => m[0] === h.mode)[1]}</span>
                  </button>
                ))}
                {hist.length > 0 && (
                  <button class="btn ghost sm" onClick={() => { setHist([]); lsSet(HIST_STORE, []); }}>
                    Clear history
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
