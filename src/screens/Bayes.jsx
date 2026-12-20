// 09 Bayesian Reasoning Lab — lessons with live demos, unlimited practice, sequential updating, correlated evidence.
import { useMemo, useState } from 'preact/hooks';
import { useStore, update, getState } from '../store.js';
import { Header, go } from '../components/ui.jsx';
import { ExerciseShell } from '../components/Shell.jsx';
import { Tex } from '../components/Tex.jsx';
import { ProbInput, ProbTree, SeqChart, DepCompare } from '../components/BayesViz.jsx';
import { posterior, odds, prob, lr, scenario, frequencies, diagnose, seqCase, caseCount, verify, combineLR } from '../bayes.js';
import { CoachButton } from '../components/CoachSheet.jsx';

const pct = (x, d = 0) => `${(x * 100).toFixed(d)}%`;
const isTR = () => (getState().settings || {}).lang === 'tr';
function logB(entry) { update((st) => { st.bayes = st.bayes || { log: [] }; st.bayes.log = [...(st.bayes.log || []), { t: new Date().toISOString(), ...entry }].slice(-2000); }); }

function OddsBar({ p, label = 'H' }) {
  return (
    <div class="odds-bar" title={`${pct(p, 1)} vs ${pct(1 - p, 1)}`}>
      <div class="h" style={{ flexGrow: Math.max(p, 0.001) }}>{p > 0.12 ? `${label} ${pct(p)}` : ''}</div>
      <div class="nh" style={{ flexGrow: Math.max(1 - p, 0.001) }}>{1 - p > 0.12 ? `not ${label} ${pct(1 - p)}` : ''}</div>
    </div>
  );
}

const Slider = ProbInput;
const f2 = (x) => (+x).toFixed(2), f3 = (x) => (+x).toFixed(3);
const treeLabels = () => (isTR() ? { pop: 'kişi', h: 'H', nh: 'H değil', e: 'ipucu', ne: 'ipucu yok' } : {});

function FreqGrid({ f }) {
  // 100-cell picture of the same proportions (rounded)
  const k = 100 / f.N;
  const tp = Math.round(f.tp * k), fn = Math.round(f.fn * k), fp = Math.round(f.fp * k);
  const cells = [...Array(100)].map((_, i) => (i < tp ? 'tp' : i < tp + fn ? 'fn' : i < tp + fn + fp ? 'fp' : ''));
  return (
    <>
      <div class="freq-grid">{cells.map((c) => <i class={c} />)}</div>
      <div class="legend"><span><i style={{ background: 'var(--green)' }} />H and clue</span><span><i style={{ background: 'color-mix(in srgb, var(--green) 35%, var(--line))' }} />H, clue missed</span><span><i style={{ background: 'var(--red)' }} />clue without H (false alarm)</span><span><i style={{ background: 'var(--line)' }} />neither</span></div>
    </>
  );
}

