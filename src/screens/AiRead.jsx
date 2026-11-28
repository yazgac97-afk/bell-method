// AI okuma: Claude watches one of our real-person clips (5 frames taken from the video on this device),
// describes only what is observable, gives a reading with alternatives, and coaches the user's own reading
// against what the books say. Uses the same Claude API key as the Aa language tool (kept on this device).
import { bestModel, fastModel , getKey, openAiSettings, explainError } from '../ai11.js';
import { useEffect, useState } from 'preact/hooks';
import { useStore, update } from '../store.js';
import { Header, Icon, toast } from '../components/ui.jsx';
import { tr, getLang } from '../i18n.js';
import { TOPICS, topicOf, shuffle } from '../okuma.js';
import { CLIPS } from '../videos.js';
import { Player, Cards, CARD, FIG10, FRAME, urlOf } from './Videos.jsx';
import { putImg, getImg } from '../idb.js';

const KEY_STORE = 'bell-lexicon-key';
const PREF = 'bell-ai-read';
const TORDER = TOPICS.map((t) => t[0]);
const MODELS = [[bestModel(), 'Best'], [fastModel(), 'Fast']];
const TIMES = [0.4, 1.2, 2.0, 2.8, 3.6];
const ls = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };

async function clipBlob(c) {
  const cached = await getImg('vid:' + c.k).catch(() => null);
  if (cached) return cached;
  const r = await fetch(urlOf(c), { mode: 'cors' });
  if (!r.ok) throw new Error('video ' + r.status);
  const b = await r.blob();
  putImg('vid:' + c.k, b).catch(() => {});
  return b;
}

// draw five frames from the clip into small JPEGs (base64, no data: prefix)
async function framesOf(c) {
  const url = URL.createObjectURL(await clipBlob(c));
  try {
    const v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
    await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error('video')); });
    const cv = document.createElement('canvas');
    const w = 384, h = Math.round((384 * (v.videoHeight || 512)) / (v.videoWidth || 384));
    cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    const out = [];
    for (const t of TIMES) {
      await new Promise((ok) => { v.onseeked = ok; v.currentTime = Math.min(t, (v.duration || 4) - 0.1); });
      ctx.drawImage(v, 0, 0, w, h);
      out.push({ t, data: cv.toDataURL('image/jpeg', 0.72).split(',')[1] });
    }
    return out;
  } finally { URL.revokeObjectURL(url); }
}

function system() {
  return `Sen dikkatli bir beden dili analistisin ve Türkçe bir öğrenciye koçluk yapıyorsun. Sana bir videodan sırayla alınmış 5 kare, öğrencinin kendi okuması ve kitaplardaki ilgili kartlar verilecek.
Kurallar:
- Önce yalnızca karelerde gerçekten görünen şeyleri yaz (eller, kollar, baş, yüz, gövde, bacaklar, yön, hareketin değişimi). Görmediğin hiçbir şeyi uydurma; emin olmadığın yerde "net görünmüyor" de.
- Sonra okumanı yap: kitaplardaki ilkelere uy — tek harekete değil hareket kümesine bak, bağlamı ve kişinin olağan halini (baz çizgisini) bilmediğimizi hatırlat, en az iki alternatif açıklama ver.
- Öğrencinin okumasını değerlendir: neyi doğru gördü, neyi kaçırdı, nerede aşırı yorum yaptı. Nazik ama dürüst ol. Öğrenci okuma yazmadıysa bunu belirt ve puan verme (null).
- Kitap kartlarını yalnızca verilen metinlere dayanarak kullan; kartlarda olmayan bir şeyi kitaba mal etme.
${getLang() === 'en' ? 'Write every text value in English (the JSON keys stay as given).\n' : ''}Yalnızca tek bir JSON nesnesi döndür, başka metin yazma. Şekil:
{"gozlem": [{"kare": 1-5, "not": string}], "kume": string (görülen hareket kümesinin kısa özeti), "okuma": string, "alternatifler": [string] (2-4), "dikkat": [string] (bu harekette neye bakmalı, 2-4 ipucu), "ogrenci": {"puan": 0-10 veya null, "dogru": [string], "eksik": [string], "asiri": [string]}, "kitap": string (kartlarla bağlantı, 1-3 cümle)}`;
}

