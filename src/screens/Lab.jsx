// Saha — the field lab: live clip reading, case files, skill tree, analytics + smart review.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useStore, update } from '../store.js';
import { Header, Icon, go, toast, buzz } from '../components/ui.jsx';
import { sfx, confetti } from '../components/fx.js';
import { Player, FIG10, FRAME } from './Videos.jsx';
import { CARD } from './Videos.jsx';
import { CLIPS } from '../videos.js';
import { topicOf, shuffle, CARDS, dueCards } from '../okuma.js';
import { xpBreakdown, rankOf, RANKS } from '../extras.js';
import {
  BRANCHES, branchMastery, topicCriteria, branchOfTopic, tierOf, topicPerf, topicMastery, logAnswer, dueClips, weakTopics, reviewQueue,
  optionsFor, saveBest, lab, CASES, caseClips, verdictOptions, caseRec, caseOpen, saveCase, nextCase, daily, answers, VERDICTS,
} from '../lab.js';

export const RANK_TR = { Recruit: 'Er', Constable: 'Polis Memuru', Sergeant: 'Komiser Yardımcısı', Inspector: 'Komiser', 'Chief Inspector': 'Başkomiser', Detective: 'Dedektif', 'Consulting Detective': 'Danışman Dedektif' };
export const rankTR = (n) => RANK_TR[n] || n;

// ---------- radar ----------
export function Radar({ data, size = 240 }) {
  const c = size / 2, R = size / 2 - 34, n = data.length;
  const pt = (i, v) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; return [c + Math.cos(a) * R * v, c + Math.sin(a) * R * v]; };
  const poly = data.map((d, i) => pt(i, Math.max(0.04, d.m / 100)).join(',')).join(' ');
  return (
    <svg class="radar" viewBox={`0 0 ${size} ${size}`} width="100%" role="img" aria-label="Skill radar">
      {[0.25, 0.5, 0.75, 1].map((r) => <polygon class="rd-ring" points={data.map((_, i) => pt(i, r).join(',')).join(' ')} />)}
      {data.map((_, i) => { const [x, y] = pt(i, 1); return <line class="rd-axis" x1={c} y1={c} x2={x} y2={y} />; })}
      <polygon class="rd-area" points={poly} />
      {data.map((d, i) => { const [x, y] = pt(i, Math.max(0.04, d.m / 100)); return <circle class="rd-dot" cx={x} cy={y} r="3.2" />; })}
      {data.map((d, i) => {
        const [x, y] = pt(i, 1.2);
        return <text class="rd-lbl" x={x} y={y} text-anchor={Math.abs(x - c) < 8 ? 'middle' : x > c ? 'start' : 'end'} dominant-baseline="middle">{d.short || d.name}<tspan class="rd-v" x={x} dy="13">{d.m}</tspan></text>;
      })}
    </svg>
  );
}

function Seal({ text, size = 64 }) {
  return <span class="seal" style={{ width: size, height: size, fontSize: size * 0.32 }}><span>{text}</span></span>;
}

function Bar({ v, cls = '' }) { return <span class={`mbar ${cls}`}><i style={{ width: `${Math.max(0, Math.min(100, v))}%` }} /></span>; }

