# Sherlock Gym 11.5 – 11.7 — takip dosyası

Referans: 11.4 tanıtım paketi (`SherlockGym-11.4-Tanitim.zip`, 64 ekran görüntüsü).
Paket kimliği `com.erayyazgac.sherlockgym` korunuyor. 11.4'ün sürüm kodu 50'ydi, 11.5'in sürüm kodu 51.
Veri klasörü `%LOCALAPPDATA%\BellMethod` aynı kaldı. Eski `com.erayyazgac.bellmethod` yedeklerini içe aktarma yolu değişmedi.

**Test sonucu sütunu:** Burada yalnızca gerçekten çalıştırılmış testler yazılıdır. Hiçbiri fiziksel bir cihazda yapılmadı; hepsi Chromium üzerinde Playwright ile yapılan ekran simülasyonudur.

| Kısaltma | Ne yapar |
|---|---|
| `routes11` | Her rota hatasız açılıyor ve içerik gösteriyor |
| `a11y` | `tools/a11y11.py` erişilebilirlik taraması (390 ve 1440 px, koyu ve açık temalar) |
| `kabul` | `tests/accept115.py`: emir defteri akışı ve komut paleti, yalnızca klavyeyle; telefonda 390↔820 katlama, Windows'ta 1440×900 |
| `birim` | `npm test` (62 test) |

## 1. İçerik envanteri

Tüm sayılar `node tools/inventory.mjs` ile gerçek veriden sayıldı; kırık bağlantı yok. Arayüzde sabit yazılmış sayı kullanılmıyor.

| Koleksiyon | Sayı | Kaynak |
|---|---|---|
| Program | 5 hafta, 35 gün, 35 tablo | `src/modules` |
| Testler | 6 (1. gün ön test; 1–5. haftaların 7. günü son test) | `src/modules` |
| Sanat stüdyosu eserleri | 35 | `src/modules` |
| Gözlem Laboratuvarı | 4 sahne türü, 6 tablo türü, 52 soru şablonu | `src/obs` |
| Gözlem Salonu | 7 aile, 23 oyun | `src/screens/Gym.jsx` |
| Sherlock vakaları | 12 | `src/lab.js` |
| Bayes dersleri | 6 | `src/screens/Bayes.jsx` |
| Konular | 22 | `src/okuma.js` |
| Kartlar | 2197 (pease 362, etkili 283, 6mx 506, nlp 10, pb 215, ekman 821) | `src/okuma_data.js` |
| Sorular | 1203 (918 test + 285 senaryo) | `src/okuma_data.js` |
| Klipler | 757; 1281 klip→kart bağlantısı; klipli kart 933; bakış 85; NLP 13 | `src/videos*.js` |

## 2. Ekranlar

Bu sürümde konumu değişen ekran yok; yalnızca içerik ve davranış değişti. "Yeni konum" sütununda "—" aynı rota demektir.

