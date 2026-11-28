# Sherlock Gym 11.0-beta1 — Doğrulanmış sınırlamalar

Bu liste, 11.0'da bilerek yapılmayan ya da tam bitmeyen şeyleri ve nedenlerini açıkça yazar. Her madde test ya da inceleme ile doğrulandı.

1. **İngilizce modda kitap içeriği Türkçe.** Kartlar, test soruları, klip adları, vaka özetleri, kitap bölüm adları ve Ekman / Pandora / Bakış alıştırmalarının içindeki öğretici metinler Türkçe kitaplardan üretildiği için Türkçe kalıyor. Arayüzün kendisi (menüler, düğmeler, başlıklar, durumlar, 22 konunun adı) İngilizce modda İngilizce. Bakış laboratuvarının alıştırma ekranlarında ve Hughes Davranış Pusulası alanlarında hâlâ Türkçe arayüz metni var. Türkçe modda ekranda kalan İngilizce yalnızca özel adlar, tablo adları ve Roma rakamları (`tools/en_leftovers.py`).
2. **Tek dosya boyutu %24 büyüdü** (3,9 → 4,8 MB): KaTeX (~270 KB), Source Serif 4 ve IBM Plex Mono yazı tipleri ve KaTeX yazı tipleri. Uygulama tek dosya ve çevrimdışı çalıştığı için bunlar ayrı yüklenemiyor. Açılış 277 → 289 ms, sayfa geçişi medyanı 44 → 51 ms (hepsi 100 ms'nin altında).
3. **Windows sürümü bir PWA değil.** Uygulama Edge/Chrome'un uygulama penceresinde yerel dosyadan (`file://`) açılıyor; tarayıcılar yerel dosyalarda web uygulaması bildirimini (manifest) kullanmadığı için manifest eklenmedi. Kısayol simgesi yeni logoyla güncellendi.
4. **Android'de dışa aktarma dosya değil, pano.** Uygulama kabuğunda dosya kaydetme köprüsü yok; tahmin CSV/JSON'u ve şifreli yedek panoya kopyalanıyor (masaüstünde İndirilenler'e kaydediliyor).
5. **Videolar ve tablolar ilk kez internetten iniyor.** Çevrimdışı kullanım için bölümleri ya da klipleri önceden kaydetmek gerekiyor; kayıtlı olmayan klipte oynatıcı "Çevrimdışısın" durumunu gösteriyor.
6. **AI özellikleri kullanıcının kendi Claude API anahtarını istiyor** ve doğrudan tarayıcıdan Anthropic'e bağlanıyor. Anahtar cihazda düz metin olarak (tarayıcı deposunda) duruyor; yedeklere girmiyor ama cihaza erişen biri okuyabilir.
7. **Sanat atölyesi küçük görselleri**, tablolar bir kez açılıp önbelleğe alınana kadar boş simge olarak görünüyor (görseller Wikimedia Commons'tan geliyor).
8. **Erişilebilirlik denetimi otomatik.** axe-core ile 44 sayfa × 7 tema ve iki dar genişlikte ihlal yok; ancak gerçek ekran okuyucuyla (TalkBack, NVDA) elle test yapılmadı. Oyunların bir kısmı doğası gereği görsel/zamanlı ve ekran okuyucuyla oynanamaz.
9. **Fotoğraf panosundaki kendi fotoğrafların** metin yedeğine dahil değil (cihazda ayrı tutuluyor); önceki sürümdeki gibi.
10. **Android 13+ temalı simge** monokrom katmanla eklendi; APK yapısı androguard ile doğrulandı ama fiziksel bir Z Fold 8'de başlatıcı görünümü bu ortamda test edilemedi.
11. **Gerçek cihaz testi yok.** Katlama/açma davranışı 360 px ↔ 820 px ↔ 1440 px görüntü alanı değişimleriyle otomatik test edildi (`tests/fold11.py`); fiziksel cihazda denenmedi.