// ---------- hub ----------
function Hub() {
  const s = useStore();
  const perf = topicPerf(s);
  const br = branchMastery(s, perf);
  const overall = Math.round(br.reduce((a, b) => a + b.m, 0) / br.length);
  const xp = xpBreakdown(s).total, rank = rankOf(xp);
  const L = lab(s);
  const solved = CASES.filter((c) => (caseRec(s, c.id) || {}).stars >= 1).length;
  const due = dueClips(s).length;
  const nc = nextCase(s);
  const all = answers(s);
  const acc = all.length ? Math.round((all.filter((r) => r.ok).length / all.length) * 100) : null;
  return (
    <div class="screen lab">
      <Header kicker="Saha · Operasyon merkezi" title="Saha" actions={<button class="icon-btn" onClick={() => go('/lab/stats')} aria-label="Analitik"><Icon name="chart" /></button>} />
      <section class="dossier hero-dossier">
        <div class="dz-tab">DOSYA · {String(xp).padStart(5, '0')}</div>
        <div class="hd-row">
          <Seal text={rank.icon} size={72} />
          <div class="hd-mid">
            <span class="kicker mono">Rütbe</span>
            <b class="hd-rank">{rankTR(rank.name)}</b>
            <Bar v={rank.frac * 100} cls="gold" />
            <span class="small muted">{xp} XP{rank.next ? ` · ${rankTR(rank.nextName)} için ${rank.next - xp}` : ' · en üst rütbe'}</span>
          </div>
        </div>
        <div class="hd-radar"><Radar data={br.map((b) => ({ ...b, short: b.name.split(' ')[0] }))} /></div>
        <div class="kpis">
          <div><b>{overall}</b><span>Ustalık</span></div>
          <div><b>{acc == null ? '—' : acc + '%'}</b><span>Doğruluk</span></div>
          <div><b>{solved}/{CASES.length}</b><span>Vaka</span></div>
          <div><b>{L.best || 0}</b><span>Rekor</span></div>
        </div>
      </section>

      <div class="lab-grid">
        <button class="mission m-live" onClick={() => go('/lab/test')}>
          <span class="ms-ic">◉</span>
          <span class="ms-k mono">Canlı okuma</span>
          <b>10 klip, 15 saniye</b>
          <small>Süreye karşı oku, seri yap, rekoru kır.</small>
        </button>
        <button class="mission m-case" onClick={() => go('/lab/case/' + nc.id)}>
          <span class="ms-ic">✉</span>
          <span class="ms-k mono">Sıradaki vaka · #{String(nc.no).padStart(2, '0')}</span>
          <b>{nc.title}</b>
          <small>{nc.place}</small>
        </button>
        <button class="mission m-rev" onClick={() => go('/lab/review')}>
          <span class="ms-ic">↻</span>
          <span class="ms-k mono">Akıllı tekrar</span>
          <b>{due ? `${due} klip vakti geldi` : 'Zayıf noktaların'}</b>
          <small>{weakTopics(s, 2).map((w) => topicOf(w.t)[1]).join(' · ')}</small>
        </button>
        <button class="mission m-tree" onClick={() => go('/lab/tree')}>
          <span class="ms-ic">⚘</span>
          <span class="ms-k mono">Yetenek ağacı</span>
          <b>{tierOf(overall).name}</b>
          <small>6 dal · {br.reduce((a, b) => a + b.nodes.length, 0)} beceri</small>
        </button>
      </div>

      <button class="continue gz-cta" data-primary onClick={() => go('/bakis')}>
        <span class="c-l"><span class="c-k">Yeni · Bakış laboratuvarı</span><span class="c-t">Kadınların gözleri: etkileniyor mu?</span></span>
        <span class="c-go"><Icon name="eye" size={22} /></span>
      </button>
      <button class="row-link" onClick={() => go('/lab/cases')}><span>Tüm vaka dosyaları</span><small>{solved}/{CASES.length} çözüldü</small><Icon name="chevron" size={18} /></button>
      <button class="row-link" onClick={() => go('/lab/stats')}><span>Analitik</span><small>{all.length} okuma</small><Icon name="chevron" size={18} /></button>
      <button class="row-link" onClick={() => go('/videos')}><span>Klip arşivi</span><small>{CLIPS.length} klip</small><Icon name="chevron" size={18} /></button>
    </div>
  );
}

// ---------- drill engine (live reading + smart review) ----------
const LIMIT = 15;

function useVideoStart(wrap, key) {
  const [started, setStarted] = useState(false);
  useEffect(() => {
    setStarted(false);
    let v = null, live = true;
    const on = () => live && setStarted(true);
    const id = setInterval(() => {
      const el = wrap.current && wrap.current.querySelector('video');
      if (el && el !== v) { v = el; el.addEventListener('playing', on); if (!el.paused && el.readyState > 2) on(); }
    }, 150);
    const fallback = setTimeout(on, 9000);
    return () => { live = false; clearInterval(id); clearTimeout(fallback); v && v.removeEventListener('playing', on); };
  }, [key]);
  return started;
}

function makeQ(c) {
  if (Math.random() < 0.3) {
    const b = branchOfTopic(c.t);
    const opts = shuffle([b, ...shuffle(BRANCHES.filter((x) => x.id !== b.id)).slice(0, 3)]);
    return { c, type: 'branch', opts: opts.map((x) => ({ id: x.id, label: `${x.ic} ${x.name}` })), right: b.id };
  }
  return { c, type: 'move', opts: optionsFor(c).map((x) => ({ id: x.k, label: x.n })), right: c.k };
}

