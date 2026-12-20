// Observation Lab (11.2): endless, procedurally generated observation exercises — scenes drawn from a
// ground-truth manifest and structured tables — with automatic answer review, evidence highlighting,
// "show me where", automatic next exercise, 20 difficulty levels, a mistake notebook and analytics.
import { useEffect, useRef, useState } from 'preact/hooks';
import { useStore, getState } from '../store.js';
import { Header, Icon, go, toast } from '../components/ui.jsx';
import { isTR } from '../i18n.js';
import Inspector from '../components/Inspector.jsx';
import ObsScene from '../components/ObsScene.jsx';
import ObsTable from '../components/ObsTable.jsx';
import { tx, rng, levelParams, COLORS } from '../obs/core.js';
import { SCENE_KINDS, SCENE_NAMES, rectsOf } from '../obs/scene.js';
import { TABLE_KINDS, TABLE_NAMES } from '../obs/tables.js';
import { check, parseNum } from '../obs/score.js';
import { fmtN } from '../obs/numfmt.js';
import { missOf } from '../obs/explain.js';
import { skillAdvice } from '../obs/advice.js';
import { startQuick } from './Today.jsx';
import {
  settingsOf, setSettings, build, startSession, getSession, saveSession, nextExercise, observeSeconds, recordResult,
  exId, parseId, baseId, drillExercise, OBS_TIMES, SCENE_MODES, TABLE_MODES, CATS,
} from '../obs/session.js';
import { ACTIONS, askProfessor, hasKey, evidenceData } from '../obs/ai.js';
import { CoachButton } from '../components/CoachSheet.jsx';
import { openAiSettings } from '../ai11.js';

const U = (en, trs) => (isTR() ? trs : en);
const trainLang = (st) => (st.lang === 'ui' ? (isTR() ? 'tr' : 'en') : st.lang);
const MODE_N = {
  recall: ['Observe, then recall', 'Gözle, sonra hatırla'], direct: ['Answer while looking', 'Bakarak cevapla'], compare: ['Spot the changes', 'Değişiklikleri bul'],
  missing: ['Missing information', 'Eksik bilgi'], change: ['Changed cells', 'Değişen hücreler'], reconstruct: ['Rebuild a row', 'Satırı yeniden kur'],
};
const FAM_N = {
  count: ['Counting', 'Sayma'], color: ['Colour', 'Renk'], position: ['Position', 'Konum'], relative: ['Relative position', 'Göreli konum'], orientation: ['Orientation', 'Yön'], sequence: ['Sequence', 'Sıra'],
  numeric: ['Numbers & time', 'Sayı ve saat'], missing: ['Missing objects', 'Olmayan nesne'], identify: ['Identification', 'Tanıma'], background: ['Background', 'Arka plan'], change: ['Change detection', 'Değişiklik bulma'],
  cell: ['Cell recall', 'Hücre hatırlama'], row: ['Row recall', 'Satır hatırlama'], max: ['Highest value', 'En yüksek değer'], min: ['Lowest value', 'En düşük değer'], calc: ['Calculation', 'Hesap'], reconstruct: ['Reconstruction', 'Yeniden kurma'],
};
const capF = (t) => (t ? t[0].toLocaleUpperCase(isTR() ? 'tr' : 'en') + t.slice(1) : t);
const nm = (pair) => (pair ? U(pair[0], pair[1]) : '');
const kindName = (ex, lang) => tx(ex.fam === 'scene' ? SCENE_NAMES[ex.kind] : TABLE_NAMES[ex.kind], lang);
const usesObserve = (ex) => !['direct', 'missing'].includes(ex.mode);
const materialVisibleWhileAnswering = (ex) => ['direct', 'missing', 'compare', 'change'].includes(ex.mode);

function useSession() {
  const [, set] = useState(0);
  useEffect(() => { const f = () => set((x) => x + 1); window.addEventListener('obs-session', f); return () => window.removeEventListener('obs-session', f); }, []);
  return getSession();
}
const patch = (p) => saveSession({ ...getSession(), ...p });
// a share as a percentage, written the way the language writes it ("%75" in Turkish)
const P = (v) => U(`${Math.round(v * 100)}%`, `%${Math.round(v * 100)}`);

export default function Obs({ a }) {
  if (a === 'run') return <Run />;
  if (a === 'stats') return <ObsStats />;
  if (a === 'mistakes') return <Mistakes />;
  if (a === 'review') return <SessionReview />;
  return <Hub />;
}

