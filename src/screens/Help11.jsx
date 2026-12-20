// 11.0 Help: how the app is organised, daily rhythm, offline vs. internet, data, shortcuts.
import { go, Icon } from '../components/ui.jsx';
import { GROUPS } from '../nav11.js';
import { getLang, t as trText } from '../i18n.js';
import { update } from '../store.js';

export default function Help11() {
  const tr = getLang() === 'tr';
  const T = (en, t) => (tr ? t : en);
  return (
    <div class="screen help11" data-notr>
      <header class="sg-intro">
        <div class="t">
          <div class="sg-eyebrow">{T('Help', 'Yardım')}</div>
          <h1>{T('How Sherlock Gym works', 'Sherlock Gym nasıl çalışır')}</h1>
          <p>{T('Observe. Reason. Verify. Every lab separates what you saw from what you concluded, puts a probability on the conclusion and checks it later.', 'Gözle. Akıl yürüt. Doğrula. Her laboratuvar gördüğünü vardığın sonuçtan ayırır, sonuca bir olasılık koyar ve sonra kontrol eder.')}</p>
        </div>
      </header>

      <h2>{T('Where things are', 'Neler nerede')}</h2>
      {GROUPS.map((g) => (
        <section class="help-g">
          <h3 class="sg-eyebrow">{T(g.label, { Workspace: 'Çalışma alanı', 'Training labs': 'Antrenman laboratuvarları', Knowledge: 'Bilgi', Development: 'Gelişim', System: 'Sistem' }[g.label] || trText(g.label) || g.label)}</h3>
          <ul class="help-list">
            {g.items.map((it) => (
              <li><button class="linkish" onClick={() => go('/' + it.path)}><Icon name={it.icon} size={18} /><b>{T(it.label, TR_LABEL[it.label] || trText(it.label) || it.label)}</b></button><span>{T(it.desc, TR_DESC[it.id] || trText(it.desc) || it.desc)}</span></li>
            ))}
          </ul>
        </section>
      ))}

      <h2>{T('A good daily rhythm', 'İyi bir günlük düzen')}</h2>
      <ol class="help-ol">
        <li>{T('Command Center → start the first unfinished core task (about 20 minutes).', 'Komuta Merkezi → ilk bitmemiş çekirdek görevi başlat (yaklaşık 20 dakika).')}</li>
        <li>{T('Review due cards and clips in Human Behaviour (5–10 minutes).', 'İnsan Davranışı’nda vadesi gelen kartları ve klipleri tekrar et (5–10 dakika).')}</li>
        <li>{T('During the day: field notes (Ctrl N) and one or two predictions (Ctrl P).', 'Gün içinde: saha notları (Ctrl N) ve bir iki tahmin (Ctrl P).')}</li>
        <li>{T('Evening: resolve what you can, then one line in the journal.', 'Akşam: sonuçlandırabildiğini sonuçlandır, sonra günlüğe bir satır.')}</li>
      </ol>

      <h2>{T('What works offline', 'Neler çevrimdışı çalışır')}</h2>
      <div class="help-cols">
        <div>
          <h3><span class="sg-badge ok">{T('Offline', 'Çevrimdışı')}</span></h3>
          <ul>
            <li>{T('All 23 games, Bayes lab, predictions and calibration', '23 oyunun hepsi, Bayes laboratuvarı, tahminler ve kalibrasyon')}</li>
            <li>{T('Book cards, tests, mistake review, notes, journal, logs', 'Kitap kartları, testler, hata tekrarı, notlar, günlük, kayıtlar')}</li>
            <li>{T('Paintings once downloaded (Settings → Offline content)', 'İndirildikten sonra tablolar (Ayarlar → Çevrimdışı içerik)')}</li>
            <li>{T('Video sections you saved to the device (Clip library)', 'Cihaza kaydettiğin video bölümleri (Klip arşivi)')}</li>
          </ul>
        </div>
        <div>
          <h3><span class="sg-badge warn">{T('Needs internet', 'İnternet ister')}</span></h3>
          <ul>
            <li>{T('Videos and photos you have not saved', 'Kaydetmediğin videolar ve fotoğraflar')}</li>
            <li>{T('First load of each painting', 'Her tablonun ilk yüklenmesi')}</li>
            <li>{T('AI features: mentor, AI reading, ask the books, AI question lab, language tool — these also need your Claude API key', 'AI özellikleri: mentor, AI okuma, kitaplara sor, AI soru laboratuvarı, dil aracı; bunlar ayrıca Claude API anahtarı ister')}</li>
          </ul>
        </div>
      </div>

      <h2>{T('Your data', 'Verilerin')}</h2>
      <ul>
        <li>{T('Everything is stored on this device; nothing is uploaded unless you use an AI feature (then only the text and frames shown before sending go to Anthropic).', 'Her şey bu cihazda saklanır; bir AI özelliği kullanmadıkça hiçbir şey yüklenmez (kullanırsan yalnızca göndermeden önce gösterilen metin ve kareler Anthropic’e gider).')}</li>
        <li>{T('Backups (Settings → Data & backup) contain all training records and page notes. They never contain your API key or your photo-board photos.', 'Yedekler (Ayarlar → Veri ve yedek) tüm antrenman kayıtlarını ve sayfa notlarını içerir. API anahtarını ve fotoğraf panosundaki fotoğrafları asla içermez.')}</li>
        <li>{T('Updates migrate data with an automatic snapshot first; you can roll back from Settings.', 'Güncellemeler veriyi önce otomatik anlık kopya alarak taşır; Ayarlar’dan geri dönebilirsin.')}</li>
      </ul>

      <h2>{T('Scientific stance', 'Bilimsel tutum')}</h2>
      <p>{T('Body-language cards summarise what the books claim. A single cue never proves deception, attraction, danger or a hidden intention; eye direction is not a lie detector. Ranks and XP measure practice, not intelligence.', 'Beden dili kartları kitapların iddialarını özetler. Tek bir işaret yalanı, ilgiyi, tehlikeyi ya da saklı bir niyeti asla kanıtlamaz; göz yönü yalan dedektörü değildir. Rütbe ve XP pratiği ölçer, zekâyı değil.')}</p>

      <div class="row" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '20px 0 40px' }}>
        <button class="btn" onClick={() => go('/guide')}>{T('Why it works — sources', 'Neden işe yarar — kaynaklar')}</button>
        <button class="btn" onClick={() => go('/settings/keys')}><Icon name="keyboard" size={16} /> {T('Keyboard shortcuts', 'Klavye kısayolları')}</button>
        <button class="btn ghost" onClick={() => update((s) => { s.settings.onboarded = false; s.settings.onboardForce = true; })}>{T('Show the introduction again', 'Tanıtımı yeniden göster')}</button>
      </div>
      <p class="muted small">Sherlock Gym {__APP_VERSION__}</p>
    </div>
  );
}