| Ekran | İşlev | Rota | Veri bağımlılığı | Yeni konum | Test sonucu |
|---|---|---|---|---|---|
| Bugün | Günün planı. **11.5:** tek baskın Başla/Devam et düğmesi ve 5 dakikalık kısa oturumlar | `#/` | program, `paintings`, `days`, gözlem oturumu (sessionStorage) | — | routes11 ✓ · a11y ✓ · kabul ✓ (390×860'ta düğmenin alt kenarı 337 px, 1440×900'de 305 px) |
| Haftalar ve günler | 35 gün | `#/week` | program | — | routes11 ✓ |
| Antrenman planı | Günün görev listesi | `#/train` | program, `days` | — | routes11 ✓ |
| Neden işe yarar | Yöntem rehberi | `#/guide` | statik | — | routes11 ✓ |
| Saha defteri | Olgu ve izlenim kayıtları | `#/field` | `field` | — | routes11 ✓ |
| Günlük | İstihbarat günlüğü. **11.5:** Aa→ düğmesi artık "Kaydı kaydet" üzerine binmiyor | `#/journal` | `journal` | — | routes11 ✓ · kaplama taraması ✓ |
| Kayıtlar | Kayıt arşivi | `#/logs` | tüm kayıtlar | — | routes11 ✓ |
| Gözlem Salonu | 23 oyun | `#/gym`, `#/gym/<oyun>` | `gym` | — | routes11 ✓ (23 oyunun hepsi) |
| Gözlem Lab. — merkez | Sahne ve tablo seçimi | `#/obs` | `obs.settings` | — | routes11 ✓ · obs11 ✓ |
| Gözlem Lab. — oturum | Gözlem → soru → inceleme. **11.5:** cevaba göre açıklama, ince işaret, "Aynı beceriyi çalış", "İlk soruyu incele", "Bilmiyorum", çift gönderim koruması, 1–4 tuşları, Enter, özet ekranı | `#/obs/run` | `obs.history`, `obs.mistakes`, `obs.seen`, `obs.seed`, sessionStorage `obs-session-v1` | — | kabul ✓ (telefon + Windows) · obs11 ✓ · fold11 ✓ |
| Gözlem Lab. — analitik | Skorlar | `#/obs/stats` | `obs.history` | — | routes11 ✓ |
| Gözlem Lab. — hata defteri | Yanlışlarım | `#/obs/mistakes` | `obs.mistakes` | — | routes11 ✓ |
| Sanat Eseri Gözlem Atölyesi | 35 tablo | `#/studio` | `studio` | — | routes11 ✓ |
| İnsan Davranışı — kartlar ve testler | Kitap kartları | `#/okuma` | kartlar, `okuma` | — | routes11 ✓ (22 konu) |
| Canlı okuma | Klip testleri | `#/lab/test` | klipler | — | routes11 ✓ |
| Sahne | Sahne okuma | `#/scene` | sahneler | — | routes11 ✓ |
| Akıllı tekrar | Vadesi gelen klipler | `#/lab/review` | `lab` | — | routes11 ✓ |
| Hata tekrarı | Kart hataları | `#/review` | `okuma` | — | routes11 ✓ |
| Bakış laboratuvarı | 85 bakış klibi | `#/bakis` | klipler | — | routes11 ✓ |
| Ekman yüzleri | 821 kart | `#/ekman` | kartlar | — | routes11 ✓ |
| Göz hareketi iddiaları | NLP | `#/nlp` | kartlar, 13 klip | — | routes11 ✓ |
| Sherlock vakaları | 12 vaka | `#/lab/cases`, `#/lab/case/<id>` | `caseNotes` | — | routes11 ✓ (12/12) · e2e11 ✓ |
| Bayes — dersler | 6 ders | `#/bayes` | statik | — | routes11 ✓ · e2e11 ✓ |
| Bayes — alıştırma | Sınırsız soru | `#/bayes/practice` | tohumlu üretici | — | routes11 ✓ |
| Bayes — ardışık güncelleme | Vaka | `#/bayes/sequence` | statik | — | routes11 ✓ · e2e11 ✓ |
| Bayes — ilişkili kanıt | Ortak kaynak ve bağımsız kanıt karşılaştırması. **11.5:** hesap `combineLR` ile yapılıyor | `#/bayes/correlated` | statik | — | routes11 ✓ · birim ✓ (30,77 % / 30,77 % / 87,67 %) |
| Tahmin kuyruğu | Vadesi gelen ve açık tahminler. **11.5:** tarihler dile göre yazılıyor | `#/calib` | `predictions` | — | routes11 ✓ · e2e11 ✓ |
| Yeni tahmin | Tahmin formu. **11.5:** tarih alanının yanında Türkçe tarih okuması | `#/calib/new` | `predictions` | — | routes11 ✓ · e2e11 ✓ |
| Kalibrasyon | Brier skoru, güvenilirlik diyagramı | `#/calib/stats` | `predictions` | — | routes11 ✓ · birim ✓ (Brier 0,04 / 0,64) |
| AI koç | Mentor modları | `#/mentor` | API anahtarı | — | routes11 ✓ · e2e11 ✓ (sahte API ile) |
| AI okuma | | `#/ai` | API anahtarı | — | routes11 ✓ |
| Kitaplara sor | | `#/sor` | kartlar, API anahtarı | — | routes11 ✓ |
| Kütüphane — Pease | | `#/pease` | kartlar | — | routes11 ✓ · e2e11 ✓ |
| Kütüphane — Etkili Beden Dili | | `#/etkili` | kartlar | — | routes11 ✓ |
| Kütüphane — 6MX | | `#/6mx` | kartlar | — | routes11 ✓ |
| Kütüphane — Pandora | | `#/pandora` | kartlar | — | routes11 ✓ |
| Klip arşivi | 757 klip | `#/videos` | klipler | — | routes11 ✓ · e2e11 ✓ |
| Fotoğraf albümü | | `#/photos` | fotoğraflar | — | routes11 ✓ · e2e11 ✓ |
| Fotoğraf panosu | | `#/board` | pano | — | routes11 ✓ |
| Genel bakış | | `#/cc` | tümü | — | routes11 ✓ |
| Dedektif dosyası | | `#/today` | tümü | — | routes11 ✓ |
| İstatistikler | | `#/stats` | tümü | — | routes11 ✓ |
| Analitik | | `#/analytics` | tümü | — | routes11 ✓ |
| Lab analitiği | **11.5:** "Akıllı tekrar" metni artık kesilmiyor; yüzde göstergesi "%75+" biçiminde | `#/lab/stats` | `lab` | — | routes11 ✓ |
| Beceri ağacı | | `#/lab/tree` | `lab` | — | routes11 ✓ |
| Kupalar | | `#/trophies` | tümü | — | routes11 ✓ |
| Ayarlar | | `#/settings` | `settings` | — | routes11 ✓ · a11y ✓ |
| Klavye kısayolları | | `#/settings/keys` | `settings.keymap` | — | routes11 ✓ |
| Yardım | **11.5:** Türkçe modda İngilizce kalan etiketler düzeltildi | `#/help` | `nav11` | — | routes11 ✓ · dil taraması ✓ |
| Komut paleti (Ctrl K) | **11.5:** "Emir defteri 5 dk", "Yanlışlarım" ve "Yeni tahmin" komutları eklendi; Türkçe karakter yazmadan da arama yapılabiliyor | her ekran | — | — | kabul ✓ ("emir defteri 5 dk", "yanlislarim", "yeni tahmin" aranınca ilk sonuç doğru; Enter ile çevrimdışı oturum başlıyor) |

