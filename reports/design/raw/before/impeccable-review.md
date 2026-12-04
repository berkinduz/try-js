# Impeccable başlangıç incelemesi

Hedef, `pre-design` etiketindeki TryJS çalışma alanı, içerik sayfaları ve embed'ler. İki ayrı inceleme, canlı yerel derlemeyi ayrı Chromium oturumlarında kullandı. Tasarım incelemesi dedektör sonuçlarını görmedi. Teknik inceleme kaynak taramasını, 39 canlı adresi ve seçilmiş etkileşimleri inceledi. 1440 px iki tema tasarımın ana referansıydı. 375 px ve kısa ekranlar kırılma kontrolünde kullanıldı. Ayrı bir bindirme kurulmadı. Playwright ekran görüntüleri, DOM ve tıklama testleri onun yerini tuttu.

## Critique

| Nielsen ilkesi | Puan / 4 | Bulgular |
| --- | ---: | --- |
| Sistem durumunun görünürlüğü | 2 | F3, F4, F5 |
| Gerçek dünyayla uyum | 3 | F7 |
| Kontrol ve özgürlük | 2 | F1, F2 |
| Tutarlılık ve standartlar | 2 | F8, F9 |
| Hata önleme | 2 | F1 |
| Hatırlama yerine tanıma | 2 | F6, F10 |
| Esneklik ve verimlilik | 3 | F2 |
| Estetik ve sadelik | 2 | F6, F12, F13 |
| Hatayı tanıma ve giderme | 3 | F11 |
| Yardım ve dokümantasyon | 2 | F2, F6 |
| **Toplam** | **23 / 40** | Tasarım yargısı |

| Bulgu | Öncelik | Tür | Kanıt ve ölçüt |
| --- | --- | --- | --- |
| F1 | P1 | Ölçülmüş | Galeriden örnek yüklemek taslağı değiştiriyordu. Undo önceki belgeyi getirmiyordu. Arşivdeki kurtarma yolu eylem sonrasında görünür değildi. |
| F2 | P1 | Ölçülmüş | Tab ve Shift+Tab editörün girintileme komutlarıydı. Escape, ardından Tab ile çıkış mümkün, kısayol listesinde yoktu. Help, Escape ile kapanmıyor ve kısa ekranda kırpılıyordu. |
| F3 | P1 | Ölçülmüş | Masaüstü konsol sonuç ve hata değişikliklerini erişilebilir bir durum alanına aktarmıyordu. |
| F4 | P2 | Tasarım yargısı | Konsolda log üretmeyen başarılı çalıştırma, henüz çalıştırılmamış kodla aynı görünüyordu. Durumun sonucu görünür kılması gerekiyor. |
| F5 | P2 | Ölçülmüş | Boş Web önizlemesi beyaz belge gösteriyor ve veri beklediğini söylemiyordu. |
| F6 | P2 | Tasarım yargısı | İlk adım ilk satırdan uzakta, alternatiflerle benzer ağırlıktaydı. Başarılı örnek düzenlemesinde 2 yerine 4 yazmak çıktıyı 6'dan 12'ye taşıdı. |
| F7 | P2 | Ölçülmüş | React'e JS/TS'den erişmek Web, ardından React adımlarını gerektiriyordu. |
| F8 | P2 | Ölçülmüş | Share, JS/TS'de simge olarak editörde, Web/React'te mod satırındaydı. |
| F9 | P2 | Tasarım yargısı | Aynı Examples etiketi bir yerde galeri, diğerinde sayfa açıyordu. Eylemin sonucu etiketten anlaşılmalı. |
| F10 | P2 | Ölçülmüş | İlk adlandırılmış kayıt, kısayol bilinmiyorsa My playgrounds üzerinden başlıyordu. |
| F11 | P2 | Tasarım yargısı | Geçersiz JSON hatası, kullanıcının hangi dosyayı seçerek devam edeceğini arayüzde açıklamıyordu. |
| F12 | P2 | Ölçülmüş | Galeride sonuç sayısı sıfır olunca arama alanı dikey konum değiştiriyordu. |
| F13 | P2 | Ölçülmüş | Özellik demosundaki ilk `tipPercent` talimatı, yükleme görselindeki farklı örnekle uyuşmuyordu. |
| F14 | P3 | Tasarım yargısı | Çalışma alanında TryJS kimliği boş editörün küçük metnine bağlıydı. |

İlk defa gelen kişi örneği çalıştırabiliyor, ancak otomatik çalıştırma ile konsol arasındaki bağı arayüzden çıkarması gerekiyor. Düzenli kullanıcının kısayolları ve Vim modu verimli, taslak değiştikten sonra kurtarma yolunu bilmesi gerekiyor. Klavye kullanıcısı giriş, çıktı ve paneller arasında ilerleyebiliyor, ancak ayrılma hareketini keşfetmek zorunda. Sarı marka, bölünebilir editör ve çıktı, doğrudan düzenleme ve kaynak satırına giden tanı mesajları korunmaya değerdi.

## Audit

| Boyut | Puan / 4 | Bulgular |
| --- | ---: | --- |
| Erişilebilirlik | 2 | Diyalog referansları, kısa ekran yardımı, koyu tema durum kontrastı ve gömülü editörde kaydırma odağı |
| Performans | 3 | Geç yüklenen çalışma alanları, yerel Geist Sans, desktop CLS en fazla 0.0362. Destek bağlantısındaki genişlik animasyonu gereksiz yerleşim değiştiriyordu. |
| Tema | 2 | 107 renk değeri ve 27 font-size ifadesi. Ortak değişkenler ve bileşene özgü renkler bir aradaydı. |
| Ekran uyumu | 3 | Hedef genişliklerde sayfa taşması görülmedi. 375×400 ve 667×375 koşullarında Help üstten kırpıldı. |
| Uygulama bütünlüğü | 2 | Ortak düğme, panel başlığı ve sayfa navigasyonu birden çok CSS kalıbıyla tanımlandı. |
| **Toplam** | **12 / 20** | Teknik kanıta dayalı inceleme puanı |

Canlı dedektör 1.085 işaret üretti. En büyük gruplar 610 küçük UI metni ve 383 uzun satırdı. Dedektörün editör sözdizimi renkleri, ekran okuyucu başlıkları ve kasıtlı editör taşma sınırları için ürettiği işaretler tek başına kusur sayılmadı. More ve Share, 375 ve 1440 px'te açık menü seçenekleriyle tıklama testini geçti. Gerçek Help kırpılması ayrı olarak yeniden üretildi. Koyu tema hata satırı 4.26:1, başarı ve Undo bildirimi 2.54:1 ölçüldü. Olağan sayfa durumlarında Lighthouse her rotada 100 erişilebilirlik verdi. Bu, hata ve kayıt durumlarındaki kontrast sorunlarıyla çelişmiyor.

Questions skipped: Kullanıcı tasarım kararını ve uygulamayı onay turu olmadan tamamlamamı istedi.