// ---------- lessons ----------
const LESSONS = [
  { id: 'prior', tt: 'Önsel olasılık', bt: ['Önsel olasılık, bu ipucundan önce açıklamanın ne kadar olası olduğudur — genellikle doğru referans grubundaki taban oran.', 'Sezgi: Holmes bir mesleğin, alışkanlığın ya da hastalığın baktığı toplulukta ne kadar yaygın olduğunu bilir. Nadir açıklamalar güçlü ipucu ister.', 'Sık hata: en sevdiğin cevabı olası gösteren referans grubunu seçmek.'], t: 'Prior probability', body: [
    'A prior is how likely the explanation was before this clue — usually the base rate in the right reference group.',
    'Intuition: Holmes knows how common a trade, habit or illness is in the population he is looking at. Rare explanations need strong clues.',
    'Common mistake: picking the reference group that makes your favourite answer look likely.'] },
  { id: 'lr', tt: 'Olabilirlik ve olabilirlik oranı', bt: ['Olabilirlik: açıklama doğruysa ipucunun ne kadar olası olduğu, P(E|H), ve yanlışsa ne kadar olası olduğu, P(E|¬H).', 'Olabilirlik oranı LR = P(E|H) ÷ P(E|¬H), ipucunun gücüdür. LR 1 = işe yaramaz; LR 10 = güçlü; LR 0,2 = ters yönü gösterir.', 'Sık hata: "ipucu uyuyor" (yüksek P(E|H)) durumunu kanıt saymak ve H olmadan da görüleceğini (yüksek P(E|¬H)) göz ardı etmek.'], t: 'Likelihood & likelihood ratio', body: [
    'Likelihood: how probable the clue is if the explanation is true, P(E|H), and if it is false, P(E|¬H).',
    'The likelihood ratio LR = P(E|H) ÷ P(E|¬H) is the strength of the clue. LR 1 = useless; LR 10 = strong; LR 0.2 = points the other way.',
    'Common mistake: treating "the clue fits" (high P(E|H)) as proof, while ignoring that it would also appear without H (high P(E|¬H)).'] },
  { id: 'post', tt: 'Sonsal: güncelleme', bt: ['Oran biçimi — kafadan güncellemenin en kolay yolu: sonsal oran = önsel oran × LR.', 'Örnek: önsel %20 = 1:4 oran. LR 6 olan bir ipucu 6:4 oran verir = %60.', "Birkaç bağımsız ipucu: LR'lerini çarp. Bağımlı ipuçları: ortak bilgiyi bir kez say."], t: 'Posterior: the update', body: [
    'Odds form — the easiest way to update in your head: posterior odds = prior odds × LR.',
    'Example: prior 20% = odds 1:4. A clue with LR 6 gives odds 6:4 = 60%.',
    'Several independent clues: multiply their LRs. Dependent clues: count the shared information once.'] },
  { id: 'base', tt: 'Taban oranlar ve yanlış pozitifler', bt: ["Açıklama nadirse, isabetli bir test bile çoğunlukla yanlış alarm üretir. %1 taban oran, %90 isabet, %5 yanlış alarm → işaretlenen vakaların yalnızca yaklaşık %15'i gerçek.", 'Doğal sıklıklar bunu görünür kılar: 1000 kişi düşün ve ipucunu kimin gösterdiğini say.', 'Yanlış negatif: H doğru ama ipucu yok. Yanlış pozitif: H olmadan ipucu var. İkisinin de bedeli var; hangi hatayı göze alabileceğine karar ver.'], t: 'Base rates & false positives', body: [
    'When the explanation is rare, even an accurate test produces mostly false alarms. 1% base rate, 90% hit rate, 5% false alarm rate → only about 15% of flagged cases are real.',
    'Natural frequencies make this visible: imagine 1000 people and count who shows the clue.',
    'False negative: H is true but the clue is missing. False positive: the clue appears without H. Both have costs; decide which error you can afford.'] },
  { id: 'dep', tt: 'Kanıt bağımlılığı', bt: ['Aynı kaynaktan gelen iki ipucu tek ipucudur: ifade vermeden önce konuşmuş iki tanık, aynı basın bültenini aktaran iki haber, bir kayıttan kopyalanmış rapor.', 'Bağımsızmış gibi sayılan ilişkili ipuçları seni hızla aşırı emin yapar.', 'Her yeni ipucuna sor: bunu zaten saydığım ipuçlarından tahmin edebilir miydim?'], t: 'Evidence dependence', body: [
    'Two clues that come from the same source are one clue. Two witnesses who talked before giving statements, two articles quoting the same press release, a report copied from a log.',
    'Correlated clues counted as independent make you overconfident fast.',
    'Ask of every new clue: could I have predicted it from the clues I already counted?'] },
  { id: 'decide', tt: 'Eşikler ve bilginin değeri', bt: ['Sonsal, maliyetlerin belirlediği bir eşiği geçince harekete geç: yanlış alarm ucuz, kaçırmak pahalıysa daha düşük olasılıkta harekete geç.', "En iyi sonraki soru, olası cevapları kararını değiştirecek olandır. LR'si 1'e yakın bir ipucunu toplamaya değmez.", 'Kalibrasyon döngüyü kapatır: olasılıklarını kaydet ve ne sıklıkla haklı çıktığını kontrol et (Tahmin ve Kalibrasyon laboratuvarı).'], t: 'Thresholds & information value', body: [
    'Act when the posterior crosses a threshold set by costs: if a false alarm is cheap and a miss is costly, act at a lower probability.',
    'The best next question is the one whose possible answers would change your decision. A clue with LR near 1 is not worth collecting.',
    'Calibration closes the loop: track your probabilities and check how often you are right (Prediction & Calibration lab).'] },
];

