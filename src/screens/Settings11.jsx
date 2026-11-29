// 11.0 Settings: categories + search. Every 10.x setting is kept (appearance, language,
// sounds, celebrations, shortcuts link, data safety snapshots, start date, backups —
// file / text / restore —, paintings download, installed modules, erase all).
// New: 8 themes with live preview, accent, typography, density, motion, navigation,
// training preferences, AI & API (key, test, models), validated restore with preview,
// optional encrypted backup, central version label.
import { useEffect, useMemo, useState } from 'preact/hooks';
import { useStore, update, replaceAll, resetAll, getState } from '../store.js';
import { Icon, go, toast } from '../components/ui.jsx';
import { MODULES } from '../modules/index.js';
import { preloadPaintings } from '../components/PaintingView.jsx';
import { validate, census, SCHEMA } from '../migrate.js';
import { DataSafety, copyText, IS_ANDROID } from './More.jsx';
import { THEMES, ACCENTS, themeId, themeOfId, applyAppearance } from '../prefs11.js';
import { BOTTOM_CHOICES, BOTTOM_DEFAULT } from '../nav11.js';
import { getKey, setKey, clearKey, maskKey, listModels, bestModel, fastModel, setModels, cachedModels, DEFAULT_BEST, DEFAULT_FAST } from '../ai11.js';
import { getLang } from '../i18n.js';

const CATS = [
  ['appearance', 'Appearance', 'palette', 'theme colour accent dark light oled contrast'],
  ['typography', 'Typography', 'type', 'font size reading serif line spacing width text scale'],
  ['language', 'Language', 'globe', 'english turkish türkçe dil'],
  ['navigation', 'Navigation', 'menu', 'sidebar bottom bar mobile pinned favourites'],
  ['training', 'Training preferences', 'timer', 'daily minutes difficulty start date program week'],
  ['feedback', 'Audio & feedback', 'trophy', 'sound confetti celebration motion animation'],
  ['ai', 'AI & API', 'key', 'claude api key model anthropic mentor connection'],
  ['access', 'Accessibility', 'eye', 'reduced motion density contrast text size focus'],
  ['keys', 'Keyboard shortcuts', 'keyboard', 'shortcut remap keys'],
  ['offline', 'Downloads & offline', 'download', 'paintings offline videos cache'],
  ['data', 'Data & backup', 'save', 'backup restore snapshot export import erase encrypted'],
  ['about', 'About', 'info', 'version modules installed'],
];

function Seg({ value, options, onPick, label }) {
  return (
    <div class="seg" role="group" aria-label={label}>
      {options.map(([k, l]) => <button aria-pressed={value === k} onClick={() => onPick(k)}>{l}</button>)}
    </div>
  );
}
const setS = (k, v) => update((st) => { st.settings[k] = v; });

