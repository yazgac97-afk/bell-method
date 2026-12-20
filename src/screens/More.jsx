import { useState } from 'preact/hooks';
import { useStore, update, replaceAll, resetAll, getState } from '../store.js';
import { Card, Header, Icon, go, toast } from '../components/ui.jsx';
import { MODULES } from '../modules/index.js';
import { preloadPaintings } from '../components/PaintingView.jsx';
import { TONES, themeOf } from '../nav9.js';
import { listBackups, readBackup, census, SCHEMA } from '../migrate.js';
import { lastMigration } from '../store.js';
import { ACTIONS, DEFAULTS, keymapOf, keyOf, conflicts, pretty, RESERVED } from '../keymap.js';
import { useEffect } from 'preact/hooks';

export function DataSafety() {
  const s = useStore();
  const [list, setList] = useState(() => listBackups(localStorage));
  const [armed, setArmed] = useState(null);
  const c = census(s);
  return (
    <Card>
      <div class="kicker brass">Data safety</div>
      <p class="small"><span>{`Data schema v${s.schema || 1} (current v${SCHEMA}).`}</span> <span>Your records:</span> {Object.entries(c).map(([k, v]) => <span class="census-i">{`${v} ${k}`}</span>)}</p>
      {lastMigration && lastMigration.migrated && <p class="small" style={{ color: 'var(--green)' }}>Upgraded from schema v{lastMigration.from} this session — a snapshot of the old data was saved first.</p>}
      {lastMigration && lastMigration.error && <p class="small" style={{ color: 'var(--red)' }}>Upgrade skipped to protect your data: {lastMigration.error}</p>}
      {list.length ? list.map((b) => (
        <div class="plan-row" style={{ marginTop: 6 }}>
          <span><b>Snapshot · schema v{b.schema}</b><br /><span class="tag">{String(b.at).slice(0, 16).replace('T', ' ')} · <span>{`${b.census.predictions} predictions`}</span> · <span>{`${b.census.gym} gym sessions`}</span> · <span>{`${b.census.days} days`}</span></span></span>
          <span class="acts">
            <button title="Download" onClick={() => { const blob = new Blob([JSON.stringify(readBackup(localStorage, b.key), null, 1)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `BellMethod-snapshot-v${b.schema}.json`; a.click(); }}>⤓</button>
            <button title="Restore this snapshot" onClick={() => { if (armed !== b.key) { setArmed(b.key); toast('Tap restore again to confirm — current data will be replaced'); return; } replaceAll(readBackup(localStorage, b.key)); setArmed(null); toast('Snapshot restored'); }}>{armed === b.key ? 'Confirm' : '↺'}</button>
          </span>
        </div>
      )) : <p class="small muted">No snapshots yet — one is made automatically before every data upgrade.</p>}
      <button class="btn ghost" style={{ marginTop: 8 }} onClick={() => { try { localStorage.setItem(`bell-method-backup-manual-${Date.now()}`, JSON.stringify({ at: new Date().toISOString(), schema: s.schema || 1, data: getState() })); setList(listBackups(localStorage)); toast('Snapshot saved on this device'); } catch (e) { toast('Not enough space — use Save backup file'); } }}>Save a snapshot now</button>
    </Card>
  );
}

export function KeySettings() {
  const s = useStore();
  const km = keymapOf(s.settings);
  const [q, setQ] = useState('');
  const [listen, setListen] = useState(null);
  useEffect(() => {
    if (!listen) return;
    const k = (e) => {
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.key === 'Escape') { setListen(null); return; }
      const combo = keyOf(e); if (!combo) return;
      if (RESERVED.includes(combo)) { toast(`${pretty(combo)} is reserved for the system`); return; }
      update((st) => { st.settings.keymap = { ...(st.settings.keymap || {}), [listen]: combo }; });
      setListen(null);
    };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  }, [listen]);
  const cf = conflicts(km);
  const rows = ACTIONS.filter(([a, , l]) => !q || l.toLowerCase().includes(q.toLowerCase()) || km[a].includes(q.toLowerCase()));
  return (
    <div class="screen">
      <Header back kicker="18 · Settings" title="Keyboard shortcuts" />
      <input value={q} placeholder="Search shortcuts…" onInput={(e) => setQ(e.currentTarget.value)} />
      {cf.length > 0 && <p class="small" style={{ color: 'var(--red)' }}>Conflict: {cf.map(([a, b, k]) => `${pretty(k)} is used by two actions`).join('; ')}</p>}
      {rows.map(([a, , l]) => (
        <div class={`keymap-row ${listen === a ? 'listening' : ''}`}>
          <span>{l}</span>
          <kbd>{listen === a ? 'press a key…' : pretty(km[a])}</kbd>
          <span style={{ display: 'flex', gap: 4 }}>
            <button class="btn ghost sm" onClick={() => setListen(a)}>Change key</button>
            {km[a] !== DEFAULTS[a] && <button class="btn ghost sm" title="Reset" onClick={() => update((st) => { const m = { ...(st.settings.keymap || {}) }; delete m[a]; st.settings.keymap = m; })}>↺</button>}
          </span>
        </div>
      ))}
      <p class="small muted">Inside exercises: Space start/pause · R restart · S skip · H hint · N next. Single keys never fire while you type in a box.</p>
      <button class="btn ghost" onClick={() => update((st) => { st.settings.keymap = {}; })}>Reset all to defaults</button>
    </div>
  );
}

const SOURCES = [
  ['Linda Hall Library — Joseph Bell', 'https://lindahall.org/joseph-bell'],
  ['Yale Medicine — How looking at paintings became a required course', 'https://medicine.yale.edu/news-article/how-looking-at-paintings-became-a-required-course'],
  ['Yale / EurekAlert — Artwork can sharpen medical diagnostic skills', 'https://www.eurekalert.org/news-releases/460214'],
  ['Chang, Chen, Mellers & Tetlock (2016) — training and forecasting accuracy', 'https://dlab.sauder.ubc.ca/sjdm/journal/16/16511/jdm16511.html'],
  ['Kahneman & Klein (2009) — Conditions for intuitive expertise', 'https://pubmed.ncbi.nlm.nih.gov/19739881/'],
  ['Bond & DePaulo (2006) — Accuracy of deception judgments', 'https://pubmed.ncbi.nlm.nih.gov/16859438/'],
  ['Painting images — Wikimedia Commons (public-domain works)', 'https://commons.wikimedia.org/wiki/Main_Page'],
];

export function Guide() {
  return (
    <div class="screen">
      <Header kicker="Why this works" title="Guide" />
      <Card>
        <div class="kicker brass">The model is real</div>
        <p class="small">
          Holmes was patterned on Joseph Bell, an Edinburgh surgeon who would pick a stranger and deduce his occupation and recent activities. Conan Doyle wrote to him: “It is most certainly to you that I owe Sherlock Holmes.”
        </p>
      </Card>
      <Card>
        <div class="kicker brass">Seeing is trainable</div>
        <p class="small">
          Yale's observation workshop gives each student 15 minutes alone with a painting. Trained first-year medical students improved observational skills by 10%.
        </p>
      </Card>
      <Card>
        <div class="kicker brass">Inferring is trainable</div>
        <p class="small">
          Under one hour of probability training improved forecasting accuracy (Brier scores) by 6 to 11%. Tracking your record boosts it further.
        </p>
      </Card>
      <Card>
        <div class="kicker brass">Feedback is the engine</div>
        <p class="small">
          Real intuition needs a predictable environment and the chance to learn it through practice with feedback. That is why every read gets a probability and a check.
        </p>
      </Card>
      <Card>
        <div class="kicker brass">Know the ceiling</div>
        <p class="small">
          Across 206 studies, people spot lies 54% of the time against 50% by chance. This program trains reads you can verify, not mind-reading.
        </p>
      </Card>
      <div class="sec-h">
        <span class="kicker">Ground rules</span>
      </div>
      <Card>
        <ol class="rules">
          <li>
            <b>Facts before stories.</b> No hypothesis until you have 10 facts. The app enforces this.
          </li>
          <li>
            <b>Observe, don't pry.</b> Check reads only through normal conversation. No following, no photographing strangers, no looking people up.
          </li>
          <li>
            <b>One cue proves nothing.</b> Log reads about interest or honesty as probabilities, never verdicts.
          </li>
          <li>
            <b>Keep deductions to yourself.</b> Saying a read out loud makes people guarded and spoils your feedback.
          </li>
        </ol>
      </Card>
      <div class="sec-h">
        <span class="kicker">Sources</span>
      </div>
      <Card>
        {SOURCES.map(([t, u]) => (
          <a class="src" href={u} target="_blank" rel="noopener">
            <Icon name="link" size={14} /> {t}
          </a>
        ))}
      </Card>
    </div>
  );
}

export function copyText(txt) {
  const ta = document.getElementById('backup-ta');
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(txt).then(
        () => true,
        () => legacy()
      );
    }
  } catch (e) {}
  return Promise.resolve(legacy());
  function legacy() {
    if (!ta) return false;
    ta.focus();
    ta.select();
    try {
      return document.execCommand('copy');
    } catch (e) {
      return false;
    }
  }
}