## 3. Emir defteri referans akışı (3. bölüm)

| Adım | Durum | Kanıt |
|---|---|---|
| Bugün → "Emir defteri · 5 dk" | ✓ | kabul: Tab ile ulaşıldı; oturum seed 1002 ve 5 dakikalık bütçeyle başladı |
| Kısa SIM tablosu, gözlemden sonra kapanıyor | ✓ | kabul: tablo Türkçe sayı biçimiyle gösterildi (2.500 / 98,05 …) |
| Soru: "98,30 fiyatında kaç lot satışta bekliyordu?" | ✓ | kabul + birim |
| 1.200 cevabı; "6" yazınca kendiliğinden gönderilmiyor | ✓ | kabul: yazarken soru değişmedi; Enter'a basınca gönderildi |
| İnceleme: 98,30 ve 600 birlikte işaretli; 98,25 / 1.200 ince kesik çizgiyle işaretli | ✓ | kabul: `hl-miss` ve `hl-near` sınıfları; ekran okuyucu etiketi "senin cevabın buradaydı" |
| Açıklama tam olarak: "Doğru cevap 600 lot. 1.200 lot bir üst satırdaki 98,25 fiyatına aitti." | ✓ | kabul + birim |
| Diğer açıklamalar sorunun kendi verisinden çıkıyor; neden uydurulmuyor | ✓ | `src/obs/explain.js`. 6 tablo türü × 6 kip × 5 seviye × 39 seed üzerinde 101.828 cevap tarandı: hata, `undefined`, `NaN` veya `[object…]` yok. Tabloda olmayan bir sayı için açıklama yalnızca "tabloda hiçbir hücrede yoktu" diyor |
| "Aynı beceriyi çalış" → aynı zorlukta 3 yeni soru | ✓ | kabul: seed 1003/1004/1005, aynı şablon (`orderbook.cell.num.ask+asz`), seviye 3 |
| "İlk soruyu incele" → aynı tablo yeniden açılıyor | ✓ | kabul: hücre metinleri ilk tabloyla birebir aynı |
| İlk deneme, tekrar ve transfer ayrı kaydediliyor | ✓ | kabul: `att` alanı sırasıyla first, transfer ×3, replay. Seviyeyi yalnızca ilk deneme değiştirdi (3 → 2) |
| Telefonda katlama ve açma | ✓ simülasyon | kabul: gözlem ve egzersiz sırasında 390↔820 geçişinde oturum ve süre korundu |
| Windows'ta faresiz kullanım | ✓ simülasyon | kabul: 1440×900'de bütün akış yalnızca Tab ve Enter ile tamamlandı |