function Drill({ queue, timed, title, kicker, mode }) {
  const [i, setI] = useState(0);
  const qs = useMemo(() => queue.map(makeQ), [queue]);
  const [pick, setPick] = useState(null);
  const [left, setLeft] = useState(LIMIT);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [hist, setHist] = useState([]);
  const [fly, setFly] = useState(null);
  const wrap = useRef(null);
  const q = qs[i];
  const started = useVideoStart(wrap, i);
  const t0 = useRef(0);
  useEffect(() => { if (started) t0.current = Date.now(); }, [started, i]);
  useEffect(() => {
    if (!timed || !started || pick || !q) return;
    const id = setInterval(() => {
      const l = Math.max(0, LIMIT - (Date.now() - t0.current) / 1000);
      setLeft(l);
      if (l <= 0) answer(null);
    }, 100);
    return () => clearInterval(id);
  }, [timed, started, pick, i]);
  useEffect(() => { setLeft(LIMIT); setPick(null); }, [i]);
  if (!queue.length) return <div class="screen"><Header back title={title} kicker={kicker} /><div class="empty">Burada şu an klip yok.</div></div>;

  function answer(id) {
    if (pick) return;
    const ok = id === q.right;
    const ms = started ? Date.now() - t0.current : 0;
    setPick(id || 'none');
    buzz(ok ? 10 : 45); sfx(ok ? 'win' : 'tap');
    let gain = 0;
    if (ok) {
      const nc = combo + 1;
      gain = Math.round((100 + (timed ? Math.round((left / LIMIT) * 100) : 0)) * (1 + 0.25 * Math.min(nc - 1, 4)));
      setCombo(nc); setScore((x) => x + gain); setFly('+' + gain);
      setTimeout(() => setFly(null), 900);
    } else setCombo(0);
    setHist((h) => [...h, { c: q.c, ok, ms }]);
    logAnswer(q.c.k, ok, ms, mode);
  }

  if (i >= qs.length) return <Summary hist={hist} score={score} timed={timed} title={title} mode={mode} />;
  const rightLabel = q.opts.find((o) => o.id === q.right).label;
  const card = q.c.c.map((id) => CARD[id]).find(Boolean);
  return (
    <div class="screen lab drill">
      <Header back title={title} kicker={kicker} />
      <div class="dr-top">
        <span class="mono small">#{String(i + 1).padStart(2, '0')} / {String(qs.length).padStart(2, '0')}</span>
        <span class="dr-score mono">{score}{fly && <em class="fly">{fly}</em>}</span>
        {combo > 1 && <span class="combo">×{(1 + 0.25 * Math.min(combo - 1, 4)).toFixed(2)} seri</span>}
      </div>
      {timed && <div class={`tbar ${left < 5 ? 'hot' : ''}`}><i style={{ width: `${(left / LIMIT) * 100}%` }} /></div>}
      <div ref={wrap} class="dr-vid"><Player clip={q.c} hideTitle /></div>
      <p class="dr-q">{q.type === 'move' ? 'Bu hareket ne?' : 'Bu sinyal hangi alana ait?'}{!started && <span class="small muted"> · video yükleniyor, süre başlamadı</span>}</p>
      <div class="case-opts">
        {q.opts.map((o, k) => {
          const st = pick ? (o.id === q.right ? 'ok' : o.id === pick ? 'no' : '') : '';
          return <button class={`btn ghost case-opt ${st}`} onClick={() => answer(o.id)}><kbd>{k + 1}</kbd>{o.label}</button>;
        })}
      </div>
      {!pick && <button class="btn ghost block" onClick={() => answer(null)}>Bilmiyorum — göster</button>}
      {pick && (
        <div class="reveal">
          <div class={`sr-head ${pick === q.right ? 'ok' : 'no'}`}><span>{pick === q.right ? 'Doğru' : pick === 'none' && timed && left <= 0 ? 'Süre doldu' : 'Cevap'}</span><b>{q.type === 'move' ? rightLabel : `${q.c.n} — ${rightLabel}`}</b></div>
          {card && <p class="small rv-card"><b>{card.title}:</b> {card.back}</p>}
          <button class="btn primary block" data-primary onClick={() => setI(i + 1)}>{i + 1 < qs.length ? 'Sonraki klip' : 'Sonucu gör'}</button>
        </div>
      )}
    </div>
  );
}

function Summary({ hist, score, timed, title, mode }) {
  const s = useStore();
  const r = hist.filter((h) => h.ok).length;
  const best = lab(s).best || 0;
  const [saved] = useState(() => timed && score > best);
  useEffect(() => { if (timed) saveBest(score); if (saved || r === hist.length) setTimeout(() => { confetti(140); sfx('fanfare'); }, 300); }, []);
  const miss = hist.filter((h) => !h.ok);
  const msAvg = hist.filter((h) => h.ms).reduce((a, h, _, x) => a + h.ms / x.length, 0);
  return (
    <div class="screen lab">
      <Header back title={title} kicker="Rapor" />
      <section class="dossier report">
        {saved && <span class="stamp red">YENİ REKOR</span>}
        {!saved && r === hist.length && <span class="stamp">KUSURSUZ</span>}
        <div class="kpis big">
          {timed && <div><b>{score}</b><span>Puan</span></div>}
          <div><b>{r}/{hist.length}</b><span>Doğru</span></div>
          <div><b>{msAvg ? (msAvg / 1000).toFixed(1) + ' sn' : '—'}</b><span>Ort. süre</span></div>
          {timed && <div><b>{Math.max(best, score)}</b><span>Rekor</span></div>}
        </div>
      </section>
      {miss.length > 0 && (
        <>
          <h3 class="sec-h mono">Kaçanlar</h3>
          {miss.map((h) => <div class="miss-row"><span class="chip">{topicOf(h.c.t)[1]}</span><b>{h.c.n}</b></div>)}
          <p class="small muted">Bunlar akıllı tekrara eklendi; 10 dakika sonra tekrar karşına çıkacaklar.</p>
        </>
      )}
      <div class="btn-row2">
        <button class="btn ghost" onClick={() => go('/lab')}>Saha</button>
        <button class="btn primary" onClick={() => { location.hash = '#/lab/' + (mode === 'live' ? 'test' : 'review') + '/' + Date.now(); }}>Yeniden</button>
      </div>
    </div>
  );
}

