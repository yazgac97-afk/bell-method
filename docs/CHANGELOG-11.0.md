# Sherlock Gym 11.0-alpha1 — Değişiklik günlüğü

Sürüm kodu 45 · önceki sürüm 10.0-beta8 · Android paket adı, imza anahtarı ve veri anahtarı (`bell-method-v1`) değişmedi; güncelleme mevcut kayıtların üzerine kurulur.

## Tasarım sistemi
- Anlamsal renk belirteçleri (`tools/tokens.py` → `src/ds11-tokens.css`), 7 tema (Obsidian varsayılan, Lacivert, Grafit, OLED, Fildişi, Yüksek kontrast açık/koyu) ve 6 vurgu rengi. Her tema/vurgu çifti WCAG AA kontrastına göre üretim sırasında doğrulanıyor (0 hata). Eski tema seçimleri yeni temalara eşleniyor.
- Yazı: Inter (arayüz), Source Serif 4 (okuma), IBM Plex Mono (sayı/kod); metin boyutu, satır aralığı, okuma genişliği ve yoğunluk ayarları.
- KaTeX ile formül dizgisi (yalnızca kullanılan yazı tipleriyle, woff2).
- Lucide simge ailesi tek `Icon` arayüzünün arkasında; emoji ve karakter simgeleri düğmelerden kaldırıldı.
- Yeni logo, simge seti ve kilitlenmiş kelime işaretleri (`brand/`); Android uyarlanabilir + temalı (monokrom) simge, Windows `.ico`, favicon ve açılış ekranı.

## Kabuk ve gezinme
- Gruplu, daraltılabilir, sürüklenerek boyutlanan sol menü; sabitlenenler (sürükle / Alt+↑↓), son kullanılanlar.
- Üst çubuk: geri/ileri, tekrarsız konum yolu, arama, sabitle, bağlam paneli, odak, tema, dil.
- Sağ bağlam paneli: sayfa bilgisi, 18 terimlik sözlük, sayfa notları, kısayollar.
- Her sayfada amaç / beceri / süre şeridi; 43 sayfanın tamamı için iki dilde açıklama.
- Telefonda yapılandırılabilir alt menü, Laboratuvarlar sayfası ve gruplu Menü; dörtten çok sekmede açılır liste.
- Katlama/açmada durum korunuyor (otomatik test: `tests/fold11.py`).
- Atlama bağlantısı, odak halkaları, ekran okuyucu etiketleri.

## Sayfalar
- **Komuta Merkezi**: günün planı, devam et, önerilen adım, bekleyen tekrarlar ve düzenlenebilir genel bakış kutuları.
- **Hafta planı**, **Saha defteri** (bağlam, gerçek/izlenim, arama, doğrulama), **Günlük** (odaklı yazı, taslak, ipuçları, arama, ay), **Kayıtlar** (zaman çizelgesi).
- **Gözlem Salonu**: 7 aile, oyun kartları, ızgara/liste, süzgeçler.
- **Sanat Atölyesi**: görselli galeri, oturum grafiği, ilk–son oturum karşılaştırması.
- **İnsan Davranışı**: gruplu ana sayfa, arama, kart tarayıcısı süzgeçleri ve kademeli yükleme.
- **Video oynatıcı**: yükleniyor / arabellek / çevrimdışı / hata + yeniden dene, klip başına çevrimdışı kayıt, klavye.
- **Vakalar**: üç panelli çalışma alanı, vaka notları, canlı rapor kontrolü.
- **Bayes**: KaTeX formüller, kaydırıcı + sayı girişi, olasılık ağacı, ardışık güncelleme grafiği, ilişkili kanıt karşılaştırması.
- **Tahminler**: durum sekmeleri, gecikme rozetleri, belirsizlik uyarısı, zaman içinde kalibrasyon, Murphy formülü, CSV/JSON dışa aktarma.
- **Kütüphane**: kitap içi arama, devam et, yer imleri ve kart notları; klip arşivinde arama ve favoriler; fotoğraf görüntüleyicide yakınlaştırma ve klavye.
- **AI Koç**: anahtar ve model ayarları tek yerde, bağlantı testi, gönderilenlerin açıklaması, iptal, yeniden dene, hata açıklamaları, kopyala, günlüğe kaydet.
- **Analitik**: zaman aralığı. **Ödül mesajları** ayarı.
- **Ayarlar** (yeni), **Yardım** (yeni), **İlk açılış rehberi** (yeni).

## Düzeltilen hatalar
- Bildirim (toast) kutusu sağa kayık açılıyordu (animasyon yatay ortalamayı eziyordu).
- `textarea` öğelerinin yer tutucu ve etiketleri Türkçeye çevrilmiyordu.
- Genel "{s} · {s}" kalıbı daha özel çevirileri engelliyordu (ör. rozet mesajları İngilizce kalıyordu).
- API anahtarı Aa aracında JSON biçiminde, diğer yerlerde düz saklanıyordu; bir yerden girilen anahtar diğer yerlerde çalışmıyordu. Artık iki biçim de okunuyor ve tek biçimde yazılıyor.
- Tablet genişliğinde sol menü şerit moduna geçmiyor ve daralt düğmesi menü öğelerinin altında kalıyordu.
- `lab/case/...` sayfaları yanlış bölümün sekmelerini gösteriyordu.
- Açık temalarda vaka dosyası etiketleri, canlı okuma başlığı ve yüksek kontrastta bölüm numaraları yetersiz kontrastlıydı.
- Klip hatası durumunda hata kutusu kontrollerin üstüne taşıyordu.

## Test ve ölçüm
- Birim testleri 26 → 35 (`tests/math11.test.mjs`: olasılık ağacı, oran biçimi, ardışık vakalar, ilişkili tanıklar, belirsizlik, Brier eğilimi, CSV).
- Yeni uçtan uca testler: `tests/fold11.py` (14 kontrol), `tests/e2e11.py` (28 kontrol); mevcut `tests/e2e.py` geçmeye devam ediyor.
- Erişilebilirlik denetimi `tools/a11y11.py` (axe-core yalnızca geliştirmede): 44 sayfa × 7 tema (1440 px), ayrıca 360 px ve 820 px — 0 ihlal.
- Ekran görüntüleri `tools/shots11.py`: 43 sayfa × 4 mod, taşma ve sayfa hatası 0.