## 4. Klavye ve giriş kuralları

| Kural | Durum |
|---|---|
| Çoktan seçmeli sorularda 1–4 tuşları seçeneği seçer, Enter gönderir | ✓ Uygulamanın rakam kısayolları (ekran değiştirme) egzersiz sırasında devre dışı |
| Değişken uzunluklu cevap yalnızca Enter veya Gönder ile gönderilir | ✓ kabul |
| Çift gönderim koruması | ✓ 300 ms içindeki ikinci gönderim yok sayılıyor; basılı tutulan Enter da sayılmıyor (kabul) |
| boş / geçersiz / atlandı / bilmiyorum / süre doldu ayrı saklanıyor | ✓ `per[].state` alanı (kabul + birim) |

## 5. Veri ve şema

- Şema sürümü değişmedi. Eklenen alanların hepsi isteğe bağlı: `obs.history[].att`, `gv`, `per[].state`, `per[].tpl`, `per[].conf`, `obs.mistakes[].tpl`, `state`, `conf`, `att`.
- Eski kayıtlarda bu alanlar yok. Okuyan kod alan yoksa varsayılanı kullanıyor, bu yüzden geçiş (migration) gerekmedi.
- Bozuk yedeğin mevcut veriyi ezmemesini sağlayan mevcut koruma değişmedi; `migrate.test.mjs` testleri geçiyor.
- `obs.seen` anahtarları önceki 5 parçalı kimlik biçiminde kaldı. Beceri filtresi eklendiğinde ortaya çıkan 6. parça bu anahtara yazılmıyor.

## 6. 11.6'da tamamlananlar

