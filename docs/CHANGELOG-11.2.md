# Sherlock Gym 11.2 — Değişiklik günlüğü

Sürüm kodu 48 · önceki sürüm 11.1 · paket adı, imza ve veri anahtarı (`bell-method-v1`) aynı. Mevcut hiçbir alıştırma, soru, resim, ayar ya da ilerleme kaydı kaldırılmadı; yeni veriler `obs` anahtarı altında eklendi.

## Yeni: Gözlem Laboratuvarı (`#/obs`)
- **Sonsuz gözlem motoru.** Alıştırmalar bir tohumdan (seed) üretilir; her nesnenin kimliği, türü, rengi, konumu, boyutu, yönü ve görünen özellikleri bir kayıtta (manifest) tutulur. Sorular ve cevaplar bu kayıttan hesaplanır; resimde çizilmeyen hiçbir şey sorulmaz. Tohum sayacı yalnızca ileri gider, yani yeni alıştırma daha önce görülmemiş olur.
- **4 sahne türü (SVG, her yakınlaştırmada keskin):** kitaplık ve duvar, yukarıdan masa, sokak cephesi, açık ofis.
- **6 tablo türü (gerçek HTML tablo):** döviz kotasyonları, emir defteri, tren tarifesi, depo envanteri, çeyreklik gelir tablosu, işlem defteri. Finansal tablolar simüle veridir.
- **Modlar.** Sahne: gözle-sonra-hatırla, bakarak cevapla, değişiklikleri bul (A/B). Tablo: gözle-sonra-hatırla, bakarak cevapla, eksik bilgi (kuraldan hesapla), değişen hücreler, satırı yeniden kur. Seviye 13'ten itibaren (ya da istenirse her zaman) gözlem ile hatırlama arasına aritmetik bir "araya giren görev" girer.
- **Soru aileleri:** sayma, renk, konum, göreli konum, yön, sıra (sıralama), sayı ve saat okuma, olmayan nesne, tanıma, arka plan, değişiklik bulma (resme dokunarak), hücre/satır hatırlama, en yüksek/en düşük, hesap (makas, süre, değer, marj, toplam), eksik değer, satır yeniden kurma. Tipler: çoktan seçmeli, sayı girişi, saat girişi, sıralama, resme/hücreye dokunma.
- **20 gerçek zorluk seviyesi:** nesne sayısı (6→36), tablo satırı (4→16), soru sayısı (4→10), varsayılan gözlem süresi (60→10 sn), benzer renk ve isimler (9+), küçük nesneler (5+), değişiklik sayısı ve incelik, ondalık hassasiyeti, çok adımlı hesaplar, araya giren görev. Uyarlanan seviye: %85 ve üstü bir seviye yukarı, %50 altı bir seviye aşağı.
- **Otomatik tam çözüm ekranı.** Son sorudan sonra kendiliğinden açılır: resim/tablo yeniden görünür, her soru için senin cevabın, doğru cevap, açıklama; kaçırılan ayrıntılar resimde işaretli (yeşil doğru, turuncu kaçırılan, sarı odak). **Nerede olduğunu göster** ilgili bölgeye yumuşakça yakınlaşır; tablolarda hücreye kaydırıp vurgular. Değişiklik alıştırmalarında A/B geçişi yakınlaştırmayı korur.
- **Sıradaki alıştırma.** Üç seçenek: otomatik devam (ayarlanabilir bekleme, ekrana dokununca durur), elle devam, tüm cevapları oturum sonunda incele. Ana menüye dönmek gerekmez.
- **Geri bildirim:** sonda tam inceleme ya da her sorudan sonra; **sınav modu** cevapları sona kadar gizler ve duraklatmayı kapatır.
- **Süreler:** gözlem 5/10/15/30/45/60/90/120/180 sn ya da sınırsız; ayrı cevap süresi sınırı; duraklatma (resmi gizler). Süre ancak materyal ekrana geldikten sonra başlar.
- **Hata defteri** (`#/obs/mistakes`): her yanlış cevap alıştırmasıyla saklanır (birebir yeniden kurulabilir), kategori (sayım, renk, konum, yön, sıra, sayı, hesap, kaçırılan nesne, kaçırılan değişiklik), süre ve tekrar sayısı; seçilen hatalardan tekrar oturumu.
- **Analitik** (`#/obs/stats`): soru türüne, materyale, moda, seviyeye ve kullanılan gözlem süresine göre doğruluk; ilk kez görülen ve tekrar edilen alıştırmalar ayrı.
- **AI gözlem hocası** (API anahtarı varsa): "Bu cevabı açıkla", "Hatamı açıkla", gözlem yöntemi, hafıza tekniği, başka yorumlar. Modele soru, doğrulanmış cevap, senin cevabın ve kanıt verisi gider; resim gitmez ve bu ekranda açıkça yazılır.
- **Masaüstü düzeni:** solda büyük görüntü, sağda boyutlandırılabilir ve kapatılabilir soru paneli; panel kapanınca görüntü tüm genişliği alır. **Telefon/Z Fold:** görüntü üstte tam genişlik, sorular altta, büyük cevap düğmeleri. Katlama/açma, sayfadan çıkıp dönme ve dil değişimi alıştırmayı, zamanlayıcıyı, seçili cevabı ve yakınlaştırmayı sıfırlamaz.
- **İki dil:** arayüz ve alıştırma dili ayrı seçilebilir; kanıt koordinatları dilden bağımsızdır.