function Lessons() {
  const [i, setI] = useState(0);
  const [prior, setPrior] = useState(0.2), [pEH, setPEH] = useState(0.8), [pEnH, setPEnH] = useState(0.1);
  const L = LESSONS[i];
  const post = posterior(prior, pEH, pEnH);
  const f = frequencies({ prior, sens: pEH, fpr: pEnH });
  return (
    <div>
      <div class="lesson-nav" data-notr>{LESSONS.map((x, k) => <button class={`chip ${k === i ? 'on' : ''}`} onClick={() => setI(k)}>{k + 1}. {isTR() ? x.tt : x.t}</button>)}</div>
      <section class="widget" data-notr>
        <div class="widget-h"><h3>{isTR() ? L.tt : L.t}</h3></div>
        {(isTR() ? L.bt : L.body).map((p) => <p>{p}</p>)}
      </section>
      <section class="widget" style={{ marginTop: 12 }}>
        <div class="widget-h"><h3>Live demo · prior → evidence → posterior</h3></div>
        <Slider label="Prior P(H)" v={prior} set={setPrior} />
        <Slider label="P(clue | H)" v={pEH} set={setPEH} />
        <Slider label="P(clue | not H)" v={pEnH} set={setPEnH} />
        <p class="small muted" style={{ margin: '4px 0' }}>Before the clue</p>
        <OddsBar p={prior} />
        <p class="small muted" style={{ margin: '8px 0 4px' }}>After the clue (LR {lr(pEH, pEnH).toFixed(2)})</p>
        <OddsBar p={post} />
        <div class="formula tex-f" style={{ marginTop: 10 }}>
          <Tex block tex={`P(H\\mid E)=\\frac{P(E\\mid H)\\,P(H)}{P(E\\mid H)\\,P(H)+P(E\\mid\\neg H)\\,(1-P(H))}=\\frac{${f2(pEH)}\\cdot ${f2(prior)}}{${f2(pEH)}\\cdot ${f2(prior)}+${f2(pEnH)}\\cdot ${f2(1 - prior)}}=${(post * 100).toFixed(1)}\\%`} />
          <Tex block tex={`\\underbrace{${f3(odds(prior))}}_{\\text{${isTR() ? 'önsel oran' : 'prior odds'}}}\\times\\underbrace{${lr(pEH, pEnH).toFixed(2)}}_{\\text{LR}}=${f3(odds(prior) * lr(pEH, pEnH))}\\;\\Rightarrow\\;${(prob(odds(prior) * lr(pEH, pEnH)) * 100).toFixed(1)}\\%`} />
        </div>
        <p class="small">Out of 1000: {f.withH} have H; {f.tp} of them show the clue; {f.fp} without H also show it. Of the {f.clue} who show the clue, {f.tp} have H = {pct(f.clue ? f.tp / f.clue : 0, 1)}.</p>
        <ProbTree f={f} labels={treeLabels()} />
        <FreqGrid f={f} />
      </section>
      <div style={{ display: 'flex', gap: 6, marginTop: 12, flexWrap: 'wrap' }}>
        <button class="btn primary" data-primary onClick={() => go('/bayes/practice')}>Practice (unlimited)</button>
        <button class="btn ghost" onClick={() => go('/bayes/sequence')}>Sequential updating</button>
        <button class="btn ghost" onClick={() => go('/bayes/correlated')}>Correlated evidence</button>
      </div>
    </div>
  );
}

// ---------- practice ----------
const DIAG = {
  close: 'Within 5 points — well reasoned.',
  'base-rate-neglect': 'You answered with P(clue | H). That ignores how rare the explanation is (base-rate neglect). Start from the prior.',
  'ignored-evidence': 'You stayed at the prior — the clue carries information; update by the likelihood ratio.',
  'too-high': 'Too high. Count the false alarms: people without H who also show the clue.',
  'too-low': 'Too low. The clue is more diagnostic than you allowed for.',
};