function LiveTest() {
  const s = useStore();
  const [queue] = useState(() => shuffle(CLIPS).slice(0, 10));
  return <Drill queue={queue} timed title="Canlı okuma" kicker={`Rekor ${lab(s).best || 0}`} mode="live" />;
}
function Review({ topic }) {
  const s = useStore();
  const [queue] = useState(() => reviewQueue(s, 12, topic && CLIPS.some((c) => c.t === topic) ? topic : undefined));
  return <Drill queue={queue} title="Akıllı tekrar" kicker={topic && CLIPS.some((c) => c.t === topic) ? topicOf(topic)[1] : `${dueClips(s).length} klip vakti gelmiş · zayıf alanlar`} mode="review" />;
}

// ---------- case files ----------
// transparent 8-point rubric for the case report (each point: met / not met, with the rule)
const RUBRIC = [
  ['facts', 'Olgular yazıldı ve yorum sözcüğü içermiyor', (r) => r.facts.length > 10 && !/(çünkü|demek|gösteriyor|yalan|kızgın|ilgileniyor)/i.test(r.facts)],
  ['inf', 'Çıkarım bir olguya bağlandı (“çünkü”)', (r) => /çünkü|because|zira/i.test(r.inf)],
  ['pro', 'Lehte kanıt yazıldı', (r) => r.pro.length > 8],
  ['con', 'Aleyhte kanıt ya da eksik bilgi yazıldı', (r) => r.con.length > 8],
  ['alt', 'En az bir rakip açıklama', (r) => r.alt.length > 5],
  ['probs', 'Olasılıklar toplamı 100', (r, sum) => sum === 100],
  ['flip', 'Fikri değiştirecek gözlem/soru yazıldı', (r) => r.flip.length > 5],
  ['concl', 'Sonuç temkinli: kesinlik iddiası yok', (r) => r.concl.length > 8 && !/\bkesin(likle)?\b|kanıtlıyor|şüphesiz/i.test(r.concl)],
];
export function caseRubric(r, sum) { return RUBRIC.map(([k, l, f]) => ({ k, l, ok: !!f(r, sum) })); }

function CaseVerdict({ cs, ev, vopts, total, onDone }) {
  const [p, setP] = useState(() => vopts.map(() => 25));
  const [alt, setAlt] = useState('');
  const [flip, setFlip] = useState('');
  const [facts, setFacts] = useState(() => ev.map((e) => e.n).join('\n'));
  const [inf, setInf] = useState('');
  const [pro, setPro] = useState('');
  const [con, setCon] = useState('');
  const [concl, setConcl] = useState('');
  const sum = p.reduce((a, b) => a + b, 0);
  const evOk = ev.filter((e) => e.ok).length;
  const live = caseRubric({ facts: facts.trim(), inf: inf.trim(), pro: pro.trim(), con: con.trim(), alt: alt.trim(), flip: flip.trim(), concl: concl.trim() }, sum);
  const set = (k, v) => setP((q) => q.map((x, j) => (j === k ? Math.max(0, Math.min(100, v)) : x)));
  const submit = () => {
    if (sum !== 100) return toast('Olasılıkların toplamı 100 olmalı.');
    const top = p.indexOf(Math.max(...p));
    const v = vopts[top].k, ok = v === cs.theme;
    const probs = p.map((x) => x / 100), idx = vopts.findIndex((o) => o.k === cs.theme);
    const brier = probs.reduce((a, q, k) => a + (q - (k === idx ? 1 : 0)) ** 2, 0);
    const stars = ok ? (evOk >= total ? 3 : evOk >= 2 ? 2 : 1) : 0;
    const report = { facts: facts.trim(), inf: inf.trim(), pro: pro.trim(), con: con.trim(), alt: alt.trim(), flip: flip.trim(), concl: concl.trim() };
    saveCase(cs.id, stars, evOk, ok, { probs, brier, alt: alt.trim(), flip: flip.trim(), report, rubric: caseRubric(report, sum) });
    if (stars >= 1) setTimeout(() => { confetti(stars * 60); sfx('fanfare'); }, 250);
    onDone(v);
  };
  return (
    <div class="screen lab case-ws-screen">
      <Header back title={cs.title} kicker="Hipotezler → hüküm" />
      <div class="case-ws">
      <aside class="cw-side cw-file" aria-label="Dosya">
        <details open class="cw-box"><summary><b>Dosya</b><span class="mono small muted">#{String(cs.no).padStart(2, '0')}</span></summary>
          <div class="mono small muted">{cs.place}</div>
          <p class="small">{cs.brief}</p>
        </details>
      </aside>
      <div class="cw-main">
      <section class="dossier">
        <div class="mono small muted">Toplanan kanıtlar</div>
        {ev.map((e) => <div class={`ev-line ${e.ok ? 'ok' : 'no'}`}><span>{e.ok ? '✓' : '✗'}</span>{e.n}</div>)}
      </section>
      <p class="dr-q">Tek bir hüküm seçmek yerine 100 puanı açıklamalar arasında dağıt. En yüksek puan hükmün olur.</p>
      <div class="hyp-grid">
        {vopts.map((o, k) => (
          <label class="hyp-row"><span>{o.label}</span>
            <input type="range" min="0" max="100" step="5" value={p[k]} onInput={(e) => set(k, +e.target.value)} />
            <input type="number" min="0" max="100" value={p[k]} onInput={(e) => set(k, +e.target.value || 0)} /><small>%</small>
          </label>
        ))}
      </div>
      <p class={`small ${sum === 100 ? 'muted' : 'warn'}`} data-notr>Toplam: {sum}%{sum !== 100 ? ' — 100 olmalı' : ''}</p>
      <h3 class="sec-h">8 maddelik vaka raporu</h3>
      <p class="small muted">Puanlama şeffaf: her maddenin ölçütü yanında yazıyor; kaydettikten sonra hangilerinin tamam olduğunu görürsün.</p>
      <label class="small"><b>1. Olgular</b> — yalnızca gördüğün davranışlar, yorum yok
        <textarea rows="3" value={facts} onInput={(e) => setFacts(e.target.value)} /></label>
      <label class="small"><b>2. Çıkarımlar</b> — her çıkarım hangi olguya dayanıyor? (“X, çünkü Y”)
        <textarea rows="2" value={inf} onInput={(e) => setInf(e.target.value)} /></label>
      <label class="small"><b>3. Lehte kanıt</b> — öndeki açıklamayı en çok destekleyen gözlem
        <textarea rows="2" value={pro} onInput={(e) => setPro(e.target.value)} /></label>
      <label class="small"><b>4. Aleyhte kanıt</b> — uymayan ya da eksik olan ne?
        <textarea rows="2" value={con} onInput={(e) => setCon(e.target.value)} /></label>
      <label class="small"><b>5. Rakip açıklamalar</b> — aynı görüntüyü başka ne açıklar? (bağlam, yorgunluk, soğuk, alışkanlık…)
        <textarea rows="2" value={alt} onInput={(e) => setAlt(e.target.value)} /></label>
      <p class="small"><b>6. Olasılıklar</b> — yukarıdaki dağılım (toplam 100).</p>
      <label class="small"><b>7. Fikrini ne değiştirirdi?</b> — hangi soru ya da gözlem
        <textarea rows="2" value={flip} onInput={(e) => setFlip(e.target.value)} /></label>
      <label class="small"><b>8. Sonuç</b> — ne kadar eminsin ve neyi kanıtlamış sayılmazsın?
        <textarea rows="2" value={concl} onInput={(e) => setConcl(e.target.value)} /></label>
      <button class="btn primary block" data-primary disabled={sum !== 100} onClick={submit}>Hükmü kaydet</button>
      </div>
      <CaseNotes id={cs.id}>
        <div class="cw-box cw-rubric" aria-live="polite"><b class="small">{`Rapor kontrolü · ${live.filter((x) => x.ok).length}/8`}</b>
          <ul>{live.map((x, k) => <li class={x.ok ? 'ok' : ''}><span aria-hidden="true">{x.ok ? '✓' : '○'}</span> {k + 1}. {x.l}</li>)}</ul>
          <p class="small muted">Olgu = gördüğün davranış. Çıkarım = olgudan vardığın yorum. Sonuç = olasılık ve sınırları.</p>
        </div>
      </CaseNotes>
      </div>
    </div>
  );
}