// ------------------------------------------------------------------ hub
function Hub() {
  const s = useStore();
  const st = settingsOf(s);
  const hist = (s.obs && s.obs.history) || [];
  const mist = (s.obs && s.obs.mistakes) || [];
  const last = hist.slice(-20);
  const acc = last.length ? Math.round((last.reduce((a, b) => a + b.score, 0) / last.length) * 100) : null;
  const sess = getSession();
  const start = (cfg) => { startSession(cfg); go('/obs/run'); };
  const tog = (key, v) => setSettings({ [key]: st[key].includes(v) ? st[key].filter((x) => x !== v) : [...st[key], v] });
  return (
    <div class="screen obs-hub" data-notr>
      <Header kicker={U('Observation Lab', 'Gözlem Laboratuvarı')} title={U('Endless observation', 'Sonsuz gözlem')} />
      <p class="muted obs-lead">{U('Every exercise is generated from a seed with a complete record of what is in the picture or table, so each question has a verified answer and evidence you can be shown. New seeds are never repeated unless you choose revision.', 'Her alıştırma, resimde ya da tabloda ne olduğunun eksiksiz kaydıyla bir tohumdan üretilir; böylece her sorunun doğrulanmış bir cevabı ve sana gösterilebilen bir kanıtı vardır. Revizyonu seçmedikçe aynı tohum tekrar gelmez.')}</p>
      <div class="obs-start">
        <button class="btn primary obs-go" onClick={() => start({})}><Icon name="play" size={18} /> {U('Start endless observation', 'Sonsuz gözlemi başlat')}</button>
        {sess && sess.ex && <button class="btn ghost" onClick={() => go('/obs/run')}><Icon name="history" size={16} /> {U('Resume the current exercise', 'Süren alıştırmaya dön')}</button>}
        <span class="obs-lv">{U('Level', 'Seviye')} <b>{st.level}</b>/20{st.adaptive ? ` · ${U('adaptive', 'uyarlanır')}` : ''}</span>
      </div>
      <div class="obs-stats-row">
        <div><b>{hist.length}</b><small>{U('exercises done', 'alıştırma bitti')}</small></div>
        <div><b>{acc == null ? '—' : `${acc}%`}</b><small>{U('accuracy, last 20', 'doğruluk, son 20')}</small></div>
        <div><b>{mist.length}</b><small>{U('mistakes noted', 'not edilen hata')}</small></div>
        <div class="obs-links"><button class="link-btn" onClick={() => go('/obs/stats')}>{U('Analytics', 'Analitik')}</button><button class="link-btn" onClick={() => go('/obs/mistakes')}>{U('Mistake notebook', 'Hata defteri')}</button></div>
      </div>

      <section class="obs-sec">
        <h2>{U('Scenes', 'Sahneler')}</h2>
        <div class="obs-tiles">
          {SCENE_KINDS.map((k) => (
            <div class="obs-tile">
              <div class="obs-thumb"><ObsScene sc={build({ fam: 'scene', kind: k, mode: 'recall', level: 6, seed: 11 })} label="" /></div>
              <b>{tx(SCENE_NAMES[k], trainLang(st))}</b>
              <div class="obs-tile-b">{SCENE_MODES.map((m) => <button class="chip sm" onClick={() => start({ fam: 'scene', kind: k, mode: m })}>{nm(MODE_N[m])}</button>)}</div>
            </div>
          ))}
        </div>
      </section>
      <section class="obs-sec">
        <h2>{U('Tables', 'Tablolar')}</h2>
        <div class="obs-tiles tables">
          {TABLE_KINDS.map((k) => (
            <div class="obs-tile">
              <b>{tx(TABLE_NAMES[k], trainLang(st))}</b>
              <small class="muted">{k === 'fx' || k === 'orderbook' || k === 'statement' || k === 'ledger' ? U('Simulated financial data', 'Simüle finansal veri') : U('Generated data', 'Üretilmiş veri')}</small>
              <div class="obs-tile-b">{TABLE_MODES.map((m) => <button class="chip sm" onClick={() => start({ fam: 'table', kind: k, mode: m })}>{nm(MODE_N[m])}</button>)}</div>
            </div>
          ))}
        </div>
      </section>

      <section class="obs-sec obs-set">
        <h2>{U('Session settings', 'Oturum ayarları')}</h2>
        <div class="obs-grid">
          <label>{U('Difficulty level', 'Zorluk seviyesi')} <b>{st.level}</b>
            <input type="range" min="1" max="20" value={st.level} onInput={(e) => setSettings({ level: +e.currentTarget.value })} />
            <small class="muted">{`${levelParams(st.level).objects} ${U('objects', 'nesne')} · ${levelParams(st.level).rows} ${U('table rows', 'tablo satırı')} · ${levelParams(st.level).questions} ${U('questions', 'soru')} · ${levelParams(st.level).observe} ${U('s to observe', 'sn gözlem')}${levelParams(st.level).lookalike ? U(' · look-alike colours', ' · benzer renkler') : ''}${levelParams(st.level).distract ? U(' · interference task', ' · araya giren görev') : ''}`}</small>
          </label>
          <label class="obs-check"><input type="checkbox" checked={st.adaptive} onChange={(e) => setSettings({ adaptive: e.currentTarget.checked })} /> {U('Adaptive level (≥ 85 % → up, < 50 % → down)', 'Uyarlanan seviye (≥ %85 → yukarı, < %50 → aşağı)')}</label>
          <label>{U('Observation time', 'Gözlem süresi')}
            <select value={st.observe} onChange={(e) => setSettings({ observe: +e.currentTarget.value })}>
              <option value={-1}>{U('Level default', 'Seviyeye göre')}</option>
              {OBS_TIMES.map((t) => <option value={t}>{t ? `${t} s` : U('Unlimited', 'Sınırsız')}</option>)}
            </select>
          </label>
          <label>{U('Answer time limit', 'Cevap süresi sınırı')}
            <select value={st.recall} onChange={(e) => setSettings({ recall: +e.currentTarget.value })}>
              {[0, 30, 60, 90, 120, 180].map((t) => <option value={t}>{t ? `${t} s` : U('None', 'Yok')}</option>)}
            </select>
          </label>
          <label>{U('Feedback', 'Geri bildirim')}
            <select value={st.feedback} onChange={(e) => setSettings({ feedback: e.currentTarget.value })} disabled={st.exam}>
              <option value="end">{U('Complete answer review at the end', 'Sonda tam cevap incelemesi')}</option>
              <option value="each">{U('After each question', 'Her sorudan sonra')}</option>
            </select>
          </label>
          <label class="obs-check"><input type="checkbox" checked={st.exam} onChange={(e) => setSettings({ exam: e.currentTarget.checked })} /> {U('Exam mode (no answers until the end, no pausing)', 'Sınav modu (sona kadar cevap yok, duraklatma yok)')}</label>
          <label>{U('After the answer review', 'Cevap incelemesinden sonra')}
            <select value={st.cont} onChange={(e) => setSettings({ cont: e.currentTarget.value })}>
              <option value="auto">{U('Continue automatically', 'Otomatik devam et')}</option>
              <option value="manual">{U('Continue manually', 'Elle devam et')}</option>
              <option value="batch">{U('Review all answers at the end of the session', 'Tüm cevapları oturum sonunda incele')}</option>
            </select>
          </label>
          {st.cont === 'auto' && <label>{U('Delay before the next exercise', 'Sıradaki alıştırmadan önce bekleme')}
            <select value={st.autoDelay} onChange={(e) => setSettings({ autoDelay: +e.currentTarget.value })}>{[5, 8, 12, 20, 30].map((t) => <option value={t}>{`${t} s`}</option>)}</select></label>}
          <label>{U('Training language', 'Alıştırma dili')}
            <select value={st.lang} onChange={(e) => setSettings({ lang: e.currentTarget.value })}>
              <option value="ui">{U('Same as the interface', 'Arayüzle aynı')}</option><option value="en">English</option><option value="tr">Türkçe</option>
            </select>
          </label>
          <label>{U('Interference task between observing and recalling', 'Gözlem ile hatırlama arasında araya giren görev')}
            <select value={st.distract} onChange={(e) => setSettings({ distract: e.currentTarget.value })}>
              <option value="auto">{U('From level 13', '13. seviyeden itibaren')}</option><option value="on">{U('Always', 'Her zaman')}</option><option value="off">{U('Never', 'Hiçbir zaman')}</option>
            </select>
          </label>
          <label>{U('Mix in endless mode', 'Sonsuz modda karışım')}
            <select value={st.mix} onChange={(e) => setSettings({ mix: e.currentTarget.value })}>
              <option value="both">{U('Scenes and tables', 'Sahneler ve tablolar')}</option><option value="scenes">{U('Scenes only', 'Yalnız sahneler')}</option><option value="tables">{U('Tables only', 'Yalnız tablolar')}</option>
            </select>
          </label>
        </div>
        <div class="obs-chips"><span class="small muted">{U('Scene modes', 'Sahne modları')}:</span>{SCENE_MODES.map((m) => <button class={`chip sm ${st.sceneModes.includes(m) ? 'on' : ''}`} aria-pressed={st.sceneModes.includes(m)} onClick={() => tog('sceneModes', m)}>{nm(MODE_N[m])}</button>)}</div>
        <div class="obs-chips"><span class="small muted">{U('Table modes', 'Tablo modları')}:</span>{TABLE_MODES.map((m) => <button class={`chip sm ${st.tableModes.includes(m) ? 'on' : ''}`} aria-pressed={st.tableModes.includes(m)} onClick={() => tog('tableModes', m)}>{nm(MODE_N[m])}</button>)}</div>
        <div class="obs-chips"><span class="small muted">{U('Scenes', 'Sahneler')}:</span>{SCENE_KINDS.map((m) => <button class={`chip sm ${st.scenes.includes(m) ? 'on' : ''}`} aria-pressed={st.scenes.includes(m)} onClick={() => tog('scenes', m)}>{tx(SCENE_NAMES[m], trainLang(st))}</button>)}</div>
        <div class="obs-chips"><span class="small muted">{U('Tables', 'Tablolar')}:</span>{TABLE_KINDS.map((m) => <button class={`chip sm ${st.tables.includes(m) ? 'on' : ''}`} aria-pressed={st.tables.includes(m)} onClick={() => tog('tables', m)}>{tx(TABLE_NAMES[m], trainLang(st))}</button>)}</div>
      </section>
    </div>
  );
}

// ------------------------------------------------------------------ material (picture or table)
function hitObject(sc, x, y) {
  const pad = 16;
  const hits = sc.objects.filter((o) => x >= o.x - o.w / 2 - pad && x <= o.x + o.w / 2 + pad && y >= o.y - o.h / 2 - pad && y <= o.y + o.h / 2 + pad);
  hits.sort((a, b) => a.w * a.h - b.w * b.h);
  return hits[0] || null;
}
const union = (rs) => { if (!rs.length) return null; const x = Math.min(...rs.map((r) => r.x)), y = Math.min(...rs.map((r) => r.y)); return { x, y, w: Math.max(...rs.map((r) => r.x + r.w)) - x, h: Math.max(...rs.map((r) => r.y + r.h)) - y }; };

function Material({ ex, model, view, lang, highlights = [], cellHl = [], focus, focusCell, tapped = [], onTap, tapCells, marks = {}, stateKey }) {
  // view: 'A' | 'B' | 'hidden'
  if (view === 'hidden') return (
    <div class="obs-hidden"><Icon name="eye" size={30} /><b>{U('Hidden — answer from memory', 'Gizlendi — hafızandan cevapla')}</b><small>{U('The picture comes back with the full answer review.', 'Resim, tam cevap incelemesiyle geri gelir.')}</small></div>
  );
  if (ex.fam === 'scene') {
    const sc = view === 'B' ? model.B : model;
    return (
      <Inspector contentW={sc.W} contentH={sc.H} stateKey={stateKey} focus={focus} tapEnabled={!!onTap} onTap={onTap ? (x, y) => { const o = hitObject(sc, x, y); if (o) onTap(o.id); } : null}
        label={`${kindName(ex, lang)} ${view === 'B' ? 'B' : ''}`} minimap={<ObsScene sc={sc} label="" />} maxZoom={4} vector>
        <ObsScene sc={sc} highlights={[...highlights, ...rectsOf(sc, tapped).map((r) => ({ ...r, kind: 'sel' }))]} label={kindName(ex, lang)} />
      </Inspector>
    );
  }
  const t = view === 'B' ? model.B : model;
  return <ObsTable t={t} lang={lang} title={`${kindName(ex, lang)}${view === 'B' ? ' · B' : ex.mode === 'change' ? ' · A' : ''}`} hidden={model.hidden || []} highlight={cellHl} focusCell={focusCell} tapMode={!!tapCells} tapped={tapped} onTapCell={tapCells} marks={marks} learn={view !== 'hidden'} />;
}