| Madde | Durum | Kanıt |
|---|---|---|
| Vakalarda her kanıttan önce ve sonra 100 puanlık dağılım, kanıt etkisi tablosu, dağılımın sessizce değiştirilmemesi | ✓ | `tests/cases116.py` (telefon TR + Windows EN) |
| Hata defterinde ve analitikte kayıtlara dayalı tek beceri önerisi; sayıya dokununca dayandığı denemeler açılıyor; veri azsa öneri yapılmıyor | ✓ | `tests/advice116.test.mjs`, `tests/advice116.py` |
| İlk deneme, aynı soruyu tekrar ve aynı beceride yeni tablo başarısının ayrı ölçülmesi (analitik) | ✓ | obs11 + elle kontrol |
| Güvenilirlik diyagramında dilim başına n; dilime dokununca tahminlerin listelenmesi; az veri uyarısı; gruplama açıklaması | ✓ | e2e11 (ekran hatasız) |
| Anahtar yokken "Yerel açıklama" etiketi ve Ayarlar bağlantısı | ✓ | kabul (accept115) |
| 23 oyun × Kolay / Orta / Zor: aç, başlat, sonuca kadar oyna, "Tekrar oyna" ile yeniden başlat | ✓ 69/69 | `tests/games116.py`: rastgele cevap veren bot, hızlandırılmış saat. Puanlar oyuncu başarısını değil, akışın bittiğini gösterir |
| Oyun sırasında rakam tuşlarının ekran değiştirmesi (bulunan hata) | düzeltildi | Testte 1 ve 2 tuşları oyundan çıkarıyordu. Artık oyun ve alıştırma sırasında düz tuşlar oyuna ait |
| 360 px, %125 ve %150 ölçek: yana kayma ve kesilen düğme yok | ✓ 51 ekran × 5 koşul | `tests/layout116.py` |
| 20+ ardışık alıştırmada dinleyici, zamanlayıcı ve medya birikmesi yok | ✓ | `tests/leak116.py` (21 tur: dinleyici 38→38, zamanlayıcı 0→0) |
| Sayfa açıklamalarındaki sayıların içerikle tutarlılığı ("yedi tablo" düzeltildi, 35) | ✓ | `tests/pageinfo116.test.mjs` |

## 7. 11.7'de tamamlananlar

| Madde | Durum | Kanıt |
|---|---|---|
| Çevrimdışı medya: tablolar (35) ve klipler (757) için boyut, ilerleme, boş alan, duraklat/devam, indirme sonrası doğrulama, cihazdan kaldırma; kayıtlı tablolar ağ yokken gösteriliyor | ✓ | `tests/media117.py`. Ağ simüle edildi: bu ortamdan Wikimedia'ya ve klip sunucusuna erişilemiyor. Gerçek sunucuların CORS izni cihazda görülecek; izin vermeyen dosya "sunucuya ulaşılamadı veya izin vermedi" diye listelenir ve saklanmaz |
| AI koç alttan (telefon) / yandan (geniş ekran) panel: "Neyi kaçırdım?", "Karşı kanıt bul", "Bu adımı sadeleştir", "Aynı fikirde yeni örnek", "Seviyemi değerlendir"; Gözlem Lab., Sherlock vakaları, Bayes alıştırması, kalibrasyon, Gözlem Salonu sonuçları | ✓ | `tests/coach117.py` (API simüle edildi). İstek ekranın verisini, cevap anahtarını ve kuralları taşıyor. Anahtar yokken yalnızca yerel veriden cevaplanabilen işlemler açık ve "Yerel açıklama" etiketli. Esc ile kapanıyor, odak düğmeye dönüyor |
| Kitap testleri | Değişmedi | Bu ekranda kartlara dayalı "AI tutor" zaten var |
| Bugün: 5 / 10 / 20 / 30 / 45 / 60 dakikalık esnek plan; vadesi gelenler önce; hiçbir zaman seçilen süreyi aşmıyor; Bell günü ayrı | ✓ | `tests/plan117.py` |

## 8. Kalanlar

| Madde | Durum |
|---|---|
| İkili sorularda Y/N tuşları | Uygulamada evet/hayır biçiminde soru yok; çoktan seçmeli sorular 1–4 tuşlarıyla zaten cevaplanıyor |
| Fiziksel Galaxy Z Fold testi | **Denenmedi.** Yalnızca ekran simülasyonu yapıldı |
| Gerçek Windows bilgisayarda (Edge uygulama kipi) test | **Denenmedi.** Yalnızca Chromium simülasyonu yapıldı |
| Gerçek medya sunucularından indirme | **Denenmedi.** Bu ortamdan erişilemiyor; yalnızca simülasyonla test edildi |