// 10.0: prior → likelihood → posterior, typeset as MathML, with the three-way verification
const fx = (x, d = 2) => (Math.round(x * 10 ** d) / 10 ** d).toString();
function BayesSteps({ sc }) {
  const v = verify(sc);
  const num = sc.sens * sc.prior, den = num + sc.fpr * (1 - sc.prior);
  return (
    <div class="bsteps">
      <div class="bstep"><span class="bs-n">1</span><div><b>Prior</b> — before the clue
        <Tex block tex={`P(H)=${fx(sc.prior)}`} /></div></div>
      <div class="bstep"><span class="bs-n">2</span><div><b>Likelihood</b> — how often the clue appears with and without H
        <Tex block tex={`P(E\\mid H)=${fx(sc.sens)},\\quad P(E\\mid\\neg H)=${fx(sc.fpr, 3)},\\quad \\mathrm{LR}=\\frac{${fx(sc.sens)}}{${fx(sc.fpr, 3)}}=${fx(sc.LR, 1)}`} /></div></div>
      <div class="bstep"><span class="bs-n">3</span><div><b>Posterior</b> — after the clue
        <Tex block tex={`P(H\\mid E)=\\frac{${fx(sc.sens)}\\cdot ${fx(sc.prior)}}{${fx(sc.sens)}\\cdot ${fx(sc.prior)}+${fx(sc.fpr, 3)}\\cdot ${fx(1 - sc.prior)}}=\\frac{${fx(num, 4)}}{${fx(den, 4)}}=${fx(sc.post, 3)}`} /></div></div>
      <p class={`bs-ver ${v.ok ? 'ok' : 'bad'}`}>{v.ok ? `Verified three ways — formula, odds × LR and natural frequencies all give ${pct(sc.post, 1)}.` : 'Verification failed: this round is excluded from your score.'}</p>
    </div>
  );
}