// 11.0: three-panel case workspace (≥1100px): case file · evidence/question · notes and the
// live report checklist. Below that width the side panels fold into collapsible sections.
function CaseFile({ cs, clips, ev, cur, fig }) {
  return (
    <aside class="cw-side cw-file" aria-label="Dosya">
      <details open class="cw-box"><summary><b>Dosya</b><span class="mono small muted">#{String(cs.no).padStart(2, '0')}</span></summary>
        <div class="mono small muted">{cs.place}</div>
        <p class="small">{cs.brief}</p>
        <p class="small muted">Kişi: {fig} · Kanıt: {clips.length} klip</p>
        <p class="small cw-rule">Kural: tek bir işaret kanıt değildir. Kümeye, bağlama ve kişinin olağan haline bak.</p>
      </details>
      <div class="cw-box"><b class="small">Kanıt panosu</b>
        <ol class="cw-ev">{clips.map((x, j) => <li class={j < ev.length ? (ev[j].ok ? 'ok' : 'no') : j === cur ? 'cur' : ''}><span class="cw-n">{j < ev.length ? (ev[j].ok ? '✓' : '✗') : j + 1}</span><span>{j < ev.length ? ev[j].n : j === cur ? 'İnceleniyor' : 'Henüz açılmadı'}</span></li>)}</ol>
      </div>
    </aside>
  );
}
function CaseNotes({ id, children }) {
  const s = useStore();
  const val = ((s.caseNotes || {})[id]) || '';
  return (
    <aside class="cw-side cw-notes" aria-label="Notlar">
      <details open class="cw-box"><summary><b>Notlarım</b><span class="small muted">otomatik kaydedilir</span></summary>
        <textarea rows="7" aria-label="Vaka notları" placeholder="Olgu mu, yorum mu? Gördüğünü yaz; çıkarımı ayrı satıra koy." value={val} onInput={(e) => { const v = e.currentTarget.value; update((st) => { st.caseNotes = { ...(st.caseNotes || {}), [id]: v }; }); }} />
      </details>
      {children}
    </aside>
  );
}