// ------------------------------------------------------------------ answer widgets
function AnswerInput({ q, lang, value, onChange, onSubmit, disabled }) {
  const ref = useRef(null);
  useEffect(() => { ref.current && ref.current.focus && ref.current.focus({ preventScroll: true }); }, [q.id]);
  if (q.type === 'mc') return (
    <div class="obs-choices" role="radiogroup">
      {q.choices.map((c, i) => (
        <button role="radio" aria-checked={value === c.key} class={`obs-choice ${value === c.key ? 'on' : ''}`} disabled={disabled} onClick={() => onChange(c.key)}>
          <span class="obs-k">{i + 1}</span>{c.swatch && <i class="obs-sw" style={{ background: c.swatch }} />}<span>{tx(c.label, lang)}</span>
        </button>
      ))}
    </div>
  );
  if (q.type === 'num' || q.type === 'text') return (
    <form class="obs-num" onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
      <input ref={ref} inputMode={q.type === 'num' ? 'decimal' : 'text'} enterKeyHint="send" value={value ?? ''} disabled={disabled} onKeyDown={(e) => { if (e.key === 'Enter' && e.repeat) e.preventDefault(); }} onInput={(e) => onChange(e.currentTarget.value)} placeholder={q.type === 'text' ? '07:45' : U('Type a number', 'Sayı yaz')} aria-label={U('Your answer', 'Cevabın')} />
    </form>
  );
  if (q.type === 'order') {
    const cur = value || rng(q.items.length * 977 + q.id.length).shuffle(q.items.map((x) => x.key));
    if (!value) setTimeout(() => onChange(cur), 0);
    const mv = (i, d) => { const n = [...cur]; const j = i + d; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; onChange(n); };
    return (
      <ol class="obs-order">
        {cur.map((k, i) => { const it = q.items.find((x) => x.key === k); return (
          <li><span class="obs-k">{i + 1}</span>{it.swatch && <i class="obs-sw" style={{ background: it.swatch }} />}<span class="obs-ol">{tx(it.label, lang)}</span>
            <button class="icon-btn" disabled={disabled || i === 0} onClick={() => mv(i, -1)} aria-label={U('Move up', 'Yukarı taşı')}>↑</button>
            <button class="icon-btn" disabled={disabled || i === cur.length - 1} onClick={() => mv(i, 1)} aria-label={U('Move down', 'Aşağı taşı')}>↓</button></li>
        ); })}
      </ol>
    );
  }
  if (q.type === 'tap' || q.type === 'cells') return <p class="small obs-tapinfo"><Icon name="target" size={15} /> {`${U('Selected', 'Seçilen')}: ${(value || []).length}`} — {q.type === 'tap' ? U('tap objects in the picture; tap again to unselect.', 'resimdeki nesnelere dokun; kaldırmak için tekrar dokun.') : U('tap cells in table B; tap again to unselect.', 'B tablosundaki hücrelere dokun; kaldırmak için tekrar dokun.')}</p>;
  return null;
}

export function fmtAnswer(q, v, lang) {
  if (v == null || v === '' || (Array.isArray(v) && !v.length && q.type !== 'tap' && q.type !== 'cells')) return U('— no answer', '— cevap yok');
  if (q.type === 'mc') { const c = q.choices.find((x) => x.key === v); return c ? tx(c.label, lang) : String(v); }
  if (q.type === 'num' || q.type === 'text') return String(v);
  if (q.type === 'order') return v.map((k) => tx((q.items.find((x) => x.key === k) || {}).label, lang)).join(' → ');
  if (q.type === 'tap' || q.type === 'cells') { const c = check(q, v); return `${c.detail.hits}/${c.detail.of} ${U('found', 'bulundu')}${c.detail.wrong ? ` · ${c.detail.wrong} ${U('wrong taps', 'yanlış dokunuş')}` : ''}`; }
  return String(v);
}
const fmtCorrect = (q, lang) => (q.type === 'num' ? fmtN(q.answer, q.dp ?? 0, lang) : q.type === 'mc' ? tx(q.choices.find((x) => x.key === q.answer).label, lang) : q.type === 'order' ? q.items.map((i) => tx(i.label, lang)).join(' → ') : q.type === 'tap' || q.type === 'cells' ? `${q.answer.length} ${q.answer.length === 1 ? U('change', 'değişiklik') : U('changes', 'değişiklik')}` : String(q.answer));

// ------------------------------------------------------------------ timer
function Countdown({ end, onDone, paused, left }) {
  const [, set] = useState(0);
  useEffect(() => {
    if (paused || !end) return;
    const id = setInterval(() => { set((x) => x + 1); if (Date.now() >= end) { clearInterval(id); onDone && onDone(); } }, 200);
    return () => clearInterval(id);
  }, [end, paused]);
  const ms = paused ? left : Math.max(0, end - Date.now());
  const sec = Math.ceil(ms / 1000);
  return <span class={`obs-timer ${sec <= 5 ? 'low' : ''}`} role="timer" aria-live="off">{`${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`}</span>;
}

// interference task: quick arithmetic that occupies working memory
function Distract({ seed, onDone }) {
  const r = rng(seed * 31 + 5);
  const items = [0, 1, 2].map(() => { const a = r.int(12, 89), b = r.int(7, 49); return r.chance(0.5) ? { q: `${a} + ${b}`, a: a + b } : { q: `${a + b} − ${b}`, a }; });
  const [v, setV] = useState(['', '', '']);
  const [end] = useState(Date.now() + 25000);
  const finish = () => onDone(items.filter((x, i) => parseNum(v[i]) === x.a).length);
  return (
    <div class="obs-distract">
      <h3>{U('Interference task', 'Araya giren görev')} <Countdown end={end} onDone={finish} /></h3>
      <p class="small muted">{U('Keep the picture in mind while you solve these. They are not part of the score.', 'Bunları çözerken resmi aklında tut. Puana dahil değiller.')}</p>
      {items.map((x, i) => <label class="obs-dq"><span>{x.q} =</span><input inputMode="numeric" value={v[i]} onInput={(e) => { const n = [...v]; n[i] = e.currentTarget.value; setV(n); }} /></label>)}
      <button class="btn primary" onClick={finish}>{U('Continue to the questions', 'Sorulara geç')}</button>
    </div>
  );
}

