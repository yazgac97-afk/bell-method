// 11.0 first-run introduction. Optional and skippable; never shown to existing users
// (anyone with recorded training data is marked as onboarded silently).
import { useEffect, useState } from 'preact/hooks';
import { useStore, update } from '../store.js';
import { getLang } from '../i18n.js';
import { THEMES } from '../prefs11.js';
import { Mark } from '../components/Shell11.jsx';

function hasData(s) {
  const n = (x) => (Array.isArray(x) ? x.length : x && typeof x === 'object' ? Object.keys(x).length : 0);
  return n(s.days) + n(s.paintings) + n(s.people) + n(s.predictions) + n(s.reviews) + n(s.tests) + n(s.gym) + n(s.field) + n(s.journal) + n((s.okuma || {}).srs) + n((s.lab || {}).log) > 0;
}

export default function Onboarding() {
  const s = useStore();
  const [step, setStep] = useState(0);
  const st = s.settings || {};
  const show = st.onboarded !== true && (st.onboardForce || !hasData(s));
  useEffect(() => { if (st.onboarded !== true && !st.onboardForce && hasData(s)) update((x) => { x.settings.onboarded = true; }); }, []);
  if (!show) return null;
  const tr = getLang() === 'tr';
  const T = (en, t) => (tr ? t : en);
  const done = () => update((x) => { x.settings.onboarded = true; delete x.settings.onboardForce; });
  const set = (k, v) => update((x) => { x.settings[k] = v; });
  const steps = [
    { h: T('Welcome to Sherlock Gym', 'Sherlock Gym’e hoş geldin'), b: (
      <>
        <p class="lead">{T('A cognitive training platform built on Joseph Bell’s method: observe carefully, reason with probabilities, verify against reality.', 'Joseph Bell’in yöntemine dayanan bir bilişsel antrenman platformu: dikkatle gözle, olasılıklarla akıl yürüt, gerçekle doğrula.')}</p>
        <ul class="pts">
          <li>{T('About 20 minutes a day across four core skills: observation, visual memory, reasoning, calibration.', 'Dört çekirdek beceride günde yaklaşık 20 dakika: gözlem, görsel hafıza, akıl yürütme, kalibrasyon.')}</li>
          <li>{T('Labs for art observation, human behaviour, case files, Bayesian reasoning and forecasting.', 'Sanat gözlemi, insan davranışı, vaka dosyaları, Bayesçi akıl yürütme ve tahmin laboratuvarları.')}</li>
        </ul>
      </>) },
    { h: T('Observation before interpretation', 'Önce gözlem, sonra yorum'), b: (
      <>
        <p class="lead">{T('A fact is something a camera could confirm (“left glove is off”). An interpretation adds meaning (“she is nervous”).', 'Olgu bir kameranın doğrulayabileceği şeydir (“sol eldiveni çıkmış”). Yorum anlam ekler (“gergin”).')}</p>
        <ul class="pts">
          <li>{T('Every lab asks for facts first and keeps them apart from your reading.', 'Her laboratuvar önce olguları ister ve onları okumandan ayrı tutar.')}</li>
          <li>{T('A single body-language cue never proves deception, attraction or intent.', 'Tek bir beden dili işareti yalanı, ilgiyi ya da niyeti asla kanıtlamaz.')}</li>
        </ul>
      </>) },
    { h: T('Probabilities, not verdicts', 'Hüküm değil, olasılık'), b: (
      <>
        <p class="lead">{T('You attach a probability to each reading and resolve it later. Your Brier score shows how well your numbers match reality — lower is better; 0.25 is a coin flip.', 'Her okumaya bir olasılık koyar ve sonra sonuçlandırırsın. Brier skorun sayılarının gerçekle ne kadar örtüştüğünü gösterir; düşük iyidir, 0,25 yazı turadır.')}</p>
        <ul class="pts">
          <li>{T('Progress = practice volume, accuracy and calibration. Ranks and XP measure practice, not intelligence.', 'İlerleme = pratik hacmi, doğruluk ve kalibrasyon. Rütbe ve XP pratiği ölçer, zekâyı değil.')}</li>
        </ul>
      </>) },
    { h: T('Offline and AI', 'Çevrimdışı ve AI'), b: (
      <ul class="pts">
        <li>{T('Training, cards, games, notes and predictions work offline and stay on this device.', 'Antrenman, kartlar, oyunlar, notlar ve tahminler çevrimdışı çalışır ve bu cihazda kalır.')}</li>
        <li>{T('Videos stream unless you save them; paintings download once.', 'Videolar kaydetmediğin sürece internetten oynar; tablolar bir kez iner.')}</li>
        <li>{T('AI features (mentor, AI reading, ask the books) are optional and need your own Claude API key — Settings → AI & API.', 'AI özellikleri (mentor, AI okuma, kitaplara sor) isteğe bağlıdır ve kendi Claude API anahtarını ister: Ayarlar → AI ve API.')}</li>
      </ul>) },
    { h: T('Your preferences', 'Tercihlerin'), b: (
      <>
        <div class="field"><label>{T('Language', 'Dil')}</label>
          <div class="seg" data-notr>{[['en', 'English'], ['tr', 'Türkçe']].map(([k, l]) => <button aria-pressed={(st.lang || 'en') === k} onClick={() => set('lang', k)}>{l}</button>)}</div></div>
        <div class="field"><label>{T('Theme', 'Tema')}</label>
          <div class="seg">{THEMES.filter((t) => ['obsidian', 'graphite', 'ivory', 'system'].includes(t.id)).map((t) => <button aria-pressed={(st.tone || 'obsidian') === t.id} onClick={() => set('tone', t.id)}>{t.label}</button>)}</div></div>
        <div class="field"><label>{T('Daily training', 'Günlük antrenman')}</label>
          <div class="seg">{[10, 20, 30, 45].map((m) => <button aria-pressed={((st.train || {}).minutes || 20) === m} onClick={() => update((x) => { x.settings.train = { ...(x.settings.train || {}), minutes: m }; })}>{m} {T('min', 'dk')}</button>)}</div></div>
        <div class="field"><label>{T('Preferred difficulty for games', 'Oyunlarda tercih edilen zorluk')}</label>
          <div class="seg">{[[1, T('Easy', 'Kolay')], [2, T('Medium', 'Orta')], [3, T('Hard', 'Zor')]].map(([k, l]) => <button aria-pressed={(st.difficulty || 1) === k} onClick={() => set('difficulty', k)}>{l}</button>)}</div></div>
        <div class="field"><label>{T('Interface density', 'Arayüz yoğunluğu')}</label>
          <div class="seg">{[['compact', T('Compact', 'Sıkı')], ['comfortable', T('Comfortable', 'Rahat')], ['spacious', T('Spacious', 'Ferah')]].map(([k, l]) => <button aria-pressed={(st.density || 'comfortable') === k} onClick={() => set('density', k)}>{l}</button>)}</div></div>
        <div class="field"><label>{T('What do you want to improve first?', 'Önce neyi geliştirmek istiyorsun?')}</label>
          <div class="seg" style={{ flexWrap: 'wrap' }}>{[['observation', T('Observation', 'Gözlem')], ['memory', T('Memory', 'Hafıza')], ['reasoning', T('Reasoning', 'Akıl yürütme')], ['people', T('Reading people', 'İnsan okuma')], ['calibration', T('Calibration', 'Kalibrasyon')]].map(([k, l]) => {
            const on = (st.priorities || []).includes(k);
            return <button aria-pressed={on} onClick={() => update((x) => { const p = new Set(x.settings.priorities || []); on ? p.delete(k) : p.add(k); x.settings.priorities = [...p]; })}>{l}</button>;
          })}</div></div>
      </>) },
  ];
  const cur = steps[step];
  return (
    <div class="ob-bg" role="dialog" aria-modal="true" aria-labelledby="ob-h" data-notr>
      <div class="ob">
        <Mark size={44} />
        <div class="step">{step + 1} / {steps.length}</div>
        <h1 id="ob-h">{cur.h}</h1>
        {cur.b}
        <div class="nav">
          <button class="btn ghost" onClick={done}>{T('Skip', 'Atla')}</button>
          <div style={{ display: 'flex', gap: 8 }}>
            {step > 0 && <button class="btn" onClick={() => setStep(step - 1)}>{T('Back', 'Geri')}</button>}
            {step < steps.length - 1 ? <button class="btn primary" onClick={() => setStep(step + 1)}>{T('Next', 'İleri')}</button> : <button class="btn primary" onClick={done}>{T('Start training', 'Antrenmana başla')}</button>}
          </div>
        </div>
      </div>
    </div>
  );
}
