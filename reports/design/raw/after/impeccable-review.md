# Impeccable son inceleme

## Audit

| Öncelik | Başlangıçta doğrulanan sorun | Son kontrol |
| --- | --- | --- |
| P1 | Çalışma alanı ve gömülü editörde odak ve kontrast | Açık ve koyu temada sayfalar, açık diyaloglar, çalışma alanı durumları ve gömülü editörler WCAG 2.2 AA etiketleriyle tarandı. Konsol, Help, Shortcuts, galeri, kaydetme, paylaşma ve PNG diyaloglarında klavye akışları denendi. |
| P1 | Bir örnek yüklenince önceki taslağın görünür kurtarma yolu kayboluyordu | Örnek yüklendi. Restore code ile önceki metin yeniden editöre geldi ve çalıştırılabildi. |
| P1 | Konsol sonucu yalnızca görsel değişiklik olarak görünüyordu | Bekleme, başarı ve hata durumları canlı bildirimde. Çıktısız başarılı çalışma ve Clear eylemi ayrı doğrulandı. |
| P1 | Help kısa ekranda kırpılıyordu ve Escape ile kapanmıyordu | 375×400 px'te yardım içeriği ve kapatma erişilebilir. Escape odağı Help düğmesine döndürüyor. |

Doğrulanmış P0 ve P1 sonucu 0. Kaynak taraması da 0 işaret döndürdü. Canlı taramadaki 455 işaretten 383'ü satır uzunluğu tahmini. Açıklama metninde `70ch` üst genişliği kullanılıyor. Orantılı yazı kullanıldığından bazı gerçek satırlar 80 karakteri aşıyor. Kod satırları ve düzenleyici kasıtlı olarak kaydırılabiliyor. Okuma alanı değerlendirmesinde bu tolerans P2/P3 seviyesinde kabul edildi.

Kalan 41 taşma uyarısı, üç sıkışık dolgu uyarısı, 17 renk paleti tahmini, bir font işareti ve 10 noktalama önerisi doğrulanmış erişim engeli oluşturmadı. Dolgu uyarılarından biri önizleme çekmecesinin dış sınırını ölçüyor. Metin iç satırın padding'iyle kenardan ayrılıyor. Renk ve font işaretleri üründeki seçilebilir sözdizimi paletleri ve ortak Geist ailesiyle ilişkili. Metin düzeninde ürünün mevcut dili korundu. Dar konsolda gerçek kırpılma ayrı yeniden üretildi, düzeltildi ve on görünümde tıklama testiyle doğrulandı. [Canlı dedektör](impeccable-pages.json) · [Klavye ve dar panel](narrow-embed-and-diagnostics.json)

## Critique

- İlk kullanımda JS ve TS'nin çalıştırma yolu, Web ve React'in başlatıcı yolu görünür. İlk çalışma tek eylemle başlıyor ve Edge senaryolarında ürünün bir sonraki eylemi gösterdiği kontrol edildi. Nielsen ilkeleri · Sistem durumunun görünürlüğü ve hatırlama yerine tanıma.
- Kayıt filtresi, açık örnek, taslak ve mod arasında gidip gelmek daha az bağlam kaybettiriyor. Silme, örnek yükleme, geçersiz yedek ve pano reddi için geri dönüş veya devam eylemi denendi. Nielsen ilkeleri · Kontrol ve özgürlük, hata önleme ve hatayı giderme.
- Konsol sayacı, çalışan örnekler, mod bağlantıları, kontrol adları ve gezinme aynı düzeni takip ediyor. Editörde işe yarayan önceki kısayollar ve bölünmüş görünüm kullanılıyor. Nielsen ilkeleri · Tutarlılık ve verimli kullanım.
- Kod tamamlama listesinde aynı işlemi yapan seçenekler ayıklandı. `console.dir` bir kez görünüyor, derleyicinin sunduğu ek `dirxml` seçeneği kullanılabiliyor. Ok tuşları, Escape ve seçili önerinin kontrastı tekrar kontrol edildi. Nielsen ilkeleri · Estetik sadelik ve verimlilik.
