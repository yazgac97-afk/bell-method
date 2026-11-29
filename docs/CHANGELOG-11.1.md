# Sherlock Gym 11.1 — Değişiklik günlüğü

Sürüm kodu 47 · önceki sürüm 11.0-beta1 · Android paket adı, imza anahtarı ve veri anahtarı (`bell-method-v1`) değişmedi; güncelleme mevcut kayıtların üzerine kurulur. Hiçbir özellik ya da veri kaldırılmadı.

## Günlük tablo programı yeniden merkezde
- Yeni açılış ekranı **Bugün** (`#/`): hafta ve gün, günün tablosu (büyük görsel, sanatçı · yıl · müze), tablo sorusu, **Tablo tatbikatına başla**, ilerleme halkası, dört günlük tatbikat (sıradaki vurgulu), günün ödevi ve özel görevi, haftanın yedi günü, isteğe bağlı ekstralar.
- Eski Komuta Merkezi **Genel bakış** adıyla `#/cc` adresinde, içeriği aynı.
- Tablo görseli artık kırpılmıyor (tamamı görünür).
- Tatbikat ekranlarının başlığında hafta da yazıyor ("Hafta 2 · Gün 1 · 15 dk").

## İki yeni hafta (14 tablo)
- **Hafta 2 · Sahneyi okumak:** Holbein *The Ambassadors*, Vermeer *The Milkmaid*, ter Borch *Gallant Conversation*, Caillebotte *Paris Street; Rainy Day*, Jan Steen *The Effects of Intemperance*, Manet *A Bar at the Folies-Bergère*, Velázquez *Las Meninas*.
- **Hafta 3 · Bağlam içinde insanlar:** Rembrandt *The Night Watch* ve *The Anatomy Lesson of Dr Nicolaes Tulp*, Renoir *Luncheon of the Boating Party*, Bruegel *Hunters in the Snow*, Degas *In a Café*, Seurat *A Sunday on La Grande Jatte — 1884*, Frith *The Derby Day*.
- Her gün: tablo sorusu, ödev, özel görev (odak kuralı / mekân incelemesi / baz çizgisi / hafta testi ve raporu) ve resmî müze sayfalarından özetlenmiş, bağlantılı müze notları. İki dilde.
- Yeni etiket **Nesneler**; "Space" etiketi ekranda "Surroundings / Mekân" olarak görünür (kayıtlı anahtar aynı).
- Hafta testleri (`post2`, `post3`) hafta raporunda 1. haftadaki ön testle karşılaştırılır; İstatistikler en son hafta testini gösterir.

## Program seninle ilerler
- Bugünün günü artık takvimden değil ilerlemenden gelir: en son çalıştığın günün ertesi (aynı gün başladıysan o gün). Kaçırılan gün atlanmaz; takvimin gerisindeysen Bugün ekranı bunu tek satırla söyler.
- Gün kayıtlarına iki ek alan eklendi: `at` (ilk çalışma tarihi) ve `doneOn` (dört tatbikatın bittiği tarih). Eski kayıtlar takvim tarihini kullanmaya devam eder.
- Yeni kayıtlar (insan kaydı, tahmin, tablo, akşam değerlendirmesi) günün gerçekten çalışıldığı tarihle kaydedilir; tahminlerin sonuçlanma tarihi buna göre hesaplanır.
- Seri, dört tatbikatın bittiği gerçek tarihlerden sayılır; takvimin gerisinde olsan da doğru çalışır.
- Haftalar ve günler: içinde bulunduğun hafta açık, diğerleri katlı; gösterilen tarih çalışılan tarihtir.
- Mantık `src/programme.js` içinde, birim testleriyle (`tests/programme.test.mjs`, 7 test).

## Sadeleştirme ve düzeltmeler
- Menü: Günlük grubu üç kalem (Bugün, Defter, Genel bakış ve ilerleme); telefonda alt menü Bugün · Laboratuvarlar · Defter · Kütüphane.
- Sayfa açıklama şeridi varsayılan olarak gizli (Ayarlar → "Sayfa açıklama satırı"); "Bu sayfa hakkında" paneli ve I tuşu her zaman çalışır.
- Son kullanılanlar grubu kapalı başlar.
- Alt menüde Defter kısa adının "Saha" görünmesi düzeltildi.
- Erişilebilirlik: Bugün ekranında iç içe etkileşimli öğe ve etiket/metin uyuşmazlığı giderildi (axe: 0 ihlal).

## Doğrulama
- `npm test` 42/42; `tests/e2e.py`, `tests/fold11.py`, `tests/e2e11.py`, `tests/routes11.py`: 0 hata (115 rota, 21 tablo).
- axe-core: 45 rota, 0 ihlal (Gece mavisi 1440 px); Bugün ve Haftalar 390 px ve Fildişi'nde 0 ihlal.
- Yeni metinlerin Türkçe karşılıkları otomatik denetlendi: eksik 0.