function Stars({ n, of = 3 }) { return <span class="stars">{Array.from({ length: of }, (_, i) => <i class={i < n ? 'on' : ''}>★</i>)}</span>; }

function CaseList() {
  const s = useStore();
  return (
    <div class="screen lab">
      <Header back title="Vaka dosyaları" kicker={`${CASES.filter((c) => (caseRec(s, c.id) || {}).stars >= 1).length}/${CASES.length} çözüldü`} />
      <p class="small muted">Her dosyada dört kanıt klibi var. Önce her hareketi tanı, sonra kümeye bakıp hükmünü ver. Bir dosyayı çözünce sıradaki açılır.</p>
      <div class="case-grid">
        {CASES.map((c, i) => {
          const r = caseRec(s, c.id), open = caseOpen(s, i);
          return (
            <button class={`folder ${open ? '' : 'locked'} ${r && r.stars >= 1 ? 'solved' : ''}`} onClick={() => open ? go('/lab/case/' + c.id) : toast('Önce bir önceki dosyayı çöz.')}>
              <span class="f-tab mono">#{String(c.no).padStart(2, '0')}</span>
              {r && r.stars >= 1 && <span class="stamp sm">ÇÖZÜLDÜ</span>}
              {!open && <span class="stamp sm red">MÜHÜRLÜ</span>}
              <b class="f-t">{open ? c.title : '— — —'}</b>
              <small class="mono">{open ? c.place : 'Erişim yok'}</small>
              {r && <Stars n={r.stars} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Case({ id }) {
  const s = useStore();
  const idx = Math.max(0, CASES.findIndex((c) => c.id === id));
  const cs = CASES[idx];
  const clips = useMemo(() => caseClips(cs), [cs.id]);
  const opts = useMemo(() => clips.map((c) => optionsFor(c)), [cs.id]);
  const vopts = useMemo(() => verdictOptions(cs), [cs.id]);
  const [stage, setStage] = useState('brief');
  const [ev, setEv] = useState([]); // {k, pick, ok}
  const [pick, setPick] = useState(null);
  const [verdict, setVerdict] = useState(null);
  const i = ev.length - (pick ? 1 : 0);
  if (!caseOpen(s, idx)) return <div class="screen"><Header back title="Mühürlü dosya" /><div class="empty">Önce bir önceki dosyayı çöz.</div></div>;
  const fig = FIG10[clips[0] && clips[0].g] || '';

  if (stage === 'brief') return (
    <div class="screen lab">
      <Header back title={cs.title} kicker={`Vaka #${String(cs.no).padStart(2, '0')}`} />
      <section class="dossier brief">
        <span class="stamp red">GİZLİ</span>
        <div class="mono small muted">{cs.place}</div>
        <p class="br-text">{cs.brief}</p>
        <div class="br-meta mono small">
          <span>Kişi: {fig}</span>
          <span>Kanıt: {clips.length} klip</span>
        </div>
        <p class="small muted">Kural: tek bir işaret kanıt değildir. Kümeye, bağlama ve kişinin olağan haline bak.</p>
      </section>
      {caseRec(s, cs.id) && <p class="small muted">Önceki en iyi: <Stars n={caseRec(s, cs.id).stars} /></p>}
      <button class="btn primary block" data-primary onClick={() => setStage('ev')}>Dosyayı aç</button>
    </div>
  );

  if (stage === 'ev') {
    const c = clips[i];
    const answer = (k) => {
      if (pick) return;
      const ok = k === c.k; setPick(k || 'none');
      buzz(ok ? 10 : 40); sfx(ok ? 'win' : 'tap');
      setEv((e) => [...e, { k: c.k, n: c.n, ok }]);
      logAnswer(c.k, ok, 0, 'case');
    };
    const nextEv = () => { setPick(null); if (i + 1 >= clips.length) setStage('verdict'); };
    const card = c.c.map((x) => CARD[x]).find(Boolean);
    return (
      <div class="screen lab drill case-ws-screen">
        <Header back title={cs.title} kicker={`Kanıt ${i + 1} / ${clips.length}`} />
        <div class="case-ws">
        <CaseFile cs={cs} clips={clips} ev={ev} cur={i} fig={fig} />
        <div class="cw-main">
        <div class="evidence-board">{clips.map((x, j) => <span class={`ev-pin ${j < ev.length ? (ev[j].ok ? 'ok' : 'no') : j === i ? 'cur' : ''}`}>{j < ev.length ? (ev[j].ok ? '✓' : '✗') : j + 1}</span>)}</div>
        <Player clip={c} hideTitle />
        <p class="dr-q">Kanıt #{i + 1}: Ne görüyorsun?</p>
        <div class="case-opts">
          {opts[i].map((o, k) => {
            const st = pick ? (o.k === c.k ? 'ok' : o.k === pick ? 'no' : '') : '';
            return <button class={`btn ghost case-opt ${st}`} onClick={() => answer(o.k)}><kbd>{k + 1}</kbd>{o.n}</button>;
          })}
        </div>
        {!pick && <button class="btn ghost block" onClick={() => answer(null)}>Emin değilim — göster</button>}
        {pick && (
          <div class="reveal">
            <div class={`sr-head ${pick === c.k ? 'ok' : 'no'}`}><span>{pick === c.k ? 'Kanıt doğru' : 'Kanıt'}</span><b>{c.n}</b></div>
            {card && <p class="small rv-card"><b>{card.title}:</b> {card.back}</p>}
            <button class="btn primary block" data-primary onClick={nextEv}>{i + 1 < clips.length ? 'Sonraki kanıt' : 'Hükme geç'}</button>
          </div>
        )}
        </div>
        <CaseNotes id={cs.id} />
        </div>
      </div>
    );
  }

  const evOk = ev.filter((e) => e.ok).length;
  if (stage === 'verdict') return <CaseVerdict cs={cs} ev={ev} vopts={vopts} total={clips.length} onDone={(v) => { setVerdict(v); setStage('result'); }} />;

  const ok = verdict === cs.theme;
  const stars = (caseRec(s, cs.id) || {}).last || 0;
  const nxt = CASES[idx + 1];
  return (
    <div class="screen lab">
      <Header back title={cs.title} kicker="Dosya raporu" />
      <section class="dossier report">
        <span class={`stamp ${stars >= 1 ? '' : 'red'}`}>{stars >= 1 ? 'ÇÖZÜLDÜ' : 'DOSYA AÇIK'}</span>
        <Stars n={stars} />
        <div class="kpis"><div><b>{evOk}/{clips.length}</b><span>Kanıt</span></div><div><b>{ok ? 'Doğru' : 'Yanlış'}</b><span>Hüküm</span></div></div>
        <p><b>Kitapların kümesine göre en olası okuma:</b> {cs.verdict}.</p>
        {(caseRec(s, cs.id) || {}).rubric && (
          <div class="case-rubric"><b>Vaka raporu: {caseRec(s, cs.id).rubric.filter((x) => x.ok).length}/8</b>
            <ul>{caseRec(s, cs.id).rubric.map((x, k) => <li class={x.ok ? 'ok' : 'no'}>{x.ok ? '✓' : '○'} {k + 1}. {x.l}</li>)}</ul></div>
        )}
        {(caseRec(s, cs.id) || {}).brier != null && <p class="small" data-notr>Olasılık dağılımın · Brier skoru: <b>{caseRec(s, cs.id).brier.toFixed(3)}</b> (0 kusursuz, 0,75 tek seçeneğe rastgele %100 vermek gibi; düşük daha iyi).</p>}
        {(caseRec(s, cs.id) || {}).alt && <p class="small"><b>Senin alternatif açıklaman:</b> {caseRec(s, cs.id).alt}</p>}
        <p class="small muted">Bu bir eğitim dosyası: kitaplardaki işaret kümelerini tanıma pratiği. Gerçek bir kişide görünen davranış, saklı bir niyetin ya da duygunun kanıtı sayılmaz; baz çizgisi, bağlam ve sormak gerekir.</p>
        <p class="small">Bu dosyadaki kanıtların hepsi aynı kümeden geliyordu: {[...new Set(clips.map((c) => topicOf(c.t)[1]))].join(', ')}. Tek tek hiçbiri kanıt sayılmaz; birlikte, aynı anda ve bağlama uygun göründüklerinde anlam kazanırlar.</p>
      </section>
      <div class="btn-row2">
        <button class="btn ghost" onClick={() => { location.hash = '#/lab/case/' + cs.id + '/' + Date.now(); }}>Tekrar oyna</button>
        {nxt && caseOpen(s, idx + 1) ? <button class="btn primary" onClick={() => go('/lab/case/' + nxt.id)}>Sıradaki vaka</button> : <button class="btn primary" onClick={() => go('/lab/cases')}>Dosyalar</button>}
      </div>
    </div>
  );
}

// ---------- skill tree ----------
function Tree() {
  const s = useStore();
  const br = branchMastery(s);
  const xp = xpBreakdown(s).total, rank = rankOf(xp);
  return (
    <div class="screen lab">
      <Header back title="Yetenek ağacı" kicker={`${rankTR(rank.name)} · ${xp} XP`} />
      <section class="dossier ranks">
        <div class="mono small muted">Rütbe merdiveni</div>
        <div class="rank-ladder" tabIndex={0} role="group" aria-label="Rank ladder">
          {RANKS.map(([need, name, ic], i) => <div class={`rl ${i < rank.i ? 'past' : i === rank.i ? 'cur' : ''}`}><Seal text={ic} size={34} /><span>{rankTR(name)}</span><small class="mono">{need}</small></div>)}
        </div>
      </section>
      <p class="small muted">Ustalık = öğrenilen kitap kartları + klip okuma doğruluğu. "Usta" rozeti yalnızca açık kriterlerin hepsi tutunca verilir: kartların %80'i, en az 10 klip yanıtı, son 10 yanıtta %80 isabet ve son 14 gün içinde pratik. Bir beceri %20'yi geçince dalın bir sonraki becerisi açılır. Bir beceriye dokun, o beceriden tekrar başlasın.</p>
      {br.map((b) => (
        <section class="branch">
          <div class="br-h"><span class="br-ic">{b.ic}</span><div><b>{b.name}</b><small>{b.blurb}</small></div><span class="br-tier mono">{tierOf(b.m).name} · {b.m}</span></div>
          <div class="br-nodes">
            {b.nodes.map((n, i) => {
              const cr = topicCriteria(s, n.t);
              return (
                <div class="node-wrap">
                  <button class={`node ${n.open ? '' : 'locked'} t${tierOf(n.m).i} ${cr.mastered ? 'mastered' : ''}`} onClick={() => n.open ? go('/lab/review/' + n.t) : toast(`Önce "${b.nodes[i - 1].name}" becerisini %20'ye çıkar.`)}>
                    <span class="nd-ring" style={{ '--p': n.m }}><span>{n.open ? n.ic : '🔒'}</span></span>
                    <span class="nd-t"><b>{n.name}</b><small>{cr.mastered ? 'Ustalık kriterleri tamam' : `${tierOf(n.m).name} · %${n.m}`}</small></span>
                  </button>
                  <details class="crit"><summary class="small" data-notr>Kriterler {cr.met}/{cr.list.length}</summary>
                    <ul>{cr.list.map((c) => <li class={c.ok ? 'ok' : ''} data-notr><span>{c.ok ? '✓' : '○'}</span>{c.label}<small>{c.val}</small></li>)}</ul>
                  </details>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

// ---------- analytics ----------
function Stats() {
  const s = useStore();
  const all = answers(s);
  const perf = topicPerf(s);
  const days = daily(s, 14);
  const maxN = Math.max(1, ...days.map((d) => d.n));
  const ms = all.filter((r) => r.ms);
  const topics = [...new Set(CLIPS.map((c) => c.t))].map((t) => ({ t, p: perf[t], m: topicMastery(s, t, perf) })).sort((a, b) => a.m - b.m);
  const dueC = dueCards(s, CARDS).length;
  return (
    <div class="screen lab">
      <Header back title="Analitik" kicker="Okuma performansı" />
      <section class="dossier">
        <div class="kpis">
          <div><b>{all.length}</b><span>Okuma</span></div>
          <div><b>{all.length ? Math.round((all.filter((r) => r.ok).length / all.length) * 100) + '%' : '—'}</b><span>Doğruluk</span></div>
          <div><b>{ms.length ? (ms.reduce((a, r) => a + r.ms, 0) / ms.length / 1000).toFixed(1) + ' sn' : '—'}</b><span>Ort. süre</span></div>
          <div><b>{dueClips(s).length}</b><span>Tekrar</span></div>
        </div>
        <div class="mono small muted" style={{ marginTop: 14 }}>Son 14 gün</div>
        <svg class="bars" viewBox="0 0 280 90" width="100%">
          {days.map((d, i) => {
            const h = (d.n / maxN) * 70, x = i * 20 + 3;
            const acc = d.n ? d.r / d.n : 0;
            return <g><rect x={x} y={78 - h} width="14" height={Math.max(h, 1.5)} rx="3" class={d.n ? (acc >= 0.75 ? 'hi' : acc >= 0.5 ? 'mid' : 'lo') : 'none'} /><text x={x + 7} y="89" text-anchor="middle">{+d.iso.slice(8)}</text></g>;
          })}
        </svg>
        <div class="legend small muted"><i class="hi" /> %75+ <i class="mid" /> %50–74 <i class="lo" /> %50 altı</div>
      </section>
      <button class="continue" data-primary onClick={() => go('/lab/review')}>
        <span class="c-l"><span class="c-k">Akıllı tekrar</span><span class="c-t">{dueClips(s).length} vadesi gelen + en zayıf alanların</span></span>
        <span class="c-go"><Icon name="chevron" size={22} /></span>
      </button>
      {dueC > 0 && <button class="row-link" onClick={() => go('/okuma/study/all/all')}><span>Kitap kartları</span><small>{dueC} kart tekrar bekliyor</small><Icon name="chevron" size={18} /></button>}
      <h3 class="sec-h mono">Beceri tablosu · zayıftan güçlüye</h3>
      <div class="ttable">
        {topics.map(({ t, p, m }) => (
          <button class="tt-row" onClick={() => go('/lab/review/' + t)}>
            <span class="tt-n">{topicOf(t)[2]} {topicOf(t)[1]}</span>
            <span class="tt-a mono">{p ? `${p.r}/${p.n}` : '—'}</span>
            <Bar v={m} cls={m >= 70 ? 'hi' : m >= 45 ? 'mid' : 'lo'} />
            <span class="tt-m mono">{m}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export default function Lab({ a, b }) {
  if (a === 'test') return <LiveTest key={b || 'x'} />;
  if (a === 'review') return <Review key={b || 'x'} topic={b && !/^\d+$/.test(b) ? b : null} />;
  if (a === 'cases') return <CaseList />;
  if (a === 'case') return <Case key={(b || '') + location.hash} id={b} />;
  if (a === 'tree') return <Tree />;
  if (a === 'stats') return <Stats />;
  return <Hub />;
}
