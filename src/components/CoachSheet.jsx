// 11.7 AI coach as a sheet: from the bottom on a phone, from the side on a wide screen. It opens over the
// task (the task stays as it was), closes with Esc or the close button, and returns focus to the button
// that opened it. Without an API key it shows the module's local, data-derived text, labelled as such.
import { useState, useEffect, useRef } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import { Icon } from './ui.jsx';
import { COACH_ACTIONS, askCoach, hasKey } from '../coach.js';
import { openAiSettings } from '../ai11.js';
import { getLang } from '../i18n.js';

// ctx: { module, title, data, key, records, local: { missed?, counter?, simplify?, example?, level? } (each {en,tr} or string) }
export function CoachButton({ ctx, label }) {
  const [open, setOpen] = useState(false);
  const btn = useRef(null);
  const tr = getLang() === 'tr';
  return (
    <>
      <button ref={btn} class="btn ghost sm coach-btn" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)} data-notr>
        <Icon name="ai" size={15} /> {label || (tr ? 'AI koç' : 'AI coach')}
      </button>
      {open && <CoachSheet ctx={ctx} onClose={() => { setOpen(false); setTimeout(() => btn.current && btn.current.focus(), 0); }} />}
    </>
  );
}

export function CoachSheet({ ctx, onClose }) {
  const lang = getLang() === 'tr' ? 'tr' : 'en';
  const T = (en, tr) => (lang === 'tr' ? tr : en);
  const [out, setOut] = useState(null); // { action, text, local, err, busy }
  const box = useRef(null);
  const ctl = useRef(null);
  const key = hasKey();
  useEffect(() => {
    const first = box.current && box.current.querySelector('button');
    first && first.focus();
    const k = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); onClose(); return; }
      if (e.key === 'Tab' && box.current) {
        const f = [...box.current.querySelectorAll('button, a[href], select, textarea, input')].filter((x) => !x.disabled);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    };
    window.addEventListener('keydown', k, true);
    return () => { window.removeEventListener('keydown', k, true); ctl.current && ctl.current.abort(); };
  }, []);
  const localOf = (a) => { const v = ctx.local && ctx.local[a]; return v ? (typeof v === 'string' ? v : v[lang]) : null; };
  const run = async (a) => {
    if (!key) { setOut({ action: a, local: true, text: localOf(a) }); return; }
    ctl.current && ctl.current.abort(); ctl.current = new AbortController();
    setOut({ action: a, busy: true });
    try { setOut({ action: a, text: await askCoach(a, ctx, lang, ctl.current.signal) }); }
    catch (e) { if (e.name !== 'AbortError') setOut({ action: a, err: e.message, text: localOf(a), local: !!localOf(a) }); }
  };
  const acts = COACH_ACTIONS.filter(([a]) => !ctx.only || ctx.only.includes(a));
  return createPortal((
    <div class="coach-back" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <aside ref={box} class="coach-sheet" role="dialog" aria-modal="true" aria-labelledby="coach-h" data-notr>
        <header class="coach-head">
          <b id="coach-h"><Icon name="ai" size={16} /> {T('AI coach', 'AI koç')}</b>
          <small class="muted">{ctx.title}</small>
          <button class="icon-btn" aria-label={T('Close', 'Kapat')} onClick={onClose}><Icon name="x" /></button>
        </header>
        <p class="small muted">{key ? T('The coach sees only this screen\'s data and its answer key, never the picture itself.', 'Koç yalnızca bu ekranın verisini ve cevap anahtarını görür; resmin kendisini görmez.') : T('No API key: answers are worked out on this device from the screen\'s data.', 'API anahtarı yok: cevaplar bu cihazda ekranın verisinden çıkarılır.')}</p>
        <div class="coach-acts">
          {acts.map(([a, en, tr]) => <button class={`chip ${out && out.action === a ? 'on' : ''}`} disabled={!key && !localOf(a)} title={!key && !localOf(a) ? T('Needs an API key', 'API anahtarı gerekir') : undefined} onClick={() => run(a)}>{T(en, tr)}</button>)}
        </div>
        <div class="coach-out" aria-live="polite">
          {out && out.busy && <p class="muted">{T('Thinking…', 'Düşünüyor…')}</p>}
          {out && out.err && <p class="warn small">{out.err}</p>}
          {out && out.text && <p>{out.local && <span class="obs-local">{T('Local explanation', 'Yerel açıklama')}</span>}{out.text}</p>}
          {out && !out.busy && !out.text && !out.err && <p class="muted small">{T('This needs an API key.', 'Bunun için API anahtarı gerekiyor.')}</p>}
        </div>
        {!key && <button class="link-btn small" onClick={() => { onClose(); openAiSettings(); }}>{T('Add a Claude API key', 'Claude API anahtarı ekle')}</button>}
      </aside>
    </div>
  ), document.body);
}