// ------------------------------------------------------------------ run
function Run() {
  const s = useStore();
  const st = settingsOf(s);
  const sess = useSession();
  const lang = trainLang(st);
  const [panelW, setPanelW] = useState(() => { try { return +localStorage.getItem('obs-panel-w') || 420; } catch (e) { return 420; } });
  const [panelOpen, setPanelOpen] = useState(true);
  const [focus, setFocus] = useState(null);
  const [focusCell, setFocusCell] = useState(null);
  const matRef = useRef(null);
  const lastSubmit = useRef({ t: 0 });
  // exercise keys come before the app's global shortcuts (digits there switch screens)
  const keyRef = useRef(null);
  useEffect(() => { const k = (e) => keyRef.current && keyRef.current(e); window.addEventListener('keydown', k, true); return () => window.removeEventListener('keydown', k, true); }, []);
  useEffect(() => { if (!sess) go('/obs'); }, [sess]);
  // on a narrow screen the answer cell may sit off to the right: bring the first missed answer into view
  useEffect(() => {
    if (!sess || sess.phase !== 'solution' || sess.ex.fam !== 'table') return;
    const m = build(sess.ex);
    const x = m.questions.find((q) => !check(q, sess.answers[q.id]).ok && (q.cells || []).length);
    if (x) setFocusCell({ cell: x.cells[x.cells.length - 1], nonce: Date.now() });
  }, [sess && sess.phase, sess && exId(sess.ex)]);
  // move from 'start' into the first phase (the observation clock starts only once the material is on screen)
  useEffect(() => {
    if (!sess || sess.phase !== 'start') return;
    requestAnimationFrame(() => {
      const ex = sess.ex;
      if (!usesObserve(ex)) patch({ phase: 'answer', qi: 0, qStart: Date.now(), ansEnd: st.recall ? Date.now() + st.recall * 1000 : null });
      else { const sec = observeSeconds(ex); patch({ phase: 'observe', obsStart: Date.now(), obsEnd: sec ? Date.now() + sec * 1000 : null }); }
    });
  }, [sess && sess.phase, sess && exId(sess.ex)]);
  if (!sess) return null;
  const ex = sess.ex;
  const model = build(ex);
  const qs = model.questions;
  const qi = sess.qi || 0;
  const q = qs[qi];
  const exam = st.exam;
  const each = st.feedback === 'each' && !exam;

  const endObserve = () => {
    const used = Math.round((Date.now() - (sess.obsStart || Date.now())) / 1000);
    const lp = levelParams(ex.level);
    const dis = ex.mode !== 'direct' && ex.mode !== 'missing' && (st.distract === 'on' || (st.distract === 'auto' && lp.distract));
    patch({ phase: dis ? 'distract' : 'answer', obsUsed: used, qi: 0, qStart: Date.now(), obsEnd: null, ansEnd: !dis && st.recall ? Date.now() + st.recall * 1000 : null });
  };
  const setAns = (v) => { const flags = { ...(sess.flags || {}) }; delete flags[q.id]; patch({ answers: { ...sess.answers, [q.id]: v }, flags }); };
  const flagOpen = (flag, from = 0) => { const cur = getSession(); const flags = { ...(cur.flags || {}) }; qs.slice(from).forEach((x) => { const a = cur.answers[x.id]; if (a == null || a === '') flags[x.id] = flags[x.id] || flag; }); return flags; };
  const stamp = () => ({ ...sess.times, [q.id]: (sess.times[q.id] || 0) + (Date.now() - (sess.qStart || Date.now())) });
  const finish = () => {
    const cur = getSession();
    if (cur.phase !== 'answer' || cur.rec) return;
    const rec = recordResult(cur, model);
    const results = [...(cur.results || []), { id: exId(cur.ex), score: rec.score, ok: rec.ok, n: rec.n, att: rec.att }];
    patch({ results });
    if (st.cont === 'batch') {
      const log = [...(cur.log || []), { id: exId(cur.ex), answers: cur.answers, score: rec.score }];
      toast(`${P(rec.score)} · ${U('saved for the end-of-session review', 'oturum sonu incelemesine kaydedildi')}`);
      advance({ log });
    } else patch({ phase: 'solution', rec, times: cur.times, focusQ: null });
  };
  // one press = one answer: a second submit within 300 ms (double tap, key repeat, an Enter that lands
  // in the next question's box) is ignored
  const submitQ = (flag) => {
    if (Date.now() - lastSubmit.current.t < 300) return;
    lastSubmit.current = { t: Date.now() };
    const a = sess.answers[q.id];
    if (typeof flag === 'string') patch({ flags: { ...(sess.flags || {}), [q.id]: flag }, answers: { ...sess.answers, [q.id]: null } });
    else if ((a == null || a === '') && !(sess.flags || {})[q.id]) patch({ flags: { ...(sess.flags || {}), [q.id]: 'skipped' } });
    const times = stamp();
    if (each && !sess.checked[q.id]) { patch({ times, checked: { ...sess.checked, [q.id]: true }, qStart: Date.now() }); return; }
    if (qi + 1 < qs.length) patch({ times, qi: qi + 1, qStart: Date.now() });
    else { patch({ times }); finish(); }
  };
  const advance = (extra = {}) => {
    const cur = { ...getSession(), ...extra };
    const c = cur.cfg || {};
    const queue = cur.queue ? [...cur.queue] : null;
    const timeUp = c.minutes && Date.now() - cur.started >= c.minutes * 60000;
    let nx = null;
    if (!timeUp) {
      if (c.drill) nx = cur.drillLeft > 0 ? drillExercise(parseId(c.drill.from), c.drill.tpl) : null;
      else if (queue) nx = queue.length ? parseId(queue.shift()) : null;
      else nx = nextExercise(c);
    }
    setFocus(null); setFocusCell(null);
    if (!nx) { saveSession({ ...cur, queue, phase: c.review ? 'done' : 'summary' }); return; }
    saveSession({ ...cur, queue, ex: nx, phase: 'start', answers: {}, flags: {}, checked: {}, times: {}, qi: 0, rec: null, n: (cur.n || 1) + 1, obsUsed: 0, paused: false, drillLeft: c.drill ? cur.drillLeft - 1 : null });
  };
  const repeat = () => { setFocus(null); patch({ phase: 'start', answers: {}, flags: {}, checked: {}, times: {}, qi: 0, rec: null, paused: false }); };
  // a short side session (same skill, or the same table again); its summary leads back here
  const sub = (cfg) => {
    const { parent, ...here } = getSession();
    if (!startSession(cfg)) { toast(U('No new exercise with this skill could be built at this level.', 'Bu seviyede bu beceriyle yeni alıştırma kurulamadı.')); return; }
    patch({ parent: here });
    setFocus(null); setFocusCell(null);
  };
  const drill = (x) => sub({ drill: { from: exId(ex), tpl: x.tpl, n: 3 } });
  const replay = (x) => sub({ replay: `${baseId(exId(ex))}:${x.tpl}` });
  const back = () => { const p = getSession().parent; setFocus(null); setFocusCell(null); saveSession(p); };
  keyRef.current = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.pal-bg, [role="dialog"]')) return;
    const tg = e.target; const typing = tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable);
    const cur = getSession(); if (!cur) return;
    const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (cur.phase === 'answer' && q && !(each && cur.checked[q.id])) {
      if (q.type === 'mc' && !typing && /^[1-9]$/.test(e.key)) { const c = q.choices[+e.key - 1]; stop(); if (c) setAns(c.key); return; }
      if (e.key === 'Enter' && !typing && tg && tg.tagName !== 'BUTTON' && tg.tagName !== 'A') { stop(); if (!e.repeat) submitQ(); return; }
    } else if (cur.phase === 'answer' && each && q && cur.checked[q.id] && e.key === 'Enter' && !typing && tg && tg.tagName !== 'BUTTON') { stop(); if (!e.repeat) submitQ(); return; }
    if (cur.phase === 'observe' && e.key === 'Enter' && !typing && tg && tg.tagName !== 'BUTTON') { stop(); if (!e.repeat) endObserve(); return; }
    if ((cur.phase === 'answer' || cur.phase === 'observe') && /^[0-9]$/.test(e.key) && !typing) stop();
  };
  const end = () => { if (st.cont === 'batch' && (sess.log || []).length) go('/obs/review'); else { saveSession(null); go('/obs'); } };

  // splitter (desktop)
  const drag = (e) => {
    const x0 = e.clientX, w0 = panelW;
    const mv = (ev) => { const w = Math.max(300, Math.min(760, w0 - (ev.clientX - x0))); setPanelW(w); };
    const upf = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', upf); try { localStorage.setItem('obs-panel-w', String(panelW)); } catch (err) {} };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', upf);
  };

  // what the material area shows
  const phase = sess.phase;
  let view = 'A', tapHandler = null, tapCells = null;
  const tapped = (q && (q.type === 'tap' || q.type === 'cells') && sess.answers[q.id]) || [];
  if (phase === 'observe' && sess.paused) view = 'hidden';
  else if (phase === 'distract') view = 'hidden';
  else if (phase === 'answer') {
    if (ex.mode === 'compare' || ex.mode === 'change') {
      view = 'B';
      const toggle = (k) => { const cur = (getSession().answers[q.id] || []); setAns(cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k]); };
      if (ex.fam === 'scene') tapHandler = toggle; else tapCells = toggle;
    } else if (!materialVisibleWhileAnswering(ex)) view = 'hidden';
  } else if (phase === 'solution') view = sess.ab || (ex.mode === 'compare' || ex.mode === 'change' ? 'B' : 'A');

  // solution highlights
  let highlights = [], cellHl = [], marks = {};
  if (phase === 'solution' || (phase === 'answer' && each && q && sess.checked[q.id])) {
    const res = Object.fromEntries(qs.map((x) => [x.id, check(x, sess.answers[x.id])]));
    const sc = ex.fam === 'scene' ? (view === 'B' ? model.B : model) : null;
    const show = phase === 'answer' ? [q] : sess.focusQ ? qs.filter((x) => x.id === sess.focusQ) : sess.showAll === false ? [] : qs.filter((x) => !res[x.id].ok);
    show.forEach((x) => {
      const n = qs.indexOf(x) + 1;
      if (sc) rectsOf(sc, x.evidence || []).forEach((r) => highlights.push({ ...r, kind: sess.focusQ ? 'focus' : res[x.id].ok ? 'ok' : 'miss', n }));
      else {
        (x.cells || []).forEach((c) => cellHl.push({ cell: c, kind: sess.focusQ ? 'focus' : res[x.id].ok ? 'ok' : 'miss' }));
        const m = !res[x.id].ok && missOf(model, x, sess.answers[x.id]);
        if (m) m.near.forEach((c) => { if (!(x.cells || []).some((d) => d[0] === c[0] && d[1] === c[1])) cellHl.push({ cell: c, kind: 'near' }); });
      }
    });
    if (ex.fam === 'table' && ex.mode === 'change' && view === 'B') {
      const want = new Set(qs[0].answer);
      (sess.answers[qs[0].id] || []).forEach((k) => (marks[k] = want.has(k) ? 'hit' : 'false'));
    }
  }
  const showWhere = (x) => {
    patch({ focusQ: x.id });
    if (ex.fam === 'scene') {
      const sc = (sess.ab || (ex.mode === 'compare' ? 'B' : 'A')) === 'B' ? model.B : model;
      const r = union(rectsOf(sc, x.evidence || []));
      setFocus(r ? { rect: r, nonce: Date.now() } : { fit: true, nonce: Date.now() });
    } else if ((x.cells || []).length) setFocusCell({ cell: x.cells[0], nonce: Date.now() });
    if (matRef.current && window.innerWidth < 900) matRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const backToFull = () => { patch({ focusQ: null }); setFocus({ fit: true, nonce: Date.now() }); };

  const stateKey = `${exId(ex)}:${view}`;
  return (
    <div class="screen obs-run" data-notr>
      <div class="obs-top">
        <button class="icon-btn" onClick={() => go('/obs')} aria-label={U('Back to the Observation Lab', 'Gözlem Laboratuvarı\'na dön')}><Icon name="back" size={18} /></button>
        <div class="obs-top-t"><b>{kindName(ex, lang)}</b><small>{`${nm(MODE_N[ex.mode])} · ${U('level', 'seviye')} ${ex.level} · #${sess.n || 1}${sess.queue ? ` · ${U('revision', 'tekrar')}` : ''}`}</small></div>
        {phase === 'observe' && sess.obsEnd && <Countdown end={sess.obsEnd} paused={sess.paused} left={sess.left} onDone={endObserve} />}
        {phase === 'answer' && sess.ansEnd && <Countdown end={sess.ansEnd} onDone={() => { patch({ times: stamp(), flags: flagOpen('timeout', qi) }); finish(); }} />}
        <button class="btn ghost sm obs-panel-tg" onClick={() => setPanelOpen(!panelOpen)} aria-pressed={!panelOpen}>{panelOpen ? U('Hide panel', 'Paneli gizle') : U('Show panel', 'Paneli göster')}</button>
        <button class="btn ghost sm" onClick={end}>{U('End session', 'Oturumu bitir')}</button>
      </div>
      <div class={`obs-body ${panelOpen ? '' : 'panel-closed'}`} style={{ '--obs-pw': `${panelW}px` }}>
        <div class={`obs-mat fam-${ex.fam} ${view === 'hidden' || phase === 'distract' || phase === 'done' ? 'is-hidden' : ''}`} ref={matRef}>
          {phase === 'distract' ? <Distract seed={ex.seed} onDone={(ok) => patch({ phase: 'answer', distract: ok, qi: 0, qStart: Date.now(), ansEnd: st.recall ? Date.now() + st.recall * 1000 : null })} />
            : phase === 'done' ? <div class="obs-hidden"><Icon name="check" size={30} /><b>{U('Revision session finished', 'Tekrar oturumu bitti')}</b></div>
            : <Material ex={ex} model={model} view={view} lang={lang} highlights={highlights} cellHl={cellHl} focus={focus} focusCell={focusCell} tapped={tapped} onTap={tapHandler} tapCells={tapCells} marks={marks} stateKey={stateKey} />}
          {phase === 'solution' && (ex.mode === 'compare' || ex.mode === 'change') && (
            <div class="obs-ab" role="group" aria-label="A / B">
              {['A', 'B'].map((k) => <button class={`chip sm ${view === k ? 'on' : ''}`} aria-pressed={view === k} onClick={() => patch({ ab: k })}>{k === 'A' ? U('Before (A)', 'Önce (A)') : U('After (B)', 'Sonra (B)')}</button>)}
              <small class="muted">{U('Zoom stays the same when you switch.', 'Geçiş yaparken yakınlaştırma korunur.')}</small>
            </div>
          )}
        </div>
        {panelOpen && <div class="obs-split" onPointerDown={drag} role="separator" aria-orientation="vertical" aria-label={U('Resize panel', 'Paneli boyutlandır')} />}
        {panelOpen && (
          <aside class="obs-panel">
            {phase === 'observe' && (
              <div class="obs-ph">
                <h2>{U('Observe', 'Gözlemle')}</h2>
                <p class="muted">{ex.mode === 'compare' || ex.mode === 'change' ? U('Study version A. Next you will see version B and mark what changed.', 'A sürümünü incele. Sonra B sürümünü görüp değişenleri işaretleyeceksin.') : ex.mode === 'reconstruct' ? U('Study the table. Afterwards you rebuild one row from memory.', 'Tabloyu incele. Sonra bir satırı hafızandan yeniden kuracaksın.') : U('Study the picture. It will be hidden while you answer.', 'Resmi incele. Cevaplarken gizlenecek.')}</p>
                <p class="small muted">{sess.obsEnd ? U('The clock started once the material was on screen.', 'Süre, materyal ekrana geldiğinde başladı.') : U('No time limit — continue when you are ready.', 'Süre sınırı yok — hazır olunca devam et.')}</p>
                <div class="obs-row">
                  {!exam && sess.obsEnd && <button class="btn ghost" onClick={() => (sess.paused ? patch({ paused: false, obsEnd: Date.now() + sess.left }) : patch({ paused: true, left: Math.max(0, sess.obsEnd - Date.now()) }))}>{sess.paused ? U('Resume', 'Devam') : U('Pause (hides the picture)', 'Duraklat (resmi gizler)')}</button>}
                  <button class="btn primary" onClick={endObserve}>{U("I'm ready — questions", 'Hazırım — sorular')}</button>
                </div>
              </div>
            )}
            {phase === 'distract' && <p class="muted obs-ph">{U('Solve the interference task, then the questions follow.', 'Araya giren görevi çöz, sonra sorular gelecek.')}</p>}
            {phase === 'answer' && q && (
              <div class="obs-ph">
                <div class="obs-qhead"><span>{`${U('Question', 'Soru')} ${qi + 1}/${qs.length}`}</span><span class="obs-dots">{qs.map((x, i) => <i class={i === qi ? 'cur' : sess.answers[x.id] != null ? 'done' : ''} />)}</span></div>
                <p class="obs-q">{tx(q.q, lang)}</p>
                <AnswerInput q={q} lang={lang} value={sess.answers[q.id]} onChange={setAns} onSubmit={() => submitQ()} disabled={each && sess.checked[q.id]} />
                {each && sess.checked[q.id] && (() => { const c = check(q, sess.answers[q.id]); return (
                  <div class={`obs-fb ${c.ok ? 'ok' : 'bad'}`}><b>{c.ok ? U('Correct', 'Doğru') : U('Not quite', 'Tam değil')}</b> — {U('answer', 'cevap')}: {fmtCorrect(q, lang)}<p>{capF(tx((!c.ok && (missOf(model, q, sess.answers[q.id]) || {}).text) || q.explain, lang))}</p></div>
                ); })()}
                <div class="obs-row">
                  {!exam && qi > 0 && !each && <button class="btn ghost" onClick={() => patch({ times: stamp(), qi: qi - 1, qStart: Date.now() })}>{U('Previous', 'Önceki')}</button>}
                  {!(each && sess.checked[q.id]) && <button class="btn ghost" onClick={() => submitQ('unknown')}>{U("I don't know", 'Bilmiyorum')}</button>}
                  <button class="btn primary" onClick={() => submitQ()}>{each && !sess.checked[q.id] ? U('Check', 'Kontrol et') : qi + 1 < qs.length ? U('Next question', 'Sonraki soru') : U('Finish and show the answers', 'Bitir ve cevapları göster')}</button>
                </div>
              </div>
            )}
            {phase === 'solution' && <Solution ex={ex} model={model} sess={sess} lang={lang} st={st} onWhere={showWhere} onFull={backToFull} onNext={() => advance()} onRepeat={repeat} onDrill={drill} onReplay={replay} />}
            {phase === 'summary' && <Summary sess={sess} lang={lang} onBack={sess.parent ? back : null} onEnd={() => { saveSession(null); go('/obs'); }} />}
            {phase === 'done' && <div class="obs-ph"><button class="btn primary" onClick={() => { saveSession(null); go('/obs/mistakes'); }}>{U('Back to the mistake notebook', 'Hata defterine dön')}</button></div>}
          </aside>
        )}
        {!panelOpen && <button class="btn primary obs-reopen" onClick={() => setPanelOpen(true)}>{phase === 'solution' ? U('Answers', 'Cevaplar') : U('Questions', 'Sorular')}</button>}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ answer review
function Solution({ ex, model, sess, lang, st, onWhere, onFull, onNext, onRepeat, onDrill, onReplay, embedded = false }) {
  const qs = model.questions;
  const st0 = getState();
  const rec = sess.rec;
  const [left, setLeft] = useState(st.cont === 'auto' && !embedded ? st.autoDelay : null);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (left == null || paused) return;
    if (left <= 0) { onNext(); return; }
    const id = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(id);
  }, [left, paused]);
  const res = qs.map((q) => check(q, sess.answers[q.id]));
  const score = res.reduce((a, b) => a + b.score, 0) / Math.max(1, qs.length);
  const flags = sess.flags || {};
  const miss = qs.map((q, i) => (res[i].ok ? null : missOf(model, q, sess.answers[q.id])));
  const STATE = { unknown: U("you said you didn't know", 'bilmiyorum dedin'), skipped: U('skipped', 'boş geçildi'), timeout: U('time ran out', 'süre doldu'), blank: U('no answer', 'cevap yok') };
  const [ai, setAi] = useState({});
  const ask = async (q, action) => {
    setPaused(true);
    setAi((x) => ({ ...x, [q.id]: { busy: true } }));
    try {
      const text = await askProfessor(action, { model, q, ex, user: fmtAnswer(q, sess.answers[q.id], 'en'), correct: fmtCorrect(q, 'en'), lang });
      setAi((x) => ({ ...x, [q.id]: { text } }));
    } catch (e) { setAi((x) => ({ ...x, [q.id]: { err: e.message === 'no-key' ? U('Add a Claude API key in Settings to use the AI professor.', 'AI hocayı kullanmak için Ayarlar\'dan Claude API anahtarı ekle.') : e.message } })); }
  };
  return (
    <div class="obs-sol" onPointerDown={() => left != null && setPaused(true)} onFocusCapture={() => left != null && setPaused(true)}>
      <div class="obs-sol-h">
        <div class={`obs-score ${score >= 0.85 ? 'ok' : score < 0.5 ? 'bad' : ''}`}><b>{P(score)}</b><small>{`${res.filter((r) => r.ok).length}/${qs.length} ${U('correct', 'doğru')}`}</small></div>
        <div class="obs-sol-meta small muted">
          {rec && rec.first === false && <span>{U('Seen before — counted separately from first attempts.', 'Daha önce görüldü — ilk denemelerden ayrı sayılır.')}</span>}
          {sess.obsUsed ? <span>{`${U('Observed for', 'Gözlem süresi')} ${sess.obsUsed} s`}</span> : null}
          {sess.distract != null && <span>{`${U('Interference', 'Araya giren görev')}: ${sess.distract}/3`}</span>}
        </div>
      </div>
      {!embedded && (
        <div class="obs-next">
          <button class="btn primary" onClick={onNext}><Icon name="play" size={16} /> {U('Next unseen exercise', 'Sıradaki görülmemiş alıştırma')}{left != null && !paused ? ` · ${left}s` : ''}</button>
          {left != null && <button class="btn ghost sm" disabled={paused} onClick={() => setPaused(true)}>{paused ? U('Auto-continue paused', 'Otomatik geçiş durdu') : U('Stay here', 'Burada kal')}</button>}
          <button class="btn ghost sm" onClick={onRepeat}>{U('Repeat this one', 'Bunu tekrarla')}</button>
        </div>
      )}
      <div class="obs-row small">
        <label class="obs-check"><input type="checkbox" checked={sess.showAll !== false && !sess.focusQ} onChange={(e) => patch({ showAll: e.currentTarget.checked, focusQ: null })} /> {U('Show all missed details on the picture', 'Kaçırılan tüm ayrıntıları resimde göster')}</label>
        {sess.focusQ && <button class="link-btn" onClick={onFull}>{U('Back to the full view', 'Tam görünüme dön')}</button>}
      </div>
      {!hasKey() && !embedded && <p class="small muted">{U('Explanations are worked out on this device from the exercise data. ', 'Açıklamalar bu cihazda alıştırma verisinden çıkarılır. ')}<button class="link-btn" onClick={openAiSettings}>{U('Add a Claude API key for the AI coach', 'AI koç için Claude API anahtarı ekle')}</button></p>}
      <ol class="obs-sol-list">
        {qs.map((q, i) => (
          <li class={res[i].ok ? 'ok' : 'bad'}>
            <div class="obs-sol-q"><span class="obs-k">{i + 1}</span><span>{tx(q.q, lang)}</span><span class={`obs-badge ${res[i].ok ? 'ok' : 'bad'}`}>{res[i].ok ? '✓' : res[i].score > 0 ? `${P(res[i].score)}` : '✗'}</span></div>
            <div class="obs-sol-a"><span>{U('Your answer', 'Cevabın')}: <b>{STATE[flags[q.id]] && (sess.answers[q.id] == null || sess.answers[q.id] === '') ? `— ${STATE[flags[q.id]]}` : fmtAnswer(q, sess.answers[q.id], lang)}</b></span><span>{U('Correct', 'Doğrusu')}: <b>{fmtCorrect(q, lang)}</b></span></div>
            <p class="obs-sol-e">{!hasKey() && <span class="obs-local">{U('Local explanation', 'Yerel açıklama')}</span>}{capF(tx(miss[i] ? miss[i].text : q.explain, lang))}</p>
            {q.type === 'tap' && q.changes && <ul class="obs-chg">{q.changes.filter((c) => !c.d.en.startsWith('(')).map((c) => <li class={(sess.answers[q.id] || []).includes(c.id) ? 'hit' : 'miss'}>{tx(c.d, lang)}</li>)}</ul>}
            <div class="obs-row">
              {((q.evidence || []).length || (q.cells || []).length) ? <button class="btn ghost sm" onClick={() => onWhere(q)}><Icon name="target" size={15} /> {U('Show me where', 'Nerede olduğunu göster')}</button> : null}
              {!embedded && !res[i].ok && onDrill && q.tpl && !(sess.cfg && sess.cfg.drill) && <button class="btn ghost sm" onClick={() => onDrill(q)}><Icon name="refresh" size={15} /> {U('Practise the same skill', 'Aynı beceriyi çalış')}</button>}
              {!embedded && !res[i].ok && onReplay && q.tpl && !(sess.cfg && (sess.cfg.replay || sess.cfg.drill)) && <button class="btn ghost sm" onClick={() => onReplay(q)}><Icon name="eye" size={15} /> {U('Review the first question', 'İlk soruyu incele')}</button>}
              {!embedded && <CoachButton ctx={{
                module: 'observation-lab', title: tx(q.q, lang),
                data: { exercise: { kind: ex.kind, mode: ex.mode, level: ex.level }, question: tx(q.q, 'en'), user_answer: fmtAnswer(q, sess.answers[q.id], 'en'), evidence: evidenceData(model, q, ex) },
                key: { correct: fmtCorrect(q, 'en'), explanation: tx(miss[i] ? miss[i].text : q.explain, 'en') },
                records: (() => { const a = skillAdvice(st0.obs); return { new_questions: a.n, mistakes: (a.wrong || []).length, top_confusion: a.conf || null }; })(),
                local: { missed: res[i].ok ? null : (miss[i] ? miss[i].text : q.explain), simplify: q.explain, level: levelLocal(st0.obs, lang) },
              }} />}
              {hasKey() && <select class="obs-ai" value="" onChange={(e) => { const v = e.currentTarget.value; e.currentTarget.value = ''; v && ask(q, v); }} aria-label={U('Ask the AI professor', 'AI hocaya sor')}>
                <option value="">{U('Ask the AI professor…', 'AI hocaya sor…')}</option>
                {ACTIONS.map(([k, en, trs]) => <option value={k}>{U(en, trs)}</option>)}
              </select>}
            </div>
            {ai[q.id] && <div class="obs-aiout">{ai[q.id].busy ? <span><span class="spin" /> {U('Thinking…', 'Düşünüyor…')}</span> : ai[q.id].err ? <span class="bad">{ai[q.id].err}</span> : <><small class="muted">{U('AI answer based on the exercise data, not on the picture itself.', 'AI cevabı alıştırmanın verisine dayanır, resmin kendisine değil.')}</small><p>{ai[q.id].text}</p></>}</div>}
          </li>
        ))}
      </ol>
    </div>
  );
}