function parseJSON(text) {
  let t = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a >= 0 && b > a) t = t.slice(a, b + 1);
  return JSON.parse(t);
}

async function analyse({ key, model, clip, frames, mine }) {
  const cards = clip.c.map((id) => CARD[id]).filter(Boolean).map((c) => `• ${c.title}: ${c.back}${c.context ? ' (' + c.context + ')' : ''} [${c.src}]`).join('\n');
  const content = [
    ...frames.flatMap((f, i) => [{ type: 'text', text: `Kare ${i + 1} (${f.t.toFixed(1)} sn)` }, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: f.data } }]),
    { type: 'text', text: `Videodaki hareketin kitaptaki adı: ${clip.n}\nÇekim: ${FRAME[clip.fr] || clip.fr}\n\nKitap kartları:\n${cards || '(kart yok)'}\n\nÖğrencinin okuması:\n${mine.trim() || '(yazmadı)'}` },
  ];
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json', 'anthropic-dangerous-direct-browser-access': 'true' },
    body: JSON.stringify({ model, max_tokens: 2500, system: system(), messages: [{ role: 'user', content }] }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error((data.error && data.error.message) || 'HTTP ' + res.status); e.status = res.status; e.body = data; throw e; }
  return parseJSON((data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join(''));
}

const List = ({ title, items }) => (items && items.length ? <><h4 class="sr-h">{title}</h4><ul class="ai-list" data-notr>{items.map((x) => <li>{x}</li>)}</ul></> : null);

