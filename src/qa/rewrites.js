// Authored rewrites of book questions (10.0 audit). Keys are question ids from okuma_data.js.
// Fields override the original: q, scene, opts, a, why; plus wrong (index -> why that option is weaker,
// indices refer to the rewritten opts), err (index -> reasoning-error category), principle, mis
// (common misconception), remember, caution, follow { q, a }, difficulty.
// Rule: every statement stays inside what the source card says; caution notes only add the
// limits the books themselves state (context, clusters, baseline) — no new claims.
export const REWRITES = {
  // ---- safety pass: crossed arms / single cues are not proof ----
  'pease-q069': {
    q: 'Pease’e göre kol kavuşturmaya sıkılı yumruklar ve kenetli dişler eşlik ediyorsa kitap bu kümeyi nasıl yorumlar?',
    opts: ['Üşüdüğünün işareti olarak', 'Kararsızlık ve tereddüt olarak', 'Utangaçlık ve çekingenlik olarak', 'Savunmaya düşmanlığın da eklendiği bir küme olarak'],
    a: 3,
    why: 'Kitap bunu “güçlendirilmiş kol kavuşturma” diye anlatır: kavuşturulmuş kollara sıkılı yumruklar ve kenetli dişler eklenince savunmaya düşmanlık da eklenmiş sayılır.',
    wrong: { 0: 'Kitaba göre üşüyen kişi ellerini koltuk altlarına sokup kendine sarılır; sıkılı yumruk ve kenetli dişler üşümeyi değil gerginliği anlatır.', 1: 'Kitap bu kümeyi kararsızlıkla açıklamaz; sıkılı yumruk ve kenetli dişler daha güçlü bir olumsuzluk bildirir.', 2: 'Kitapta güvensizlik daha örtük işaretlerle, ör. kısmi kol engeliyle anlatılır; kenetli dişler buna uymaz.' },
    err: { 0: 'context', 1: 'confusion', 2: 'confusion' },
    caution: 'Kitap yine de tek bir hareketten değil kümeden ve bağlamdan okumayı söyler; bu yorum bir olasılıktır, kanıt değildir.',
    remember: 'Kollar + yumruk + kenetli diş = kitaba göre savunma ve düşmanlık kümesi; bağlamı kontrol et.',
  },
  'etkili-q037': {
    q: 'Etkili Beden Dili’ne göre kol kavuşturmaya sıkılı yumruk eşlik ettiğinde kümeye hangi anlam eklenir?',
    opts: ['Düşmanlık', 'Utangaçlık', 'Üşüme', 'Özgüven'],
    a: 0,
    wrong: { 1: 'Kitapta güvensizlik kısmi ya da gizli kol bariyerleriyle anlatılır; sıkılı yumruk bunlardan biri değil.', 2: 'Kitaba göre üşüyen kişi ellerini koltuk altına sokar; yumruk sıkmayı üşüme açıklamaz.', 3: 'Kitapta özgüven, başparmakların yukarıda göründüğü kol kavuşturmayla anlatılır; yumrukla değil.' },
    err: { 1: 'confusion', 2: 'context', 3: 'confusion' },
    caution: 'Kitap bu kümeyi düşmanlık işareti sayar; yine de bir olasılıktır ve bağlamla birlikte okunmalıdır.',
  },
  'etkili-s008': {
    why: 'Kitaba göre kollar kavuşturulmuş kaldıkça olumsuz tutum sürme eğilimindedir; yumruk sıkma bunu güçlendirir. Önerilen çözüm konuşmayı sürdürmek değil, durup nedeni anlamaya çalışmaktır.',
    wrong: { 0: 'Kitaba göre yumruk sıkılı kol kavuşturma varken “evet” istemek sorun çıkarır; önce engeli anlamak gerekir.', 1: 'Kol kavuşturmayı karşılık olarak kopyalamak kitabın bariyeri kırma yolları arasında yok.', 3: 'Fiyat indirmek kitabın önerdiği yollar arasında yok; nedeni bilmeden verilen taviz yanlış sorunu çözebilir.' },
    err: { 0: 'context', 1: 'misread', 3: 'certainty' },
    caution: 'Kollar soğuk, rahatlık ya da alışkanlık yüzünden de kavuşturulabilir; “ne düşünüyorsunuz?” diye sormak bunu da açığa çıkarır.',
  },
  'etkili-s050': {
    why: 'Kitap bu tabloyu beş sinyalli bir küme olarak okur: eğik baş (kınama), aşağı çekilmiş kaşlar (öfke), yan bakış, kavuşturulmuş kollar ve aşağı dönük ağız kenarları birlikte kınama ve öfkeyi düşündürür.',
    wrong: { 1: 'Kitapta ilgi, kalkık kaş ve gülümsemeyle atılan yan bakışla anlatılır; burada kaşlar çatık, ağız kenarları aşağıda.', 2: 'Bu kümede utangaçlığa işaret eden bir öğe yok; çatık kaş ve aşağı dönük ağız kenarları olumsuz bir değerlendirmeyi gösterir.', 3: 'Şaşkınlıkta kaşlar kalkar; burada kaşlar aşağı çekilmiş.' },
    err: { 1: 'confusion', 2: 'confusion', 3: 'confusion' },
    caution: 'Kitabın yorumu kümeye dayanır; tek başına kol kavuşturma ya da yan bakış bu sonucu vermez.',
  },
  'pease-s021': {
    why: 'Kitaba göre konuşurken eli yüze götürme olumsuz bir düşünceye işaret edebilir; ne olduğunu bağlam belirler. Kitaptaki örnekte doğru hamle konuyu araştırmak ve referansları kontrol etmekti; sonucu doğrulayan da bu kontrol oldu.',
    wrong: { 1: 'Kitap tek bir el-yüz hareketinden yalana hükmetmez; “kesinlikle” burada fazla bir iddia.', 2: 'Bu yorum gözlenen el-yüz hareketlerini ve kapalı kolları hiç hesaba katmıyor.', 3: 'Kaşıntı mümkün ama kitap, soru anına denk gelen bu kümeyi araştırmaya değer bulur.' },
    err: { 1: 'certainty', 2: 'context', 3: 'overgeneralization' },
    caution: 'Davranış kanıt değildir; doğrulama (referans, ek soru) gerekir.',
    remember: 'Gözlem → olasılık → doğrulama. Asla “kesin yalan” değil.',
  },
};