// ------------------------------------------------------------------ end of a timed session, a drill or a replay
function Summary({ sess, lang, onBack, onEnd }) {
  const r = sess.results || [];
  const by = (att) => r.filter((x) => x.att === att);
  const sum = (xs) => xs.reduce((a, x) => ({ ok: a.ok + x.ok, n: a.n + x.n }), { ok: 0, n: 0 });
  const all = sum(r);
  const c = sess.cfg || {};
  const title = c.drill ? U('Same skill — done', 'Aynı beceri — bitti') : c.replay ? U('Review — done', 'İnceleme — bitti') : c.minutes ? U(`${c.minutes}-minute session — done`, `${c.minutes} dakikalık oturum — bitti`) : U('Session — done', 'Oturum — bitti');
  const NAMES = { first: U('First attempts', 'İlk denemeler'), replay: U('Exact replays', 'Aynı soruyu tekrar'), transfer: U('New questions, same skill', 'Aynı beceride yeni sorular'), review: U('Mistake revision', 'Hata tekrarı') };
  const mins = Math.max(1, Math.round((Date.now() - (sess.started || Date.now())) / 60000));
  const head = useRef(null);
  useEffect(() => { head.current && head.current.focus({ preventScroll: true }); }, []);
  return (
    <div class="obs-ph obs-summary">
      <h2 tabIndex={-1} ref={head}>{title}</h2>
      <p class="obs-q">{`${all.ok}/${all.n} ${U('correct', 'doğru')} · ${r.length} ${U(r.length === 1 ? 'exercise' : 'exercises', 'alıştırma')} · ${mins} ${U('min', 'dk')}`}</p>
      <ul class="obs-sumlist">
        {['first', 'replay', 'transfer', 'review'].filter((k) => by(k).length).map((k) => { const x = sum(by(k)); return <li><span>{NAMES[k]}</span><b>{`${x.ok}/${x.n}`}</b></li>; })}
      </ul>
      <p class="small muted">{U('First attempts, exact replays and new questions are counted separately; only first attempts move your level.', 'İlk denemeler, aynı sorunun tekrarı ve yeni sorular ayrı sayılır; seviyeni yalnızca ilk denemeler değiştirir.')}</p>
      <div class="obs-row">
        {onBack && <button class="btn primary" onClick={onBack}><Icon name="back" size={16} /> {U('Back to the session', 'Oturuma dön')}</button>}
        <button class={`btn ${onBack ? 'ghost' : 'primary'}`} onClick={onEnd}>{U('Finish', 'Bitir')}</button>
        <button class="btn ghost" onClick={() => { saveSession(null); go('/obs/mistakes'); }}>{U('My mistakes', 'Yanlışlarım')}</button>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ end-of-session review (batch mode)
function SessionReview() {
  const s = useStore();
  const st = settingsOf(s);
  const lang = trainLang(st);
  const sess = getSession();
  const log = (sess && sess.log) || [];
  const [i, setI] = useState(0);
  const [focus, setFocus] = useState(null);
  const [fc, setFc] = useState(null);
  if (!log.length) return <div class="screen" data-notr><Header back title={U('Session review', 'Oturum incelemesi')} /><p class="muted">{U('Nothing to review yet.', 'Henüz incelenecek bir şey yok.')}</p></div>;
  const item = log[Math.min(i, log.length - 1)];
  const ex = parseId(item.id);
  const model = build(ex);
  const view = ex.mode === 'compare' || ex.mode === 'change' ? 'B' : 'A';
  const res = model.questions.map((q) => check(q, item.answers[q.id]));
  const highlights = [], cellHl = [];
  model.questions.forEach((q, k) => { if (!res[k].ok) { if (ex.fam === 'scene') rectsOf(view === 'B' ? model.B : model, q.evidence || []).forEach((r) => highlights.push({ ...r, kind: 'miss', n: k + 1 })); else (q.cells || []).forEach((c) => cellHl.push({ cell: c, kind: 'miss' })); } });
  const fake = { answers: item.answers, rec: null };
  return (
    <div class="screen obs-run" data-notr>
      <div class="obs-top">
        <button class="icon-btn" onClick={() => { saveSession(null); go('/obs'); }} aria-label={U('Close', 'Kapat')}><Icon name="x" size={18} /></button>
        <div class="obs-top-t"><b>{U('Session review', 'Oturum incelemesi')}</b><small>{`${log.length} ${U('exercises', 'alıştırma')} · ${P((log.reduce((a, b) => a + b.score, 0) / log.length))}`}</small></div>
        <div class="obs-row">{log.map((x, k) => <button class={`chip sm ${k === i ? 'on' : ''}`} onClick={() => setI(k)}>{`${k + 1} · ${P(x.score)}`}</button>)}</div>
      </div>
      <div class="obs-body">
        <div class="obs-mat"><Material ex={ex} model={model} view={view} lang={lang} highlights={highlights} cellHl={cellHl} focus={focus} focusCell={fc} stateKey={`rev:${item.id}`} /></div>
        <div class="obs-split" />
        <aside class="obs-panel"><Solution embedded ex={ex} model={model} sess={fake} lang={lang} st={st} onWhere={(q) => { if (ex.fam === 'scene') { const r = union(rectsOf(view === 'B' ? model.B : model, q.evidence || [])); setFocus(r ? { rect: r, nonce: Date.now() } : null); } else if ((q.cells || []).length) setFc({ cell: q.cells[0], nonce: Date.now() }); }} onFull={() => setFocus({ fit: true, nonce: Date.now() })} onNext={() => {}} onRepeat={() => {}} /></aside>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ mistake notebook
function Mistakes() {
  const s = useStore();
  const st = settingsOf(s);
  const lang = trainLang(st);
  const list = ((s.obs && s.obs.mistakes) || []).slice().reverse();
  const [cat, setCat] = useState('all');
  const cats = Object.keys(CATS).filter((c) => list.some((m) => m.cat === c));
  const shown = list.filter((m) => cat === 'all' || m.cat === cat).slice(0, 120);
  const practise = () => {
    const ids = [...new Set(list.filter((m) => cat === 'all' || m.cat === cat).map((m) => m.id))].slice(0, 10);
    if (!ids.length) return;
    startSession({ review: ids }); go('/obs/run');
  };
  return (
    <div class="screen obs-mist" data-notr>
      <Header back kicker={U('Observation Lab', 'Gözlem Laboratuvarı')} title={U('Mistake notebook', 'Hata defteri')} />
      <Advice s={s} lang={lang} />
      <p class="muted small">{U('Every wrong answer is kept with its exercise, so it can be rebuilt exactly. The category describes the kind of error; the cause is only a hypothesis.', 'Her yanlış cevap alıştırmasıyla birlikte saklanır; böylece birebir yeniden kurulabilir. Kategori hatanın türünü anlatır; nedeni yalnızca bir hipotezdir.')}</p>
      <div class="obs-chips">
        <button class={`chip sm ${cat === 'all' ? 'on' : ''}`} onClick={() => setCat('all')}>{`${U('All', 'Tümü')} · ${list.length}`}</button>
        {cats.map((c) => <button class={`chip sm ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}>{`${nm(CATS[c])} · ${list.filter((m) => m.cat === c).length}`}</button>)}
      </div>
      <button class="btn primary" disabled={!shown.length} onClick={practise}><Icon name="history" size={16} /> {U('Practise these exercises again (up to 10)', 'Bu alıştırmaları yeniden çalış (en fazla 10)')}</button>
      {!shown.length && <p class="muted">{U('No mistakes recorded yet.', 'Henüz kayıtlı hata yok.')}</p>}
      <ul class="obs-mlist">
        {shown.map((m) => {
          const ex = parseId(m.id);
          let q = null;
          try { q = build(ex).questions.find((x) => x.id === m.qid); } catch (e) { q = null; }
          if (!q) return null;
          return (
            <li>
              <div class="small muted">{`${new Date(m.t).toLocaleDateString(lang === 'tr' ? 'tr-TR' : 'en-GB')} · ${kindName(ex, lang)} · ${nm(MODE_N[ex.mode])} · ${U('level', 'seviye')} ${ex.level} · ${nm(CATS[m.cat])}${m.prev ? ` · ${U('repeated', 'tekrar')} ×${m.prev + 1}` : ''}`}</div>
              <p>{tx(q.q, lang)}</p>
              <div class="obs-sol-a small"><span>{U('You', 'Sen')}: <b>{fmtAnswer(q, m.answer, lang)}</b></span><span>{U('Correct', 'Doğrusu')}: <b>{fmtCorrect(q, lang)}</b></span><span>{`${Math.round((m.ms || 0) / 1000)} s`}</span></div>
              <p class="small muted">{capF(tx(q.explain, lang))}</p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// the coach's local "assess my level" text: counts from the records, nothing else
function levelLocal(obs, lang) {
  const a = skillAdvice(obs);
  const lv = ((obs && obs.settings) || {}).level;
  if (a.kind === 'start') return lang === 'tr' ? `Değerlendirme için en az 8 yeni soru gerekiyor; şimdilik ${a.n} var.` : `An assessment needs at least 8 new questions; you have ${a.n}.`;
  const ok = a.n - (a.wrong || []).length;
  return lang === 'tr' ? `Seviye ${lv}. Son ${a.n} yeni sorunun ${ok} tanesi doğru.${a.info ? ` En sık hata: ${a.info.what.tr}.` : ''}` : `Level ${lv}. ${ok} of your last ${a.n} new questions were right.${a.info ? ` Most frequent mistake: ${a.info.what.en}.` : ''}`;
}

// ------------------------------------------------------------------ one skill suggestion from the records
export function Advice({ s, lang }) {
  const a = skillAdvice(s.obs);
  const [open, setOpen] = useState(null); // which number's records are listed
  const noAns = (xs) => xs.filter((x) => x.state && x.state !== 'answered').length;
  const Num = ({ k, n }) => <button class="link-btn adv-n" aria-expanded={open === k} onClick={() => setOpen(open === k ? null : k)}>{n}</button>;
  const drill = () => { if (startSession({ drill: { from: a.from, tpl: a.tpl, n: 3 }, minutes: 3 })) go('/obs/run'); else toast(U('No exercise with this skill could be built.', 'Bu beceriyle alıştırma kurulamadı.')); };
  const example = () => { try { const q = build(parseId(a.from)).questions.find((x) => x.tpl === a.tpl); return q ? tx(q.q, lang) : ''; } catch (e) { return ''; } };
  const list = open === 'n' ? a.basis : open === 'w' ? a.wrong : open === 'c' ? a.hits : null;
  let body, act;
  if (a.kind === 'start') {
    body = U(`A suggestion needs at least 8 first-attempt questions; you have ${a.n} so far. A short starter round:`, `Öneri için en az 8 yeni soru gerekiyor; şimdilik ${a.n} tane var. Kısa bir başlangıç turu:`);
    act = <button class="btn primary sm" onClick={() => startQuick('ob5')}>{U('Order book · 5 min', 'Emir defteri · 5 dk')}</button>;
  } else if (a.kind === 'clean') {
    body = <>{U('All of your last ', 'Son ')}<Num k="n" n={a.n} />{U(' new questions were right. Try a harder level in a 5-minute session.', ' yeni sorunun hepsi doğru. 5 dakikalık bir oturumda daha zor bir seviye dene.')}</>;
    act = <button class="btn primary sm" onClick={() => startQuick('ob5')}>{U('Order book · 5 min', 'Emir defteri · 5 dk')}</button>;
  } else {
    const na = noAns(a.wrong);
    const lead = <>{U('In your last ', 'Son ')}<Num k="n" n={a.n} />{U(' new questions you made ', ' yeni soruda ')}<Num k="w" n={a.wrong.length} />{U(` mistakes${na ? ` (${na} without an answer)` : ''}.`, ` hata yaptın${na ? ` (${na} tanesi cevapsız)` : ''}.`)}</>;
    if (a.kind === 'conf') {
      body = <>{lead} {U('In ', '')}<Num k="c" n={a.hits.length} />{U(` of them ${a.info.what.en}.`, ` tanesinde ${a.info.what.tr}.`)}</>;
      act = <button class="btn primary sm" onClick={drill}>{U(`Start 3 minutes of ${a.info.drill.en}`, `3 dakikalık ${a.info.drill.tr} çalışmasını başlat`)}</button>;
    } else if (a.kind === 'tpl') {
      body = <>{lead} <Num k="c" n={a.hits.length} />{U(' of them were the same kind of question: ', ' tanesi aynı soru türündeydi: ')}<i>{`“${example()}”`}</i></>;
      act = <button class="btn primary sm" onClick={drill}>{U('Practise this kind of question for 3 minutes', 'Bu soru türünü 3 dakika çalış')}</button>;
    } else {
      body = <>{lead} {U('No single kind of mistake stands out yet; a mixed 5-minute session keeps the data coming.', 'Henüz öne çıkan tek bir hata türü yok; karışık 5 dakikalık bir oturum daha fazla veri sağlar.')}</>;
      act = <button class="btn primary sm" onClick={() => startQuick('ob5')}>{U('Order book · 5 min', 'Emir defteri · 5 dk')}</button>;
    }
  }
  return (
    <section class="obs-advice" aria-label={U('Suggestion from your records', 'Kayıtlarına göre öneri')}>
      <b class="small">{U('Suggestion from your records', 'Kayıtlarına göre öneri')}</b>
      <p>{body}</p>
      {act}
      {list && (
        <ul class="obs-basis small">
          {list.map((x) => (
            <li class={x.ok ? 'ok' : 'bad'}><span>{x.ok ? '✓' : '✗'}</span><span>{`${new Date(x.t).toLocaleDateString(lang === 'tr' ? 'tr-TR' : 'en-GB')} · ${kindName(parseId(x.id), lang)} · ${U('level', 'seviye')} ${x.level}`}</span>
              <span class="muted">{(() => { try { const q = build(parseId(x.id)).questions.find((y) => y.id === x.qid); return q ? tx(q.q, lang) : ''; } catch (e) { return ''; } })()}</span></li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ------------------------------------------------------------------ analytics
function Bars({ rows }) {
  return (
    <table class="obs-bars"><tbody>
      {rows.map(([label, v, n]) => <tr><th scope="row">{label}</th><td><span class="obs-bar"><i style={{ width: `${P(v)}` }} /></span></td><td class="num">{n ? `${P(v)}` : '—'}</td><td class="num muted">{n}</td></tr>)}
    </tbody></table>
  );
}
function ObsStats() {
  const s = useStore();
  const st = settingsOf(s);
  const lang = trainLang(st);
  const h = (s.obs && s.obs.history) || [];
  const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);
  const per = h.flatMap((x) => x.per.map((p) => ({ ...p, ex: x })));
  const group = (keyf, items, labelf) => {
    const m = new Map();
    items.forEach((x) => { const k = keyf(x); if (k == null) return; if (!m.has(k)) m.set(k, []); m.get(k).push(x); });
    return [...m.entries()].map(([k, arr]) => [labelf(k), avg(arr.map((x) => x.score)), arr.length]);
  };
  // first attempts measure observation; exact replays measure memory of that table; transfer = new tables, same skill
  const attOf = (x) => x.att || (x.first && !x.review ? 'first' : 'replay');
  const first = h.filter((x) => attOf(x) === 'first'), rep = h.filter((x) => attOf(x) === 'replay' || attOf(x) === 'review'), tra = h.filter((x) => attOf(x) === 'transfer');
  const ms = per.filter((p) => p.ms > 0).map((p) => p.ms);
  return (
    <div class="screen obs-statsp" data-notr>
      <Header back kicker={U('Observation Lab', 'Gözlem Laboratuvarı')} title={U('Analytics', 'Analitik')} />
      <Advice s={s} lang={lang} />
      {!h.length ? <p class="muted">{U('No exercises yet. Your accuracy will appear here by question type, scene type, level and observation time.', 'Henüz alıştırma yok. Doğruluğun burada soru türüne, sahne türüne, seviyeye ve gözlem süresine göre görünecek.')}</p> : (
        <>
          <div class="obs-stats-row">
            <div><b>{h.length}</b><small>{U('exercises', 'alıştırma')}</small></div>
            <div><b>{P(avg(first.map((x) => x.score)))}</b><small>{`${U('first-time exercises', 'ilk kez görülen')} (${first.length})`}</small></div>
            <div><b>{rep.length ? P(avg(rep.map((x) => x.score))) : '—'}</b><small>{`${U('repeated / revision', 'tekrar / revizyon')} (${rep.length})`}</small></div>
            <div><b>{tra.length ? P(avg(tra.map((x) => x.score))) : '—'}</b><small>{`${U('new tables, same skill', 'aynı beceride yeni tablolar')} (${tra.length})`}</small></div>
          </div>
          <p class="small muted">{`${U('Average answer time', 'Ortalama cevap süresi')}: ${ms.length ? `${(avg(ms) / 1000).toFixed(1).replace('.', lang === 'tr' ? ',' : '.')} s` : '—'}`}</p>
          <p class="small muted">{U('Progress in observation ability is measured on first-time exercises only; repeats measure memory of that picture.', 'Gözlem becerisindeki ilerleme yalnızca ilk kez görülen alıştırmalarla ölçülür; tekrarlar o resmin hatırlanmasını ölçer.')}</p>
          <h2>{U('By question type', 'Soru türüne göre')}</h2>
          <Bars rows={group((p) => p.fam, per, (k) => nm(FAM_N[k]) || k).sort((a, b) => a[1] - b[1])} />
          <h2>{U('By material', 'Materyale göre')}</h2>
          <Bars rows={group((x) => `${x.fam}:${x.kind}`, h, (k) => { const [f, kd] = k.split(':'); return tx(f === 'scene' ? SCENE_NAMES[kd] : TABLE_NAMES[kd], lang); })} />
          <h2>{U('By mode', 'Moda göre')}</h2>
          <Bars rows={group((x) => x.mode, h, (k) => nm(MODE_N[k]))} />
          <h2>{U('By level', 'Seviyeye göre')}</h2>
          <Bars rows={group((x) => Math.ceil(x.level / 4), h, (k) => `${(k - 1) * 4 + 1}–${k * 4}`).sort((a, b) => (a[0] < b[0] ? -1 : 1))} />
          <h2>{U('By observation time used', 'Kullanılan gözlem süresine göre')}</h2>
          <Bars rows={group((x) => (x.obsSec ? (x.obsSec <= 10 ? 1 : x.obsSec <= 30 ? 2 : x.obsSec <= 60 ? 3 : 4) : null), h, (k) => ['', '≤ 10 s', '11–30 s', '31–60 s', '> 60 s'][k]).sort((a, b) => (a[0] < b[0] ? -1 : 1))} />
        </>
      )}
    </div>
  );
}