function Practice() {
  const s = useStore();
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1e9));
  const [round, setRound] = useState(1);
  const [est, setEst] = useState('');
  const [done, setDone] = useState(false);
  const sc = useMemo(() => scenario(seed), [seed]);
  const f = frequencies(sc);
  const log = ((s.bayes || {}).log || []).filter((r) => r.mode === 'practice');
  const recent = log.slice(-20);
  const mae = recent.length ? recent.reduce((a, r) => a + Math.abs(r.err), 0) / recent.length : null;
  const submit = () => {
    const v = Math.max(0, Math.min(100, parseFloat(est)));
    if (Number.isNaN(v)) return;
    if (!verify(sc).ok) { setDone(true); return; } // never score an unverified round
    logB({ mode: 'practice', seed, est: v / 100, truth: sc.post, err: v / 100 - sc.post, diag: diagnose(sc, v) });
    setDone(true);
  };
  const next = () => { setSeed(Math.floor(Math.random() * 1e9)); setEst(''); setDone(false); setRound(round + 1); };
  const d = done ? diagnose(sc, parseFloat(est)) : null;
  return (
    <ExerciseShell title="Bayes practice" round={round} score={mae != null ? `±${Math.round(mae * 100)} pts (last ${recent.length})` : null}
      hint={() => (isTR() ? `1000 kişi düşün (${sc.popt}). Kaçında H var? Onların kaçı ipucunu gösteriyor? H olmayanların kaçı yine de gösteriyor?` : `Imagine 1000 ${sc.pop}. How many have H? How many of those show the clue? How many without H show it anyway?`)}
      answered={done} onNext={next} onSkip={next} onRestart={() => { setEst(''); setDone(false); }}>
      {isTR() ? (
        <div data-notr>
          <p><b>{sc.popt}</b> arasında vakaların yaklaşık <b>{pct(sc.prior)}</b>'inde {sc.ht}.</p>
          <p>İpucu: <b>{sc.et}</b>. Bu ipucu, {sc.ht} olduğunda vakaların <b>{pct(sc.sens)}</b>'inde, olmadığında ise <b>{pct(sc.fpr, sc.fpr < 0.01 ? 1 : 0)}</b>'inde görülüyor.</p>
          <p class="dr-q">İpucunu görüyorsun. Şimdi {sc.ht} olasılığı ne?</p>
        </div>
      ) : (
        <div data-notr>
          <p>Among <b>{sc.pop}</b>, in about <b>{pct(sc.prior)}</b> of cases {sc.h}.</p>
          <p>The clue: <b>{sc.e}</b>. It shows up in <b>{pct(sc.sens)}</b> of cases where {sc.h}, and in <b>{pct(sc.fpr, sc.fpr < 0.01 ? 1 : 0)}</b> of cases where not.</p>
          <p class="dr-q">You observe the clue. How likely is it now that {sc.h}?</p>
        </div>
      )}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <input class="est-in" inputMode="decimal" value={est} disabled={done} placeholder="?" onInput={(e) => setEst(e.currentTarget.value)} onKeyDown={(e) => e.key === 'Enter' && !done && submit()} /><span>%</span>
        {!done && <button class="btn primary" data-primary disabled={est === ''} onClick={submit}>Check</button>}
      </div>
      {done && (
        <div class="reveal">
          <div class={`sr-head ${d === 'close' ? 'ok' : 'no'}`}><span>Bayes</span><b>{pct(sc.post, 1)} · you said {est}%</b></div>
          <p>{DIAG[d]}</p>
          <BayesSteps sc={sc} />
          <div class="formula tex-f"><Tex block tex={`\\mathrm{LR}=\\frac{${(sc.sens * 100).toFixed(0)}\\%}{${(sc.fpr * 100).toFixed(1)}\\%}=${sc.LR.toFixed(1)},\\qquad ${f3(odds(sc.prior))}\\times ${sc.LR.toFixed(1)}=${f3(odds(sc.prior) * sc.LR)}\\;\\Rightarrow\\;${(sc.post * 100).toFixed(1)}\\%`} /></div>
          <p class="small" data-notr>{isTR() ? `1000 kişide (${sc.popt}): ${f.withH} kişide H var → ${f.tp} tanesi ipucunu gösteriyor. H olmayan ${f.N - f.withH} kişiden ${f.fp} tanesi de gösteriyor. ${f.tp} / ${f.clue} = ${pct(f.clue ? f.tp / f.clue : 0, 1)}.` : `Out of 1000 ${sc.pop}: ${f.withH} with H → ${f.tp} show the clue. ${f.N - f.withH} without H → ${f.fp} show it anyway. ${f.tp} / ${f.clue} = ${pct(f.clue ? f.tp / f.clue : 0, 1)}.`}</p>
          <ProbTree f={f} labels={treeLabels()} />
          <FreqGrid f={f} />
          <p class="small muted">One clue rarely settles it: a plausible explanation is not automatically the most probable one.</p>
          <CoachButton ctx={{
            module: 'bayes-practice', title: isTR() ? 'Bayes alıştırması' : 'Bayes practice',
            data: { prior: sc.prior, true_positive_rate: sc.sens, false_positive_rate: sc.fpr, likelihood_ratio: sc.LR, user_estimate_percent: parseFloat(est), natural_frequencies: { N: f.N, withH: f.withH, tp: f.tp, fp: f.fp, clue: f.clue } },
            key: { posterior: sc.post, diagnosis: d },
            records: { last_rounds: recent.length, mean_abs_error_pts: mae != null ? Math.round(mae * 100) : null },
            local: {
              missed: { en: DIAG[d], tr: DIAG[d] },
              simplify: { en: `Out of 1000: ${f.withH} have H and ${f.tp} of them show the clue; ${f.fp} without H show it too. So ${f.tp} of the ${f.clue} with the clue have H = ${pct(f.clue ? f.tp / f.clue : 0, 1)}.`, tr: `1000 kişide: ${f.withH} kişide H var, ${f.tp} tanesi ipucunu gösteriyor; H olmayanlardan ${f.fp} kişi de gösteriyor. İpucunu gösteren ${f.clue} kişiden ${f.tp} tanesinde H var = ${pct(f.clue ? f.tp / f.clue : 0, 1)}.` },
              level: mae != null ? { en: `Mean error over your last ${recent.length} rounds: ±${Math.round(mae * 100)} points.`, tr: `Son ${recent.length} turdaki ortalama hatan: ±${Math.round(mae * 100)} puan.` } : null,
            },
          }} />
        </div>
      )}
    </ExerciseShell>
  );
}