export default function AiRead() {
  const s = useStore();
  const p0 = ls(PREF, {});
  const [fig, setFig] = useState(p0.fig || 'all');
  const [topic, setTopic] = useState(p0.topic || 'all');
  const [model, setModel] = useState(p0.model || MODELS[0][0]);
  const [clip, setClip] = useState(null);
  const [mine, setMine] = useState('');
  const [busy, setBusy] = useState('');
  const [res, setRes] = useState(null);
  const [err, setErr] = useState('');
  const key = getKey();
  const topics = [...new Set(CLIPS.map((x) => x.t))].sort((a, b) => TORDER.indexOf(a) - TORDER.indexOf(b));
  const pool = CLIPS.filter((x) => (fig === 'all' || x.g === +fig) && (topic === 'all' || x.t === topic));
  useEffect(() => { try { localStorage.setItem(PREF, JSON.stringify({ fig, topic, model })); } catch (e) {} }, [fig, topic, model]);
  const pickNew = () => { const l = pool.length ? pool : CLIPS; setClip(shuffle(l)[0]); setMine(''); setRes(null); setErr(''); };
  useEffect(pickNew, [fig, topic]);
  const log = (s.aiRead || {}).log || [];

  const run = async () => {
    if (!key) { openAiSettings(); return; }
    setErr(''); setRes(null);
    try {
      setBusy(tr('Taking frames from the clip…'));
      const frames = await framesOf(clip);
      setBusy('Claude izliyor ve okuyor…');
      const r = await analyse({ key, model, clip, frames, mine });
      setRes(r);
      update((st) => { st.aiRead = st.aiRead || { log: [] }; st.aiRead.log = [...st.aiRead.log, { t: new Date().toISOString(), k: clip.k, mine, score: r.ogrenci ? r.ogrenci.puan : null }].slice(-200); });
    } catch (e) {
      console.error(e);
      setErr(e.status ? explainError(e.status, e.body) : e.message === 'video' || /video|Failed to fetch|tainted|insecure/i.test(e.message) ? 'Videodan kare alınamadı (internet bağlantısı ya da video erişimi). Videolar ekranından bu bölümü cihaza kaydedip tekrar dene.' : 'Analiz yapılamadı: ' + e.message);
    } finally { setBusy(''); }
  };
  const scored = log.filter((r) => r.score != null);
  const avg = scored.length ? (scored.reduce((a, r) => a + r.score, 0) / scored.length).toFixed(1) : null;

  return (
    <div class="screen scene-screen">
      <Header back title="AI reading" kicker={`Body-language analysis with Claude · ${log.length} analyses${avg ? ` · your average ${avg}/10` : ''}`} />
      <p class="small muted">Watch the clip and write your reading. Claude then takes 5 frames, describes only what is visible, gives its reading with alternatives and grades yours against the books.</p>
      <div class="scene-top">
        <select class="scene-part" value={fig} onChange={(e) => setFig(e.currentTarget.value)} aria-label="Actor">
          <option value="all">All actors</option>
          {Object.entries(FIG10).map(([k, l]) => <option value={k}>{k}. {l}</option>)}
        </select>
        <select class="scene-part" value={topic} onChange={(e) => setTopic(e.currentTarget.value)} aria-label="Region">
          <option value="all">All regions</option>
          {topics.map((t) => <option value={t}>{topicOf(t)[1]}</option>)}
        </select>
      </div>
      {clip && <Player clip={clip} hideTitle />}
      {clip && (
        <div class="scene-form">
          <label class="lbl">Your reading: what do you see, what could it mean, what else could explain it?</label>
          <textarea rows={3} value={mine} disabled={!!busy} placeholder="Observation first, then interpretation and alternatives…" onInput={(e) => setMine(e.currentTarget.value)} />
          <div class="chip-row">
            {MODELS.map(([m, l]) => <button class={`chip ${model === m ? 'on' : ''}`} onClick={() => setModel(m)}>{l}</button>)}
          </div>
          <div class="btn-row">
            <button class="btn ghost" disabled={!!busy} onClick={pickNew}>Another clip</button>
            <button class="btn primary" data-primary disabled={!!busy || !key} onClick={run}>{busy || 'Analyse with Claude'}</button>
          </div>
          {key ? <p class="small muted ai-disclose"><Icon name="shield" size={14} /> When you press analyse, 5 small still frames from this clip (JPEG, 384 px wide), your reading, the movement name and its book cards are sent to Anthropic with your key. Nothing else from the app is sent.</p>
            : <div class="sg-state"><Icon name="key" size={18} /><b>Add a Claude API key to use AI reading</b><p>The key stays on this device. You can still watch the clip and write your reading.</p><div class="row"><button class="btn primary sm" onClick={openAiSettings}><Icon name="gear" size={14} /> Open AI settings</button></div></div>}
          {err && <div class="sg-state err" role="alert"><Icon name="alert" size={18} /><p>{err}</p><div class="row"><button class="btn sm" disabled={!!busy || !key} onClick={run}><Icon name="refresh" size={14} /> Retry</button></div></div>}
        </div>
      )}
      {res && clip && (
        <div class="scene-reveal">
          <div class="sr-head ok"><span>Hareket</span><b>{clip.n}</b></div>
          {res.ogrenci && res.ogrenci.puan != null && <div class="ai-score"><b>{res.ogrenci.puan}</b>/10 <span class="small muted">senin okuman</span></div>}
          <h4 class="sr-h">What is visible (frame by frame)</h4>
          <ol class="ai-list">{(res.gozlem || []).map((g) => <li><b>{`Frame ${g.kare}:`}</b> <span data-notr>{g.not}</span></li>)}</ol>
          {res.kume && <p><b>Cluster:</b> <span data-notr>{res.kume}</span></p>}
          <h4 class="sr-h">Claude’s reading</h4>
          <p data-notr>{res.okuma}</p>
          <List title="Other explanations" items={res.alternatifler} />
          <List title="What to look for in this movement" items={res.dikkat} />
          {res.ogrenci && <>
            <List title="What you saw correctly" items={res.ogrenci.dogru} />
            <List title="What you missed" items={res.ogrenci.eksik} />
            <List title="Over-interpretation" items={res.ogrenci.asiri} />
          </>}
          {res.kitap && <><h4 class="sr-h">Link to the books</h4><p data-notr>{res.kitap}</p></>}
          <h4 class="sr-h">Kitaplar ne diyor</h4>
          <Cards clip={clip} />
          <button class="btn primary block" data-primary onClick={pickNew}>Sonraki video</button>
        </div>
      )}
    </div>
  );
}