// ---------- encrypted backup (AES-GCM, PBKDF2-SHA256 250k) ----------
const CAN_CRYPT = typeof crypto !== 'undefined' && !!crypto.subtle;
const b64 = (u8) => btoa(String.fromCharCode(...u8));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function kdf(pass, salt) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function encryptBackup(obj, pass) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await kdf(pass, salt), new TextEncoder().encode(JSON.stringify(obj))));
  return JSON.stringify({ sgEncrypted: 1, alg: 'AES-GCM/PBKDF2-SHA256-250k', salt: b64(salt), iv: b64(iv), data: b64(ct) });
}
export async function decryptBackup(o, pass) {
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(o.iv) }, await kdf(pass, unb64(o.salt)), unb64(o.data));
  return JSON.parse(new TextDecoder().decode(pt));
}
function download(name, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

// ---------- restore with validation + preview ----------
function RestoreFlow() {
  const tr = getLang() === 'tr';
  const [raw, setRaw] = useState('');
  const [pending, setPending] = useState(null); // { obj, census, errs }
  const [needPass, setNeedPass] = useState(null);
  const [pass, setPass] = useState('');
  const inspect = async (text) => {
    let o;
    try { o = JSON.parse(String(text).trim()); } catch (e) { toast("That doesn't look like a Bell Method backup"); return; }
    if (o && o.sgEncrypted) { if (!CAN_CRYPT) { toast('Encrypted backups cannot be opened on this device'); return; } setNeedPass(o); return; }
    check(o);
  };
  const check = (o) => {
    if (!o || typeof o !== 'object' || !o.settings) { toast("That doesn't look like a Bell Method backup"); return; }
    setPending({ obj: o, census: census(o), errs: validate(o) });
  };
  const unlock = async () => {
    try { const o = await decryptBackup(needPass, pass); setNeedPass(null); setPass(''); check(o); }
    catch (e) { toast('Wrong password or damaged file'); }
  };
  const apply = () => {
    // automatic safety snapshot of the current data before replacing it
    try { localStorage.setItem(`bell-method-backup-manual-${Date.now()}`, JSON.stringify({ at: new Date().toISOString(), schema: getState().schema || 1, data: getState() })); } catch (e) {}
    replaceAll(pending.obj); setPending(null); setRaw(''); toast('Backup restored — your previous data was saved as a snapshot');
  };
  const cur = census(getState());
  return (
    <div class="set-block">
      <h3>Restore</h3>
      {!IS_ANDROID && (
        <label class="btn ghost file-btn">
          <Icon name="download" size={16} /> Load backup file
          <input type="file" accept=".json,application/json" onChange={(e) => { const f = e.currentTarget.files && e.currentTarget.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => inspect(r.result); r.readAsText(f); e.currentTarget.value = ''; }} />
        </label>
      )}
      <label class="lbl">Restore from backup</label>
      <textarea rows="3" value={raw} placeholder="Paste a backup here" onInput={(e) => setRaw(e.currentTarget.value)} />
      <button class="btn ghost" disabled={!raw.trim()} onClick={() => inspect(raw)}>Check backup</button>
      {needPass && (
        <div class="sg-state" style={{ marginTop: 10 }}>
          <b>Encrypted backup</b>
          <span>Enter the password used when the backup was saved.</span>
          <input type="password" value={pass} onInput={(e) => setPass(e.currentTarget.value)} aria-label="Backup password" autocomplete="off" />
          <div class="row"><button class="btn primary" onClick={unlock} disabled={!pass}>Unlock</button><button class="btn ghost" onClick={() => { setNeedPass(null); setPass(''); }}>Cancel</button></div>
        </div>
      )}
      {pending && (
        <div class={`sg-state ${pending.errs.length ? 'err' : ''}`} style={{ marginTop: 10 }} role="region" aria-label="Backup preview">
          <b>Backup preview</b>
          <span>Schema v{pending.obj.schema || 1} · {pending.obj.settings && pending.obj.settings.startDate ? `start ${pending.obj.settings.startDate}` : ''}</span>
          <table class="mini-table">
            <thead><tr><th>Records</th><th>In backup</th><th>On this device now</th></tr></thead>
            <tbody>{Object.keys(pending.census).map((k) => <tr><td>{k}</td><td class="num">{pending.census[k]}</td><td class="num">{cur[k] ?? 0}</td></tr>)}</tbody>
          </table>
          {pending.errs.length > 0 && <span style={{ color: 'var(--status-error)' }}>Problems found: {pending.errs.join('; ')}</span>}
          <span>Restoring replaces the data on this device. A snapshot of your current data is saved first and can be restored from “Data safety”.</span>
          <div class="row">
            <button class="btn primary" disabled={pending.errs.length > 0} onClick={apply}>Replace my data with this backup</button>
            <button class="btn ghost" onClick={() => setPending(null)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- AI & API ----------
function AiSettings() {
  const [key, setK] = useState(getKey());
  const [show, setShow] = useState(false);
  const [edit, setEdit] = useState(!getKey());
  const [status, setStatus] = useState(null); // {ok, msg}
  const [busy, setBusy] = useState(false);
  const [models, setMs] = useState(((cachedModels() || {}).models) || []);
  const [best, setBest] = useState(bestModel());
  const [fast, setFast] = useState(fastModel());
  const saved = getKey();
  const test = async () => {
    setBusy(true); setStatus(null);
    const r = await listModels(saved);
    setBusy(false);
    if (r.ok) {
      setMs(r.models);
      const ids = r.models.map((m) => m.id);
      const warn = [best, fast].filter((m) => !ids.includes(m));
      setStatus({ ok: true, msg: `Connected · ${r.models.length} models available to this key${warn.length ? ` · not available: ${warn.join(', ')}` : ''}` });
    } else setStatus({ ok: false, msg: r.error });
  };
  const opts = models.length ? models : [{ id: DEFAULT_BEST, name: DEFAULT_BEST }, { id: DEFAULT_FAST, name: DEFAULT_FAST }];
  return (
    <>
      <p class="muted">Optional. Used by the AI mentor, AI reading, Ask the books, the AI question lab and the language tool. Training works fully without it.</p>
      <div class="set-block">
        <h3>API key</h3>
        {saved && !edit ? (
          <div class="set-row">
            <span><b class="num">{show ? saved : maskKey(saved)}</b> <span class="sg-badge ok">Saved on this device</span></span>
            <span class="row-actions">
              <button class="btn sm ghost" onClick={() => setShow(!show)} aria-pressed={show}>{show ? 'Hide' : 'Show'}</button>
              <button class="btn sm ghost" onClick={() => { setEdit(true); setK(''); }}>Replace</button>
              <button class="btn sm ghost danger-t" onClick={() => { clearKey(); setK(''); setEdit(true); setStatus(null); toast('API key removed from this device'); }}>Remove</button>
            </span>
          </div>
        ) : (
          <div class="set-row">
            <input type={show ? 'text' : 'password'} value={key} onInput={(e) => setK(e.currentTarget.value)} placeholder="sk-ant-…" aria-label="Claude API key" autocomplete="off" spellcheck={false} style={{ flex: 1, minWidth: 220 }} />
            <button class="btn sm ghost" onClick={() => setShow(!show)} aria-pressed={show}>{show ? 'Hide' : 'Show'}</button>
            <button class="btn sm primary" disabled={!key.trim()} onClick={() => { setKey(key); setEdit(false); setShow(false); toast('API key saved on this device'); }}>Save key</button>
            {saved && <button class="btn sm ghost" onClick={() => setEdit(false)}>Cancel</button>}
          </div>
        )}
        <div class="set-row" style={{ marginTop: 8 }}>
          <button class="btn sm" disabled={!saved || busy} onClick={test}><Icon name="refresh" size={14} /> {busy ? 'Testing…' : 'Test connection'}</button>
          {status && <span class={`sg-badge ${status.ok ? 'ok' : 'bad'}`} role="status">{status.msg}</span>}
          {!saved && <span class="sg-badge warn">Not configured</span>}
        </div>
      </div>
      <div class="set-block">
        <h3>Models</h3>
        <p class="muted small">“Best” is used for analysis and the mentor, “Fast” for quick lookups. Test the connection to load the exact model list your key can use.</p>
        <div class="set-grid">
          <label>Best<select value={best} onChange={(e) => setBest(e.currentTarget.value)}>{opts.map((m) => <option value={m.id}>{m.name}</option>)}{!opts.some((m) => m.id === best) && <option value={best}>{best}</option>}</select></label>
          <label>Fast<select value={fast} onChange={(e) => setFast(e.currentTarget.value)}>{opts.map((m) => <option value={m.id}>{m.name}</option>)}{!opts.some((m) => m.id === fast) && <option value={fast}>{fast}</option>}</select></label>
        </div>
        <button class="btn sm ghost" style={{ marginTop: 8 }} onClick={() => { setModels(best, fast); toast('Model choice saved'); }}>Save model choice</button>
      </div>
      <div class="set-block">
        <h3>Privacy</h3>
        <ul class="muted small set-ul">
          <li>The key is stored only in this app’s local storage on this device. It is never included in backups, exports or logs.</li>
          <li>Requests go directly from this device to Anthropic’s API. Only what each feature shows before sending is transmitted (for AI reading: five still frames of the clip and your written reading).</li>
          <li>In the browser and desktop versions, anyone with access to this device profile could read local storage. Remove the key on shared devices.</li>
        </ul>
      </div>
    </>
  );
}

export default function Settings11() {
  const s = useStore();
  const st = s.settings;
  const tr = getLang() === 'tr';
  const [q, setQ] = useState('');
  const [preview, setPreview] = useState(null);
  const [backup, setBackup] = useState('');
  const [encPass, setEncPass] = useState('');
  const [armed, setArmed] = useState(false);
  const [dl, setDl] = useState({ busy: false, msg: '' });
  useEffect(() => () => applyAppearance(getState().settings), []);
  const shown = (id) => { if (!q.trim()) return true; const c = CATS.find((x) => x[0] === id); const n = q.toLocaleLowerCase(tr ? 'tr' : 'en'); return (c[1] + ' ' + c[3]).toLowerCase().includes(n); };
  const cur = themeId(st.tone || (st.theme === 'light' ? 'light' : st.theme === 'system' ? 'system' : 'dark'));
  const hover = (id) => { setPreview(id); applyAppearance(getState().settings, id ? { tone: id } : null); };
  const sec = (id, children) => {
    const c = CATS.find((x) => x[0] === id);
    if (!shown(id)) return null;
    return <section class="set-sec" id={`set-${id}`} aria-labelledby={`set-h-${id}`}><h2 id={`set-h-${id}`}><Icon name={c[2]} size={18} /> {c[1]}</h2>{children}</section>;
  };
  const navIds = ((st.nav || {}).bottom || BOTTOM_DEFAULT).filter((id) => BOTTOM_CHOICES.some((c) => c.id === id));
  return (
    <div class="screen settings11">
      <header class="sg-intro">
        <div class="t"><div class="sg-eyebrow">System</div><h1>Settings</h1><p>Changes apply immediately and are saved on this device.</p></div>
      </header>
      <div class="set-top">
        <input type="search" value={q} onInput={(e) => setQ(e.currentTarget.value)} placeholder="Search settings…" aria-label="Search settings" />
        <nav class="set-nav" aria-label="Setting categories">
          {CATS.filter((c) => shown(c[0])).map((c) => <button class="chip" onClick={() => { const el = document.getElementById(`set-${c[0]}`); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}>{c[1]}</button>)}
        </nav>
      </div>
      {CATS.every((c) => !shown(c[0])) && <div class="sg-state"><b>No matching setting</b><span>Try another word, e.g. “theme”, “backup” or “API”.</span></div>}

      {sec('appearance', <>
        <h3>Theme</h3>
        <p class="muted small">Hover or focus a theme to preview it; click to apply.</p>
        <div class="th-grid" onMouseLeave={() => hover(null)}>
          {THEMES.map((t) => (
            <button class="th-card" aria-pressed={cur === t.id} onMouseEnter={() => hover(t.id)} onFocus={() => hover(t.id)} onBlur={() => hover(null)}
              onClick={() => { setPreview(null); update((x) => { x.settings.tone = t.id; x.settings.theme = themeOfId(t.id); }); }}>
              <span class="th-sw" aria-hidden="true" style={{ background: t.sw[1] }}>
                <span class="th-nav" style={{ background: t.sw[0] }} />
                <span class="th-main"><span class="th-line" style={{ background: t.sw[2], width: '70%' }} /><span class="th-line" style={{ background: t.sw[2], opacity: 0.45, width: '90%' }} /><span class="th-line" style={{ background: t.sw[3], width: '40%' }} /></span>
              </span>
              <span class="lb"><span>{t.label}</span>{cur === t.id && <Icon name="check" size={16} />}</span>
            </button>
          ))}
        </div>
        <h3>Accent colour</h3>
        <p class="muted small">Changes buttons, links and selection. Success, warning and error colours never change.</p>
        <div class="ac-row" role="group" aria-label="Accent colour">
          {ACCENTS.map(([k, l, c]) => (
            <button class="ac-dot" aria-pressed={(st.accent || 'theme') === k} title={l} aria-label={l} onClick={() => setS('accent', k)}
              style={{ background: c || 'conic-gradient(var(--accent-primary) 0 50%, var(--background-elevated) 0)' }} />
          ))}
        </div>
      </>)}

      {sec('typography', <>
        <div class="set-grid">
          <div><h3>Text size</h3><Seg value={String(st.textScale || 1)} label="Text size" onPick={(v) => setS('textScale', +v)} options={[['0.9', '90%'], ['1', '100%'], ['1.1', '110%'], ['1.2', '120%'], ['1.3', '130%']]} /></div>
          <div><h3>Interface font</h3><Seg value={st.uiFont || 'inter'} label="Interface font" onPick={(v) => setS('uiFont', v)} options={[['inter', 'Inter'], ['system', 'System']]} /></div>
          <div><h3>Reading font</h3><Seg value={st.readFont || 'serif'} label="Reading font" onPick={(v) => setS('readFont', v)} options={[['serif', 'Source Serif'], ['sans', 'Inter']]} /></div>
          <div><h3>Line spacing</h3><Seg value={st.lineHeight || 'normal'} label="Line spacing" onPick={(v) => setS('lineHeight', v)} options={[['tight', 'Tight'], ['normal', 'Normal'], ['loose', 'Loose']]} /></div>
          <div><h3>Reading width</h3><Seg value={st.readWidth || 'normal'} label="Reading width" onPick={(v) => setS('readWidth', v)} options={[['narrow', 'Narrow'], ['normal', 'Normal'], ['wide', 'Wide']]} /></div>
          <div><h3>Interface density</h3><Seg value={st.density || 'comfortable'} label="Interface density" onPick={(v) => setS('density', v)} options={[['compact', 'Compact'], ['comfortable', 'Comfortable'], ['spacious', 'Spacious']]} /></div>
        </div>
        <p class="sg-read" style={{ marginTop: 16 }}>Preview — “It is a capital mistake to theorize before one has data.” Facts first, then stories: a fact is something a camera could confirm.</p>
      </>)}

      {sec('language', <>
        <div data-notr><Seg value={st.lang || 'en'} label="Language" onPick={(k) => { if ((st.lang || 'en') !== k) setS('lang', k); }} options={[['en', 'English'], ['tr', 'Türkçe']]} /></div>
        <p class="muted small">Switching language keeps the exercise you are in, your inputs and timers.</p>
      </>)}

      {sec('navigation', <>
        <h3>Phone bottom bar</h3>
        <p class="muted small">Choose up to four destinations; “Menu” always opens every section.</p>
        <div class="set-checks">
          {BOTTOM_CHOICES.map((c) => {
            const on = navIds.includes(c.id);
            return <label class="chk"><input type="checkbox" checked={on} disabled={!on && navIds.length >= 4} onChange={() => update((x) => { const l = [...((x.settings.nav || {}).bottom || BOTTOM_DEFAULT)]; const i = l.indexOf(c.id); if (i >= 0) l.splice(i, 1); else if (l.length < 4) l.push(c.id); x.settings.nav = { ...(x.settings.nav || {}), bottom: l }; })} /> {c.label}</label>;
          })}
        </div>
        <div class="set-row" style={{ marginTop: 10 }}>
          <button class="btn sm ghost" onClick={() => update((x) => { x.settings.nav = { ...(x.settings.nav || {}), bottom: BOTTOM_DEFAULT }; })}>Reset bottom bar</button>
          <button class="btn sm ghost" onClick={() => { try { localStorage.removeItem('sg-ui11'); } catch (e) {} document.documentElement.style.removeProperty('--nav-w'); document.documentElement.style.removeProperty('--ctx-w'); document.body.classList.remove('side-collapsed'); try { localStorage.setItem('sg-side-collapsed', '0'); } catch (e) {} window.dispatchEvent(new Event('sg-ui')); toast('Sidebar and panels reset'); }}>Reset sidebar & panel sizes</button>
        </div>
        <p class="muted small">Pin any page to the sidebar with the star in the top bar; drag pinned pages (or Alt+↑/↓) to reorder.</p>
        <h3 style={{ marginTop: 14 }}>Page description line</h3>
        <Seg value={!!st.pageStrip} label="Page description line" onPick={(k) => setS('pageStrip', k)} options={[[false, 'Hidden (use “About this page”, key I)'], [true, 'Show under the tabs']]} />
      </>)}

      {sec('training', <>
        <div class="set-grid">
          <div><h3>Daily training length</h3><Seg value={(st.train || {}).minutes || 20} label="Daily training length" onPick={(m) => update((x) => { x.settings.train = { ...(x.settings.train || {}), minutes: m }; })} options={[[5, '5'], [10, '10'], [20, '20'], [30, '30'], [45, '45'], [60, '60']]} /></div>
          <div><h3>Default game difficulty</h3><Seg value={st.difficulty || 1} label="Default game difficulty" onPick={(v) => setS('difficulty', v)} options={[[1, 'Easy'], [2, 'Medium'], [3, 'Hard']]} /></div>
        </div>
        <h3>Program start date (Week 1, Day 1)</h3>
        <input type="date" aria-label="Program start date (Week 1, Day 1)" value={st.startDate} onInput={(e) => update((x) => { x.settings.startDate = e.currentTarget.value; })} />
        <p class="small muted">Day numbers follow this date. Your logs are kept if you change it.</p>
      </>)}

      {sec('feedback', <>
        <div class="set-grid">
          <div><h3>Game sounds</h3><Seg value={st.sound !== false} label="Game sounds" onPick={(k) => setS('sound', k)} options={[[true, 'On'], [false, 'Off']]} /></div>
          <div><h3>Reward messages</h3><Seg value={(st.gamify || {}).toasts !== false} label="Reward messages" onPick={(k) => update((x) => { x.settings.gamify = { ...(x.settings.gamify || {}), toasts: k }; })} options={[[true, 'Show quests, badges and XP'], [false, 'Hide (still recorded in Trophies)']]} /></div>
          <div><h3>Celebrations</h3><Seg value={(st.gamify || {}).confetti !== false} label="Celebrations" onPick={(k) => update((x) => { x.settings.gamify = { ...(x.settings.gamify || {}), confetti: k }; })} options={[[true, 'Celebrations on'], [false, 'Quiet (no confetti)']]} /></div>
          <div><h3>Interface animation</h3><Seg value={st.motion || 'on'} label="Interface animation" onPick={(v) => setS('motion', v)} options={[['on', 'On'], ['off', 'Off']]} /></div>
        </div>
        <div class="link-row" style={{ marginTop: 12 }}><button class="btn ghost sm" onClick={() => go('/trophies')}>Trophies</button><button class="btn ghost sm" onClick={() => go('/guide')}>Guide</button></div>
      </>)}

      {sec('ai', <><AiSettings /></>)}

      {sec('access', <>
        <ul class="muted small set-ul">
          <li>Text size, line spacing and density are under Typography; High Contrast Light / Dark themes are under Appearance.</li>
          <li>Interface animation can be switched off under Audio & feedback; the system “reduce motion” setting is always respected.</li>
          <li>Every control is reachable by keyboard; “Skip to content” is the first Tab stop. Timed exercises keep their timing so recorded results stay comparable.</li>
        </ul>
        <div class="set-row"><button class="btn sm ghost" onClick={() => update((x) => { x.settings.tone = 'hc-dark'; x.settings.theme = 'dark'; x.settings.textScale = 1.2; })}>Apply high contrast + 120% text</button></div>
      </>)}

      {sec('keys', <>
        <button class="row-link" onClick={() => go('/settings/keys')}><span>Keyboard shortcuts</span><small>search · remap</small></button>
        <button class="btn ghost sm" style={{ marginTop: 8 }} onClick={() => window.dispatchEvent(new Event('bm:help'))}>Show shortcut guide (?)</button>
      </>)}

      {sec('offline', <>
        <h3>Paintings</h3>
        <p class="small muted">Paintings download the first time you open them and stay cached. On Wi-Fi, download the whole week now so the drills work offline.</p>
        <button class="btn ghost" disabled={dl.busy} onClick={() => {
          const list = MODULES.flatMap((m) => m.days.map((d) => d.painting).filter(Boolean));
          setDl({ busy: true, msg: `0 / ${list.length}` });
          preloadPaintings(list, (done) => setDl({ busy: true, msg: `${done} / ${list.length}` })).then(({ ok, total }) => setDl({ busy: false, msg: ok === total ? `All ${total} paintings saved` : `${ok} of ${total} saved — try again on a better connection` }));
        }}>{dl.busy ? `Downloading… ${dl.msg}` : 'Download all paintings'}</button>
        {!dl.busy && dl.msg && <p class="small muted">{dl.msg}</p>}
        <h3>Videos</h3>
        <p class="small muted">Videos stream from the internet. Save whole sections for offline use in the Clip library.</p>
        <button class="btn ghost sm" onClick={() => go('/videos')}>Open clip library</button>
      </>)}

      {sec('data', <>
        <DataSafety />
        <div class="set-block">
          <h3>Backup</h3>
          <p class="small muted">{IS_ANDROID ? 'Everything lives on this phone. Before reinstalling, copy a backup and paste it into Notes or WhatsApp to yourself.' : 'Everything lives on this computer. Save a backup file before big changes; updates keep your logs either way.'}</p>
          <p class="small muted">Included: all training records, notes, journal, predictions, settings and page notes. Not included: your API key and photo-board photos (they stay on this device).</p>
          <div class="btn-row2">
            {!IS_ANDROID && <button class="btn primary" onClick={() => { download(`BellMethod-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(getState(), null, 1)); toast('Backup file saved to Downloads'); }}>Save backup file</button>}
            <button class={`btn ${IS_ANDROID ? 'primary' : 'ghost'}`} onClick={() => { const txt = JSON.stringify(getState()); setBackup(txt); setTimeout(() => copyText(txt).then((ok) => toast(ok ? 'Backup copied' : 'Select the text below and copy it')), 50); }}>{IS_ANDROID ? 'Copy backup' : 'Copy backup as text'}</button>
          </div>
          {backup && <textarea id="backup-ta" rows="4" readOnly value={backup} />}
          {CAN_CRYPT && (
            <details class="set-details">
              <summary>Encrypted backup (optional)</summary>
              <p class="small muted">Protects the backup with a password (AES-256-GCM). Without the password it cannot be restored — keep it safe.</p>
              <div class="set-row">
                <input type="password" value={encPass} onInput={(e) => setEncPass(e.currentTarget.value)} placeholder="Password (8+ characters)" aria-label="Backup password" autocomplete="new-password" />
                <button class="btn sm" disabled={encPass.length < 8} onClick={async () => { const t = await encryptBackup(getState(), encPass); setEncPass(''); if (IS_ANDROID) { setBackup(t); copyText(t).then((ok) => toast(ok ? 'Encrypted backup copied' : 'Select the text below and copy it')); } else { download(`BellMethod-backup-encrypted-${new Date().toISOString().slice(0, 10)}.json`, t); toast('Encrypted backup saved'); } }}>{IS_ANDROID ? 'Copy encrypted backup' : 'Save encrypted backup'}</button>
              </div>
            </details>
          )}
        </div>
        <RestoreFlow />
        <div class="set-block">
          <h3>Erase</h3>
          <button class={`btn ${armed ? 'danger' : 'ghost'}`} onClick={() => { if (!armed) { setArmed(true); setTimeout(() => setArmed(false), 4000); return; } resetAll(); setArmed(false); toast('All data erased'); go('/'); }}>{armed ? 'Tap again to erase everything' : 'Erase all data'}</button>
          <p class="small muted">Permanently removes every record on this device. Save a backup first.</p>
        </div>
      </>)}

      {sec('about', <>
        <div class="set-row"><b>Sherlock Gym</b><span class="num">{__APP_VERSION__}</span><span class="muted small">build {__APP_BUILD__} · data schema v{s.schema || 1} (current v{SCHEMA})</span></div>
        <h3>Modules installed</h3>
        {MODULES.map((m) => <div class="mini-row"><span>Week {m.week} · {m.title}</span><span class="muted small">{m.days.length} days</span></div>)}
        <p class="small muted">New weekly modules arrive as app updates and keep all your logs.</p>
      </>)}
    </div>
  );
}