// ---------- sequential updating ----------
function Sequence() {
  const [ci, setCi] = useState(() => Math.floor(Math.random() * caseCount()));
  const c = useMemo(() => seqCase(ci), [ci]);
  const [step, setStep] = useState(0);
  const [ests, setEsts] = useState([]);
  const [cur, setCur] = useState('');
  const [marks, setMarks] = useState([]);
  const finished = step >= c.steps.length;
  const reset = (k = ci) => { setCi(k); setStep(0); setEsts([]); setCur(''); setMarks([]); };
  const commit = () => {
    const v = parseFloat(cur); if (Number.isNaN(v)) return;
    const e = [...ests, v / 100]; setEsts(e); setCur('');
    if (step + 1 >= c.steps.length) {
      const errs = e.map((x, k) => x - c.steps[k].after);
      logB({ mode: 'sequence', case: ci, est: e[e.length - 1], truth: c.steps[c.steps.length - 1].after, err: errs[errs.length - 1], dupFlagged: marks.includes(c.steps.findIndex((x) => !x.indep)) });
    }
    setStep(step + 1);
  };
  return (
    <ExerciseShell title="Sequential updating" round={ci + 1} answered={finished} onNext={() => reset((ci + 1) % caseCount())} onRestart={() => reset(ci)}
      hint="Convert to odds, multiply by each clue's likelihood ratio. Ask whether a clue repeats information you already counted.">
      <p data-notr>{isTR() ? <><b>Hipotez:</b> {c.ht}. <span class="muted">Başlangıç: {pct(c.prior)} ({c.popt}).</span></> : <><b>Hypothesis:</b> {c.h}. <span class="muted">Starting point: {pct(c.prior)} ({c.pop}).</span></>}</p>
      {c.steps.slice(0, Math.min(step + 1, c.steps.length)).map((x, k) => (
        <div class={`ev-step ${k === step ? 'cur' : ''}`}>
          <p style={{ margin: '0 0 4px' }} data-notr>{isTR() ? `İpucu ${k + 1}: ${c.ctr[k]}` : `Clue ${k + 1}: ${x.t}`}</p>
          <p class="small muted" style={{ margin: 0 }}><Tex tex={`P(E_{${k + 1}}\\mid H)\\approx ${(x.pEH * 100).toFixed(0)}\\%,\\; P(E_{${k + 1}}\\mid\\neg H)\\approx ${(x.pEnH * 100).toFixed(0)}\\%,\\; \\mathrm{LR}=${x.LR.toFixed(2)}`} /></p>
          <label class="small chk-row"><input type="checkbox" checked={marks.includes(k)} disabled={finished} onChange={() => setMarks(marks.includes(k) ? marks.filter((m) => m !== k) : [...marks, k])} /> this clue repeats an earlier one</label>
          {k < ests.length && <p class="small" style={{ margin: '4px 0 0' }} data-notr>{isTR() ? 'Senin güncellemen' : 'Your update'}: <b>{pct(ests[k])}</b>{finished && <> · Bayes: <b>{pct(x.after)}</b>{!x.indep && <span style={{ color: 'var(--red)' }}>{isTR() ? ` — ${x.dup + 1}. ipucuyla aynı kaynak: tekrar saymak ${pct(x.naiveAfter)} verirdi` : ` — same source as clue ${x.dup + 1}: counting it again would give ${pct(x.naiveAfter)}`}</span>}</>}</p>}
        </div>
      ))}
      {ests.length > 0 && <SeqChart prior={c.prior} steps={c.steps} ests={ests} reveal={finished} />}
      {!finished && (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 8, flexWrap: 'wrap' }}>
          <span data-notr>{isTR() ? `${step + 1}. ipucundan sonra olasılık:` : `After clue ${step + 1}, probability:`}</span>
          <input class="est-in" inputMode="decimal" value={cur} placeholder="?" onInput={(e) => setCur(e.currentTarget.value)} onKeyDown={(e) => e.key === 'Enter' && commit()} /><span>%</span>
          <button class="btn primary" data-primary disabled={cur === ''} onClick={commit}>Update</button>
        </div>
      )}
      {finished && (
        <div class="reveal">
          <div class="sr-head ok"><span>Final</span><b>Bayes {pct(c.steps[c.steps.length - 1].after)} · you {pct(ests[ests.length - 1])}</b></div>
          <p class="small">Clues pointing the other way (LR below 1) should lower your number. Repeated information from one source counts once.</p>
        </div>
      )}
    </ExerciseShell>
  );
}