export const TR_LABEL = {
  'Command Center': 'Komuta Merkezi', 'Daily Training': 'Günlük Antrenman', 'Field Notebook': 'Saha Defteri', Journal: 'Günlük', Logs: 'Kayıtlar',
  'Observation Gym': 'Gözlem Salonu', 'Art Observation Studio': 'Sanat Eseri Gözlem Atölyesi', 'Human Behaviour': 'İnsan Davranışı', 'Sherlock Cases': 'Sherlock Vakaları',
  'Bayesian Reasoning': 'Bayesçi Akıl Yürütme', 'Predictions & Calibration': 'Tahmin ve Kalibrasyon', Library: 'Kütüphane', 'AI Coach': 'AI Koç',
  Progress: 'İlerleme', Analytics: 'Analitik', 'Skill Tree': 'Yetenek Ağacı', Rewards: 'Ödüller', Settings: 'Ayarlar', 'Keyboard Shortcuts': 'Klavye Kısayolları', Help: 'Yardım',
};
export const TR_DESC = {
  cc: 'Bugünün öncelikleri, tekrarlar ve ilerleme', train: 'Antrenman planı, haftalık program ve tatbikatlar', field: 'Gerçek hayat gözlemleri, olgu ve izlenim ayrı',
  journal: 'Akşam değerlendirmeleri ve dersler', logs: 'Kaydettiğin her şey, aranabilir', gym: 'Dikkat, hız, hafıza ve muhakeme için 23 oyun',
  art: 'Yedi aşamalı tablo gözlem oturumları', people: 'Kartlar, canlı okuma, bakış, Ekman yüzleri', cases: '12 vaka: kanıt, hipotez, rapor',
  bayes: 'Önsel, olabilirlik oranı, güncelleme', calib: 'Tahminler, sonuçlandırma, Brier skoru', library: 'Kitaplar, klip arşivi, fotoğraf albümü ve panosu',
  ai: 'Mentor modları, AI okuma, kitaplara sor', progress: 'Rütbe, XP, Brier, kişisel rekorlar', analytics: 'Zaman içindeki eğilimler, hata türleri',
  tree: 'Beceri başına ustalık ve ölçütler', rewards: 'Rozetler, günlük görevler', settings: 'Görünüm, AI, veri ve yedek', keys: 'Kısayolları gör ve değiştir', help: 'Sherlock Gym nasıl çalışır',
};