export const IS_ANDROID = typeof location !== 'undefined' && location.href.indexOf('file:///android_asset/') === 0;

export function Settings() {
  const s = useStore();
  const [backup, setBackup] = useState('');
  const [imp, setImp] = useState('');
  const [armed, setArmed] = useState(false);
  const [dl, setDl] = useState({ busy: false, msg: '' });

  return (
    <div class="screen">
      <Header back kicker="App" title="Settings" />
      <Card>
        <div class="kicker brass">Appearance</div>
        <div class="seg-group wide" style={{ marginTop: '8px' }}>
          {TONES.map(([k, l]) => (
            <button class={`seg ${({ midnight: 'dark', graphite: 'dark', sepia: 'light' }[s.settings.tone] || s.settings.tone || 'dark') === k ? 'yes' : ''}`} onClick={() => update((st) => { st.settings.tone = k; st.settings.theme = themeOf(k); })}>
              {l}
            </button>
          ))}
        </div>
        <div class="kicker brass" style={{ marginTop: '14px' }} data-notr>Language · Dil</div>
        <div class="seg-group wide" style={{ marginTop: '8px' }} data-notr>
          {[['en', 'English'], ['tr', 'Türkçe']].map(([k, l]) => (
            <button class={`seg ${(s.settings.lang || 'en') === k ? 'yes' : ''}`} onClick={() => { if ((s.settings.lang || 'en') === k) return; update((st) => { st.settings.lang = k; }); }}>{l}</button>
          ))}
        </div>
        <div class="kicker brass" style={{ marginTop: '14px' }}>Game sounds</div>
        <div class="seg-group wide" style={{ marginTop: '8px' }}>
          {[[true, 'On'], [false, 'Off']].map(([k, l]) => (
            <button class={`seg ${(s.settings.sound !== false) === k ? 'yes' : ''}`} onClick={() => update((st) => { st.settings.sound = k; })}>{l}</button>
          ))}
        </div>
        <div class="link-row" style={{ marginTop: '12px' }}>
          <button class="btn ghost sm" onClick={() => go('/trophies')}>Trophies</button>
          <button class="btn ghost sm" onClick={() => go('/guide')}>Guide</button>
          <button class="btn ghost sm" onClick={() => window.dispatchEvent(new Event('bm:help'))}>Keyboard shortcuts</button>
        </div>
      </Card>
      <DataSafety />
      <Card>
        <div class="kicker brass">Feedback</div>
        <div class="seg-group wide" style={{ marginTop: '8px' }}>
          {[[true, 'Celebrations on'], [false, 'Quiet (no confetti)']].map(([k, l]) => (
            <button class={`seg ${((s.settings.gamify || {}).confetti !== false) === k ? 'yes' : ''}`} onClick={() => update((st) => { st.settings.gamify = { ...(st.settings.gamify || {}), confetti: k }; })}>{l}</button>
          ))}
        </div>
        <button class="row-link" onClick={() => go('/settings/keys')}><span>Keyboard shortcuts</span><small>search · remap</small></button>
      </Card>

      <Card>
        <label class="lbl">Program start date (Week 1, Day 1)</label>
        <input
          type="date"
          aria-label="Program start date (Week 1, Day 1)"
          value={s.settings.startDate}
          onInput={(e) =>
            update((st) => {
              st.settings.startDate = e.currentTarget.value;
            })
          }
        />
        <p class="small muted">Day numbers follow this date. Your logs are kept if you change it.</p>
      </Card>

      <Card>
        <div class="kicker brass">Backup</div>
        <p class="small muted">
          {IS_ANDROID
            ? 'Everything lives on this phone. Before reinstalling, copy a backup and paste it into Notes or WhatsApp to yourself.'
            : 'Everything lives on this computer. Save a backup file before big changes; updates keep your logs either way.'}
        </p>
        {!IS_ANDROID && (
          <div class="btn-row2">
            <button
              class="btn primary"
              onClick={() => {
                const txt = JSON.stringify(getState(), null, 1);
                const a = document.createElement('a');
                a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' }));
                a.download = `BellMethod-backup-${new Date().toISOString().slice(0, 10)}.json`;
                document.body.appendChild(a);
                a.click();
                setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
                toast('Backup file saved to Downloads');
              }}
            >
              Save backup file
            </button>
            <label class="btn ghost file-btn">
              Load backup file
              <input
                type="file"
                accept=".json,application/json"
                onChange={(e) => {
                  const f = e.currentTarget.files && e.currentTarget.files[0];
                  if (!f) return;
                  const r = new FileReader();
                  r.onload = () => {
                    try {
                      const o = JSON.parse(String(r.result));
                      if (!o || typeof o !== 'object' || !o.settings) throw new Error('bad');
                      replaceAll(o);
                      toast('Backup restored');
                    } catch (err) {
                      toast("That doesn't look like a Bell Method backup");
                    }
                  };
                  r.readAsText(f);
                  e.currentTarget.value = '';
                }}
              />
            </label>
          </div>
        )}
        <button
          class={`btn ${IS_ANDROID ? 'primary' : 'ghost'} block`}
          onClick={() => {
            const txt = JSON.stringify(getState());
            setBackup(txt);
            setTimeout(() => copyText(txt).then((ok) => toast(ok ? 'Backup copied' : 'Select the text below and copy it')), 50);
          }}
        >
          {IS_ANDROID ? 'Copy backup' : 'Copy backup as text'}
        </button>
        {backup && <textarea id="backup-ta" rows="4" readOnly value={backup} />}
        <label class="lbl">Restore from backup</label>
        <textarea rows="3" value={imp} placeholder="Paste a backup here" onInput={(e) => setImp(e.currentTarget.value)} />
        <button
          class="btn ghost block"
          onClick={() => {
            try {
              const o = JSON.parse(imp.trim());
              if (!o || typeof o !== 'object' || !o.settings) throw new Error('bad');
              replaceAll(o);
              setImp('');
              toast('Backup restored');
            } catch (e) {
              toast("That doesn't look like a Bell Method backup");
            }
          }}
        >
          Restore
        </button>
      </Card>

      <Card>
        <div class="kicker brass">Paintings</div>
        <p class="small muted">
          Paintings download the first time you open them and stay cached. On Wi-Fi, download the whole week now so the drills work offline.
        </p>
        <button
          class="btn ghost block"
          disabled={dl.busy}
          onClick={() => {
            const list = MODULES.flatMap((m) => m.days.map((d) => d.painting).filter(Boolean));
            setDl({ busy: true, msg: `0 / ${list.length}` });
            preloadPaintings(list, (done, ok) => setDl({ busy: true, msg: `${done} / ${list.length}` })).then(({ ok, total }) =>
              setDl({ busy: false, msg: ok === total ? `All ${total} paintings saved` : `${ok} of ${total} saved — try again on a better connection` })
            );
          }}
        >
          {dl.busy ? `Downloading… ${dl.msg}` : 'Download all paintings'}
        </button>
        {!dl.busy && dl.msg && <p class="small muted">{dl.msg}</p>}
      </Card>

      <Card>
        <div class="kicker">Modules installed</div>
        {MODULES.map((m) => (
          <div class="mini-row">
            <span>
              Week {m.week} · {m.title}
            </span>
            <span class="muted small">{m.days.length} days</span>
          </div>
        ))}
        <p class="small muted">App version {__APP_VERSION__} · new weekly modules arrive as app updates and keep all your logs.</p>
      </Card>

      <Card>
        <button
          class={`btn block ${armed ? 'danger' : 'ghost'}`}
          onClick={() => {
            if (!armed) {
              setArmed(true);
              setTimeout(() => setArmed(false), 3000);
              return;
            }
            resetAll();
            setArmed(false);
            toast('All data erased');
            go('/');
          }}
        >
          {armed ? 'Tap again to erase everything' : 'Erase all data'}
        </button>
      </Card>
    </div>
  );
}