// ---------- correlated evidence ----------
function Correlated() {
  const [prior, setPrior] = useState(0.1);
  const [n, setN] = useState(3);
  const [dep, setDep] = useState(true);
  const pEH = 0.8, pEnH = 0.2;
  const indep = combineLR(prior, lr(pEH, pEnH), n, false);
  const once = combineLR(prior, lr(pEH, pEnH), n, true);
  return (
    <div>
      <p data-notr>{isTR() ? `${n} tanık şüphelinin istasyonda olduğunu söylüyor. Her ifadenin tek başına LR'si ${lr(pEH, pEnH)} (%80'e karşı %20). Ama ifade vermeden önce birbirleriyle konuştular mı?` : `${n} witnesses each say the suspect was at the station. Each statement alone has LR ${lr(pEH, pEnH)} (80% vs 20%). But did they speak to each other before giving statements?`}</p>
      <Slider label="Prior" v={prior} set={setPrior} />
      <div class="bx-row bx11"><label class="small" for="bx-wit">Witnesses</label><input type="range" aria-label="Witnesses" min="1" max="6" step="1" value={n} onInput={(e) => setN(+e.currentTarget.value)} /><span class="bx-num"><input id="bx-wit" type="number" min="1" max="6" value={n} onInput={(e) => { const v = Math.round(+e.currentTarget.value); if (v >= 1 && v <= 6) setN(v); }} /></span></div>
      <div class="dur-chips" style={{ margin: '8px 0' }}>
        <button class={`chip ${!dep ? 'on' : ''}`} onClick={() => setDep(false)}>Independent witnesses</button>
        <button class={`chip ${dep ? 'on' : ''}`} onClick={() => setDep(true)}>They agreed a story together</button>
      </div>
      <OddsBar p={dep ? once : indep} />
      <DepCompare prior={prior} once={once} indep={indep} />
      <div class="formula tex-f" style={{ marginTop: 10 }}><Tex block tex={dep ? `O_{\\text{post}}=O_{\\text{prior}}\\times ${lr(pEH, pEnH)}^{1}\\Rightarrow ${(once * 100).toFixed(1)}\\%` : `O_{\\text{post}}=O_{\\text{prior}}\\times ${lr(pEH, pEnH)}^{${n}}\\Rightarrow ${(indep * 100).toFixed(1)}\\%`} /></div>
      <div class="formula" style={{ marginTop: 6 }} tabIndex={0} data-notr>{dep ? (isTR() ? `tek ortak kaynak → LR'yi bir kez say: ${pct(once, 1)}` : `one shared source → count LR once: ${pct(once, 1)}`) : (isTR() ? `bağımsız → çarp: oran × ${lr(pEH, pEnH)}^${n} → ${pct(indep, 1)}` : `independent → multiply: odds × ${lr(pEH, pEnH)}^${n} → ${pct(indep, 1)}`)}</div>
      <p data-notr>{isTR() ? <>İlişkili ifadeleri bağımsız saymak seni <b>{pct(once)}</b>'den <b>{pct(indep)}</b>'e taşırdı — tek bir bilgiden üretilmiş sahte güven.</> : <>Counting correlated statements as independent would move you from <b>{pct(once)}</b> to <b>{pct(indep)}</b> — false confidence built from one piece of information.</>}</p>
      <p class="small muted">Real cases are in between: witnesses who only overheard each other are partly dependent. When in doubt, count the cluster as one strong clue.</p>
    </div>
  );
}

export default function Bayes({ a }) {
  const s = useStore();
  const log = (s.bayes || {}).log || [];
  const titles = { practice: 'Practice', sequence: 'Sequential updating', correlated: 'Correlated evidence' };
  const C = { practice: Practice, sequence: Sequence, correlated: Correlated }[a] || Lessons;
  return (
    <div class="screen">
      <Header back title={titles[a] || 'Bayesian Reasoning Lab'} kicker={`09 · Bayes${log.length ? ` · ${log.length} exercises logged` : ''}`} />
      <C />
    </div>
  );
}
