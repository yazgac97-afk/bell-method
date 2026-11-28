# Sherlock Gym 11.0-beta1 — Özellik koruma raporu

Amaç: 11.0 yeniden tasarımının hiçbir özelliği, içeriği ya da kaydı kaldırmadığını kanıtlamak. Her satırdaki "Nasıl doğrulandı" sütunu, bu sürümde çalıştırılan otomatik testi ya da ölçümü gösterir. Tüm testler 28 Kasım 2026 (11.0-beta1)'da `www/index.html` derlemesi üzerinde, internet bağlantısı olmadan çalıştırıldı.

## İçerik sayıları (kaynak koddan sayıldı)

| Öğe | 10.0-beta8 | 11.0-beta1 | Nasıl doğrulandı |
|---|---|---|---|
| Kitap kartı | 2.197 | 2.197 | `src/okuma.js` CARDS uzunluğu |
| Test sorusu + senaryo | 918 + 285 | 918 + 285 | QUIZ / SCEN uzunluğu |
| Konu | 22 | 22 | TOPICS; 22 konu sayfasının hepsi açıldı (`tests/routes11.py`) |
| Video klip | 757 | 757 | CLIPS uzunluğu; klip arşivi, fotoğraf albümü ve A/B testi |
| Salon oyunu | 23 | 23 | 23 oyunun hepsi açıldı (`tests/routes11.py`) |
| Vaka dosyası | 12 | 12 | 12 vakanın hepsi açıldı; vaka akışı ve not kaydı (`tests/e2e11.py`) |
| Sanat eseri | 7 | 7 | 7 tablonun oturum ekranı açıldı (`tests/routes11.py`) |
| Kitap modülü | Pease, Etkili, 6MX, Pandora, Ekman, NLP, Sor | aynı | sayfalar açıldı; kitap araması, yer imi, not (`tests/e2e11.py`) |
| Dokümante sayfa | 43 | 43 (+ Yardım) | 43 × 4 modda ekran görüntüsü, taşma 0, sayfa hatası 0 (`tools/shots11.py`) |

## Özellikler

| Özellik | Durum | Nasıl doğrulandı |
|---|---|---|
| Tüm eski adresler (`#/okuma/...`, `#/lab/...`, `#/logs/open`, `#/videos/ab/...`, `#/day/1` …) | Korundu | 114 adres açıldı, hata yok (`tests/routes11.py`) |
| Puanlama, XP, rütbe, rozet, görev, sandık | Değişmedi | `tests/e2e.py` (oyun skorları, XP, rozetler), birim testleri |
| Aralıklı tekrar (kartlar, klipler, yanlış cevaplar) | Değişmedi | `tests/e2e.py`; Komuta Merkezi bekleyen tekrarları aynı fonksiyonları kullanıyor |
| Bayes alıştırmaları ve üç yollu doğrulama | Korundu + görselleştirildi | `tests/bayes.test.mjs`, `tests/math11.test.mjs`, `tests/e2e11.py` |
| Tahmin, çözüm, Brier, Murphy ayrıştırması | Korundu + genişletildi | `tests/calib.test.mjs`, `tests/math11.test.mjs`, `tests/e2e11.py` |
| Video kontrolleri (hız, kare kare, kaydırma, baştan, A/B) | Korundu | `tests/e2e.py` (A/B), `tests/e2e11.py` |
| AI özellikleri (Mentor 5 mod, AI okuma, Kitaplara sor, AI soru laboratuvarı, Aa aracı) | Korundu + iyileştirildi | `tests/e2e.py` (Mentor, sahte API), `tests/e2e11.py` (anahtar biçimi, hata, yeniden dene, günlüğe kaydet) |
| Dil araçları (Aa: çeviri, sözlük, dil bilgisi, fiil çekimi) | Değişmedi | sayfa denetimi; anahtar artık ortak okunuyor |
| Çevrimdışı: tablo önbelleği, bölüm/klip kaydetme | Korundu + klip başına kayıt | oynatıcı durumları; `tests/fold11.py` |
| Yedek / geri yükleme / şema anlık kopyaları / geri alma | Korundu + şifreli yedek ve önizlemeli geri yükleme | `tests/migrate.test.mjs`, `tests/e2e.py` ("rollback restores the v1 data") |
| Klavye kısayolları ve yeniden atama | Korundu | `tests/e2e.py`; Ayarlar → Klavye |
| Favoriler / sabitlenen sayfalar | Korundu (`sg-nav-v1`) + sürükleyerek sıralama | kabuk testleri |
| Odak modu | Korundu | üst çubuk ve F tuşu |
| Katlama/açmada durum | Yeni test | `tests/fold11.py`: 14/14 |
| Türkçe/İngilizce | Korundu | `tools/en_leftovers.py` (Türkçe modda kalan İngilizce yalnızca özel adlar, tablo adları ve Roma rakamları) |

## Veri güvenliği
- Veri anahtarı `bell-method-v1` ve şema 2 değişmedi; 11.0 yalnızca **yeni ve isteğe bağlı** alanlar ekler (`settings.tone/accent/density/textScale/lineHeight/readWidth/uiFont/readFont/motion/difficulty/priorities/onboarded/nav.bottom/gamify.toasts`, `pagenotes`, `bookmarks`, `cardNotes`, `bookPos`, `caseNotes`, `vidFav`). Bilinmeyen alanlar korunur.
- Mevcut kullanıcılar ilk açılış rehberini görmez (otomatik "tamamlandı" sayılır); yalnızca hiç verisi olmayan kurulumlarda çıkar.
- API anahtarı yedeklere, dışa aktarmalara ve kayıtlara yazılmaz.
- Android imza sertifikası SHA-256 `c1a715e5…7b23` aynı: APK eski sürümün üzerine kurulur, veriler kalır.

## Ölçümler (10.0-beta8 → 11.0-beta1)

| Ölçüm | 10.0-beta8 | 11.0-beta1 |
|---|---|---|
| Tek dosya boyutu | 3.888 KB | 4.821 KB (KaTeX, yeni yazı tipleri, simgeler) |
| Açılış (medyan) | 277 ms | 289 ms |
| Sayfa geçişi (medyan / p90) | 44 / 91 ms | 51 / 90 ms |
| Klip arşivi DOM düğümü | 4.050 | 3.232 |
| Fotoğraf albümü DOM düğümü | 3.340 | 2.167 |
| Klip arşivi kaydırma | 61 fps | 61 fps |
| Arama yazma gecikmesi | 84 ms | 87 ms |
| JS yığını | 20 MB | 26 MB |