## Yeni görüntüleyici (Inspector)
- İmlecin ya da iki parmağın ortasına doğru yakınlaştırma, sürükleyerek kaydırma, çift tık/çift dokunuş, düğmeler, hazır düzeyler (Sığdır, %50–%400), **1:1 (%100)**, ekrana sığdır, tam ekran, klavye (+ − 0 1 F ok tuşları), mini harita ve görünen bölge göstergesi.
- **Müze tabloları** (tatbikat ekranındaki tabloya dokununca açılan tam ekran görünüm): önce önizleme, yakınlaşınca Commons'tan 3840 piksel genişliğe kadar yüksek çözünürlüklü dosya yüklenir (aynı anda tek bir yüksek çözünürlüklü görsel). %100'ün üstünde "kaynak pikseller büyütülüyor, ek ayrıntı yok" uyarısı çıkar; hiçbir görsel yapay olarak büyütülmez.
- Tablo görüntüleyicisi: yazı boyutu, genişliğe sığdır, tam ekran, yüksek kontrast, sabit başlık ve satır numarası, öğrenme modunda satır/sütun vurgusu.

## Diğer
- Bugün ekranındaki ekstralara Gözlem Laboratuvarı kutusu eklendi.
- Kenar çubuğu boyutlandırıcısı erişilebilir ayırıcıya (separator) çevrildi.

## Doğrulama
- `npm test` 51/51 — bunların 9'u yeni üreteç testleri: tohumdan birebir yeniden üretim, farklı tohumlarda farklı sahne, 4 sahne × 6 seviye × 60 tohumda her sorunun cevabının kayıttan doğrulanması ve kanıt nesnesinin görünür olması, raf nesnelerinin üst üste binmemesi, değişiklik listelerinin tutarlılığı, 6 tablo türünde cevapların satırlardan yeniden hesaplanması (gelir tablosu kimlikleri, alış < satış), eksik bilgi ve değişen hücre modları, puanlama kuralları.
- `tests/obs11.py` (yeni, 22 kontrol): oturum akışı, otomatik çözüm, göster, otomatik devam, katlama/açma ve dil değişiminde durumun korunması, oturum sonu incelemesi, hata defteri, analitik — 0 hata.
- `tests/e2e.py`, `tests/fold11.py`, `tests/e2e11.py`, `tests/routes11.py`: 0 hata. axe-core: 48 rota 0 ihlal (1440 px); Gözlem Laboratuvarı sayfaları 390 px'te Gece mavisi ve Fildişi'nde 0 ihlal.

## Bu sürümde yapılmayanlar (dürüst kapsam)
- Şartnamedeki içerik hedefleri (500 tablo, 500 iç mekân vb.) hazır varlık olarak eklenmedi. Gerçek eklenen: üretilen 4 sahne türü ve 6 tablo türü (seviye × tohum sayısı kadar varyasyon) ve 11.1'deki 21 müze tablosu. Yeni gerçek fotoğraf ya da müze tablosu eklenmedi; görselleri bu ortamdan açıp doğrulayamadığım için tablolara koordinatlı kanıt işaretli sorular yazılmadı.
- Tablolar için IIIF/derin yakınlaştırma (döşemeli) servis kullanılmadı; Commons'ın tek parça yüksek çözünürlüklü dosyası kullanılıyor.
- Sürükle-bırak sahne yeniden kurma, indirilebilir içerik paketleri ve AI ile özgün sahne üretimi yok.
