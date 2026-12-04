# TryJS UI ve UX iyileştirmesi

Bu rapor ilk tasarım turunu ve 4 Aralık geri bildirimiyle yapılan revizyonu içeriyor. `screens/after` ilk turun sonucunu, `screens/follow-up` son çalışma alanını gösteriyor.

## Kapsam

TryJS, JavaScript ve TypeScript kodunu çalıştırmaya, HTML/CSS/JS ve React arayüzlerini önizlemeye ve çalışır örnekler paylaşmaya yarayan tarayıcı içi bir playground. Kod ve canlı arayüz, üç kullanım biçimini destekliyor. Hızlı bir kod parçası denemek, bir dil veya paketi örnek üzerinden öğrenmek ve yeniden üretilebilir bir çalışma paylaşmak. Bunlar ürünün desteklediği amaçlar. Kullanıcı segmentlerinin gerçek dağılımı ölçülemedi.

`pre-design` etiketi `93647bb` derlemesini işaret ediyor. Çalışma doğrudan `main` üzerinde Berkin Düz Git kimliğiyle yürütüldü. Baseline alınırken gelen `68452bd` commit'i yalnızca mevcut tarayıcı testlerini değiştirdi. Kararlar 1280, 1440 ve 1920 px masaüstü görünümlerine göre alındı. 1024 px alt masaüstü sınırı, 375 px kırılma kontrolüydü. Açık ve koyu tema, aynı akışların ayrı ölçümleriydi.

## Sayfalar, özellikler ve kabul ölçütleri

| Alan ve kullanıcının amacı | Envanter | Kabul ölçütü |
| --- | --- | --- |
| Ana sayfada bir fikir denemek | `/` üzerinde ayrı JS ve TS taslakları, ilk ziyaret, boş veya dolu editör, tek tıklamayla örnek, npm ve TypeScript örnekleri, yerel taslak, otomatik çalıştırma, Run, Stop, yavaş paket yükleme, çalıştırma zaman aşımı | İlk düzenleme veya hazır örnek tek eylemle başlar. Başarı, çıktısız başarı, bekleme ve hata birbirinden ayrılır. Durdurma sonrası yeni kod çalışır. |
| Kod yazmak ve tanıyı düzeltmek | CodeMirror metin seçimi, arama, girinti, geçmiş, kod katlama, tamamlama, tür bilgisi, hızlı import düzeltmeleri, Prettier, aktif dosya, kaynak konumu, kopyalama | Editörün adı bağlama uyar. Klavye girişi ve çıkışı erişilebilir. Format aktif dosyayı düzenler ve Undo çalışır. Kaynak değişirse eski hata konumu yanlış satıra götürmez. |
| JS/TS sonucunu okumak | Konsol, log/info/warn/error, süre, tablo, object/array/map/set inceleme, çıktı kopyalama, temizleme, tür denetimi bekleme ve yeniden deneme | Çıktı ve hata sayıları görünür. Uzun çıktı kaydırılabilir. Hata satırı, kopyalama, Clear ve Retry kullanıcıya geri bildirim verir. |
| Web arayüzü kurmak | `/web`, HTML/CSS/JS dosya sekmeleri, boş belge ve starter, iframe önizleme, konsol çekmecesi, olay işleyicileri ve tarayıcı hataları | Başlangıç ve önizleme durumu anlaşılır. Dosya değişimi taslağı korur. Önizleme kullanım sırasında güncellenir, çekmece kapanıp açılabilir ve çıktı temizlenebilir. |
| React bileşeni denemek | `/react`, App.jsx, App.css, varsayılan sayaç, boş JSX ve kısmi starter, React yükleme ve yeniden deneme, paket erişimi, eski önizleme sonuçlarının elenmesi | React'e bir eylemle geçilir. Önizlemede kullanıcı etkileşimi çalışır. Yavaş veya başarısız bağımlılık sonrasında yeniden deneme ve düzenleme yolu açık kalır. |
| Çalışma alanını kişiselleştirmek | Bölücü klavye ve sürükleme, saklanan panel oranı ve dahili otomatik çalıştırma gecikmesi, 6 sözdizimi teması, 3 düzenleyici fontu, Vim, Help, platforma uygun kısayollar, destek ve GitHub bağlantıları | Panel oranı korunur. Tema ve font kalıcıdır. Yardım ve kısayollar Escape ile kapanır, odak geri döner. Küçük ekranda kontroller erişilebilir. |
| Çalışmayı bulmak ve sürdürmek | My playgrounds, boş ve dolu arşiv, arama ve sıfır sonuç, adlandırma, Save, Save a copy, Open, Rename, Duplicate, silme ve Undo, eski kodu açma, değişiklik çatışması, kaydetmeden açma/kapatma, depolama engeli veya doluluğu | İlk kayıt görünür. Yerel kapsam ve değişiklik durumu anlaşılır. Hatalı ve uzun adlarla düzen bozulmaz. Eski kodu kurtarma ve silmeyi geri alma yolları görünür. |
| Veriyi taşımak | Tek kayıt, etkin çalışma veya arşivin tamamı için JSON indirme, backup import, yapısal hata ve boyut sınırları | Yedek içerikle doğrulanır. Geçersiz dosya mevcut arşivi değiştirmez ve kullanılabilecek dosya türü belirtilir. |
| Çalışmayı paylaşmak | Editör Share menüsü, belge veya seçili JS/TS kodu linki, embed HTML, pano izni reddi, uzun URL, hatalı link, yeniden açılan paylaşım | Link ve embed bağımsız oturumda çalışır. Kopyalama hatası açıklanır ve doğrudan JSON indirme yolu vardır. Hatalı link düzenleme alanını engellemez. |
| Kod görseli almak | PNG diyaloğu, seçenekler (tema, padding, çerçeve, arka plan ve transparan), indirme, panoya yazma, hata ve büyük girdi | Odağın diyaloğa girip dönmesi, geçerli PNG çıktısı ve aşırı büyük seçim için toparlanma mesajı doğrulanır. |
| Düzenlenebilir örnek bulmak | Yerinde Examples diyaloğu, teknoloji ve amaç filtreleri, arama, sıfır sonuç, örneği yükleme, detay sayfasına gitme, önceki kodu kurtarma | Klavye diyaloğun arkasına geçmez. Arama sonuçları değişirken alan yerinde kalır. Yükleme sonrası eski kod görülebilir ve geri alınabilir. |
| Örnek kütüphanesinden öğrenmek | `/snippets` ve 32 detay sayfası, filtre URL'si, Back, açıklama ve kaynak, ilişkili örnekler, canlı embed, reset, link kopyalama, tam editöre geçme, yavaş fallback | Liste ve detay arasında gidip gelmek aramayı korur. Kaynak ve uzun gömülü editör klavyeyle kaydırılabilir. Reset ve paylaşım bağlama uygun geri bildirim verir. |
| Ürünü tanımak | `/features`, üç canlı demo, reset ve açma, mod bağlantıları, konsol ve kayıt görselleri, FAQ, iç bağlantılar ve son CTA | İlk demo talimatı ile yükleme görseli aynı örneğe aittir. Bölümlere doğrudan geçilir. Canlı demo geciktiğinde tam editör bağlantısı erişilebilir. |
| Gömülü örneği kullanmak | `/embed` üzerinde JS, TS, Web ve React, farklı barındıran sayfa, dar bölünmüş görünüm, Open in TryJS, değer aktarımı | Kod ve komutlar bağımsız iframe'de çalışır. Düzenlenmiş örnek tam uygulamaya aktarılabilir. |
| Kesintiden kurtulmak | Prerender yükleme, başarısız çalışma alanı chunk'ı, yeniden yükleme, JS kapalı fallback, gerçek HTTP 404, mobil Editor/Console/Preview geçişi ve durum bildirimi | Yükleme ve arıza durumları ayrılır. Kullanıcı yeniden yükleyebilir, geçerli sayfaya dönebilir ve 375 px'te gerekli kontrolleri kullanabilir. |
| İsteğe bağlı geri bildirim | Durum çubuğu sorusu, gecikmeli davet, seçenekler, istemiyorum, Escape, başarı ve yerel cooldown | Editör odaktayken davet başlamaz. Kullanıcı soruyu açabilir, kapatabilir veya geçebilir. Yanıt serbest metin toplamaz. |

Üretim derlemesi 37 indekslenebilir adresi, `/embed` sayfasını ve 404 şablonunu üretiyor. Sayfa listesi sitemap'ten çıkarıldı. Kod taraması ayrıca sayfa olmayan durumları kapsadı. Kod çalıştırma ve taslak akışında no-op giriş, hatalı tür, geçersiz JSON, depolama engeli, çok uzun Unicode ad, yavaş veya reddedilen bağımlılık, pano reddi ve hatalı paylaşım denendi.

## Umami

Projede izleme istekleri Umami ve Vercel Analytics'e ortak teslimat yoluyla gidiyor. İlk turun araç listesinde ve `codex mcp list` çıktısında Umami sunucusu bulunamadı. O sırada tarayıcıda açık bir Umami oturumu yoktu. Cloud paneli giriş sayfasına yönlendirdi. Bu nedenle son 90 günün sayfa sıralaması, giriş ve çıkış sayfaları, bounce ve oturum süresi, olay sıklıkları, funnel, cihaz, ekran ve tarayıcı dağılımı doğrulanamadı. Desktop önceliği istekte belirtilen kullanım varsayımına dayanıyor. Önceliklendirme, görevin önemi ve gözlenen engeller üzerinden yapıldı. Raporlardaki test verisi sentetiktir.

### Başlangıçtaki olaylar

- Açılış, aktivasyon ve çalıştırma · `visitor_classified`, `playground_entered`, `playground_view`, `web_playground_view`, `editor_empty_viewed`, `quick_example_loaded`, `first_meaningful_edit`, `code_run`, `successful_run`, `activation_completed`.
- Mod ve ayarlar · `language_switch`, `mode_switch`, `web_submode_switch`, `theme_change`, `font_change`, `editor_keymap_change`.
- Kayıt ve paylaşım · `playground_save_started`, `playground_saved`, `playground_library_opened`, `playground_opened`, `playground_closed`, `playground_backup_imported`, `playground_backup_exported`, `code_share`, `share_created`, `embed_copied`, `screenshot_export`, `screenshot_download`, `screenshot_copy`.
- Keşif · `features_view`, `features_playground_clicked`, `features_demo_selected`, `snippets_index_view`, `snippet_detail_view`, `snippet_load`, `examples_filter_used`, `example_viewed`, `example_loaded`, `example_edited`, `example_activated`, `example_opened`, `example_shared`, `support_clicked`.
- Geri bildirim · `usage_question_viewed`, `usage_question_opened`, `usage_invite_viewed`, `usage_invite_clicked`, `usage_invite_dismissed`, `usage_intent_selected`.

### Eklenen olaylar

| Olay | Ölçtüğü adım | Özellikler |
| --- | --- | --- |
| `screenshot_export_completed` | PNG'nin tarayıcıda indirilmesinin başlatılması veya panoya başarıyla yazılması | `method` yalnızca `download` veya `clipboard` |
| `preview_retry_requested` | React yükleme hatasından sonra kullanıcının Retry preview eylemi | `surface` yalnızca `react` |

Başarı ölçümü için mevcut `playground_entered → first_meaningful_edit → activation_completed`, paylaşım ve kayıt olayları kullanılıyor. Yeni alanlar sınırlı kümelerdir. Kod, dosya adı, URL, hata metni, kullanıcı adı ve kimlik taşınmaz. [Olay sözlüğü](../../docs/analytics-events.md)

## Tasarım yönü

**Ortak tasarım sistemi ve görsel yenileme** seçildi. Ölçülen 107 renk değeri ve 27 yazı boyutu, bileşenler arası sapmayı gösterdi. Galeri, paylaşım, kaydetme, modlar ve okuma sayfaları benzer işleri farklı düzen ve düğmelerle sunuyordu. Sistematik çözüm ortak tema, tipografi, boşluk, odak, düğme ve panel başlıklarını bir araya getirdi. Geist, JavaScript sarısı ve bölünmüş çalışma alanı, hızlı editör ve konsol döngüsüne hizmet eden mevcut kimlikti.

Yerel polish yaklaşımı tek tek kusurları düzeltebilirdi. Ayrı renk, tipografi ve etkileşim tanımları farklı sayfalarda tekrar edecekti. Tam redesign, güçlü ve öğrenilmiş editör düzenini ve doğrudan düzenleme akışını yeniden öğretmeyi gerektirecekti. Kanıt, ürünün hedefinden çok gezinme, geri bildirim ve ortak bileşenlerin uygulamasında sorun gösterdi.

Önce tema ve tipografi token'ları, ardından ortak düğme ve başlıklar, çalışma alanları, kayıt ve diyaloglar, son olarak okuma sayfaları ele alındı. Sıralama, ana göreve etkisi olan P1 bulgularına ve yeniden üretilebilen sürtünmeye öncelik verdi. [Bağımsız Impeccable incelemesi](raw/before/impeccable-review.md)

## Ana akışların önceki ve sonraki adımları

| Akış | Önce | Sonra | Gerekçe |
| --- | --- | --- | --- |
| İlk çalıştırma | Boş editörden yaz veya uzaktaki örneği bul. Otomatik çalıştırmayı bekle veya kısayolu bil. | İlk satıra yakın örneği yükle veya yaz. Run ile hemen çalıştır. Konsoldan çıktı, zaman ve hata durumunu oku. | F3–F6, sistem durumunu görünür kılma. |
| React'e geçme | Web'i seç, ikinci satırdan React'i seç. | Ana gezinmede React'i seç. Back ile önceki taslağa dön. | F7, mod ve dosya seçimini ayırma. |
| Taslakta örnek deneme | Examples'ı aç, örneği yükle. Eski kod için arşivde kurtarmayı bul. | Galeriyi aç, örneği yükle. Gerekirse bildirimden Restore code'u seç veya My playgrounds'tan geri dön. | F1, geri alınabilirlik. |
| İlk adlandırılmış kayıt | My playgrounds'ı aç ve Save current code'u seç veya kısayolu kullan. | Doğrudan Save'i seç, ad ver ve kaydı doğrula. Arşiv yolu ve kısayol da kullanılabilir. | F10, kullanıcıya yaptığı işin devamında seçenek sunma. |
| Paylaşma ve pano hatası | Moda göre değişen yerden Share'i aç. Kopyalama başarısızsa tekrar menüye dönüp JSON seç. | Aynı editör çubuğunda Share'i aç. Pano hatasında bildirimden Download JSON'u seç. | F8, tutarlılık ve hatadan toparlanma. |
| Klavyeyle yardım ve çıkış | Help veya kısayolu aç. Editördeki Escape → Tab hareketini keşfet. | Help veya Shortcuts açıklamasını aç. Escape ile kapat. Klavye çıkışı listede görünür. | F2, tanınabilir klavye navigasyonu. |
| Boş Web önizlemesi | Bir beyaz iframe ve ortada küçük starter bağlantısı. | Sol editör çağrısı starter'ı açıklıyor, Preview hangi girdiyi beklediğini gösteriyor. | F5, boş durum ve sonuç bağı. |
| Örneği bulma ve sürdürme | Examples iki farklı hedefi aynı adla açıyordu. Filtre değişimi galeri boyunu değiştiriyordu. | Editörde Examples galeriyi, More içindeki Example library sayfayı açıyor. Arama konumu sabit. | F9 ve F12, hedefin ve bağlamın görünürlüğü. |

## Bulgular ve karşılıkları

| Bulgu | Tür | Uygulama ve kabul kanıtı |
| --- | --- | --- |
| F1, F10. Taslak kurtarma ve ilk kayıt | Ölçülmüş | İlk kayıt doğrudan Save ile açılıyor. Örnek yüklemek, korunmuş önceki koda bildirimden dönüş veriyor. Playwright eski taslağı geri getirdi, uzun Unicode adlı bir kaydı açtı, yeniden adlandırdı, çoğalttı ve silmeyi geri aldı. |
| F2. Klavyeyle erişim | Ölçülmüş | Help ve Shortcuts, Escape ile kapanıyor ve odağı geri veriyor. Editörden çıkış sırası listeleniyor. Examples yerleşik modal kullanıyor. 375×400 görünümde yardım açılıp kapanabildi. CodeMirror kaydırma odağı yalnızca içerik taştığında devreye giriyor. |
| F3. Konsol durumu ve erişilebilirlik | Ölçülmüş | Hata ve kayıt sayısı erişilebilir durum alanında. Açık ve koyu temada çıktı, koyu temada başarı ve silme bildirimi, iki temada CodeMirror tanısı kontrol edildi. React tanı metninde kontrast koyu temada 13,94:1, açık temada 15,13:1 ölçüldü. |
| F4, F6. Çıktısız sonuç ve ilk eylem | Tasarım yargısı · Sistem durumunun görünürlüğü ve hatırlama yerine tanıma | İlk satıra yakın örnek, Run, Stop ve çıktı durumları var. Test boş çıktı, çalışan örnek, modül bekleme, durdurma ve yeniden çalıştırmayı ayırt etti. |
| F5. Boş Web ve React önizlemesi | Ölçülmüş | Starter ve Preview bağlama göre görünüyor. Konsol çekmecesi durumunu bildiriyor. React yükleme hatasında yeniden deneme ayrı eylem. Web ve React'te kullanıcı etkileşimi ve konsolu temizleyip yeniden açma doğrulandı. |
| F7, F8. Mod ve paylaşım yerleşimi | Ölçülmüş | JavaScript, TypeScript, Web ve React aynı ana navigasyonda. Share editör eylemleriyle aynı konumda. Kod linki, seçili kod, embed HTML ve pano reddinde JSON indirme denendi. |
| F9, F11. Etiket ve hata açıklaması | Tasarım yargısı · Tutarlılık ve hatayı giderme | Examples ve Example library farklı hedefleri anlatıyor. Hatalı yedekte geçerli dosya türü belirtiliyor. Eksik paylaşım bağlantısında düzenleme ve yeni paylaşım yapılabiliyor. |
| F12, F13. Bağlamın korunması | Ölçülmüş | Galeri yüksekliği filtreyle sıçramıyor. Özellik demolarının ne zaman hazır olduğu belirgin. Demo yükleme görseli çalışan kodla eşleşiyor. Örnek kütüphanesinde geri dönüş filtresini koruyor. |
| F14. Çalışma alanı kimliği | Tasarım yargısı · Tutarlılık | TryJS işareti çalışma alanında ve okuma sayfalarında aynı görsel dilde. Marka sarısı birincil eylemleri, ürün modlarının rengi ise mod işaretlerini destekliyor. |
| F15. Tema ve tipografi sapması | Ölçülmüş | Bileşenler ortak yüzey, durum rengi, yazı ve kontrol token'larını kullanıyor. CodeMirror tamamlama ve tanı görünümü de ortak token'lara bağlı. Derlenmiş CSS dağılımı Wallace ile ölçüldü. |
| F16. En dar konsolda Clear | Ölçülmüş | Son karşılaştırma, saklanan bölücü en dar konsola ayarlandığında TypeScript gömüsünde kırpılan düğmeyi yakaladı. Sayı ve başlık gerektiğinde satır kırıyor. Beş hedef genişliğin iki temasında Clear ekranda kaldı ve çıktıyı temizledi. |
| F17. Gereksiz TypeScript worker isteği | Ölçülmüş | Tamamlama eşleşmesi editör imlecinden önceki ifade dizisine bağlandı. İlk JS açılışında ve otomatik tamamlama gerektirmeyen örnek çalıştırmada TypeScript worker isteği görülmedi. Derleyiciye özgü tamamlamalar ve TS tür denetimi erişilebilir kaldı. [Worker ve kısayol kontrolü](raw/after/editor-runtime.json) |
| F18. Çok büyük kod görseli | Ölçülmüş | 190 satırlık seçimle bellek ve önizleme sınırı zorlandı. Dışa aktarma 40.000 karakter, 184 satır ve 4.096 px ile sınırlandırıldı. Uygulama daha küçük seçimle devam edilebileceğini söylüyor. |
| F19. Çift tamamlama seçenekleri | Ölçülmüş | Yerel kitaplık ve derleyici aynı üyeyi aynı aralığa eklediğinde tek seçenek görülüyor. Yerel imza ve yardım, derleyiciye özgü yeni üyelerle birlikte erişilebilir. |

## axe-core · WCAG 2.2 AA

| Tarama | Koşul | Önce serious / critical | Sonra serious / critical |
| --- | ---: | ---: | ---: |
| 39 adres, iki tema | 78 | 60 / 0 | 0 / 0 |
| Etkileşim durumları, iki tema | 84 | 16 / 0 | 0 / 0 |
| Sınır durumları, iki tema | 22 | 5 / 0 | 0 / 0 |
| Açık tamamlama listesi, dört genişlik ve iki tema | 8 | Ölçülmedi | 0 / 0 |

`@axe-core/playwright` 4.14.1 çalıştı. Sayfa taramaları ve ana durumlar 1440 px'te açık ve koyu temada tekrarlandı. İç çerçeveler, gerçek menü ve diyalog açık durumları ile tarandı. [Sayfalar](raw/after/axe.json) · [Etkileşimler](raw/after/axe-states-states.json) · [Sınır durumları](raw/after/axe-states-edges.json) · [Tamamlama klavye kontrolü](raw/after/completion-keyboard.json)

## Pa11y · axe ve HTML_CodeSniffer

Pa11y 10.0.0, 39 adresin tamamında `axe` ve `htmlcs` çalıştırdı. Başlangıçta koyu temada görülen 56 inceleme işareti içinde 15 kontrast, 6 ARIA referansı ve 35 çerçeve kapsamı kaydı vardı. Son durumda iki temada doğrulanmış hata, serious ve critical ihlal sayısı 0. Her temada 34 `frame-tested` kapsam işareti kaldı. Bu işaretler, iç içe çerçeveler için ek inceleme istiyor. Playwright axe taraması ve doğrudan iframe etkileşimleri bu çerçeveleri ayrıca doğruladı. [Önce](raw/before/pa11y.json) · [Sonra koyu](raw/after/pa11y.json) · [Sonra açık](raw/after/pa11y-light.json)

## Lighthouse · Desktop

| Ölçüm | Önce | Sonra |
| --- | ---: | ---: |
| Erişilebilirlik, tüm 39 adres | 100 | 100 |
| Best Practices, en düşük | 96 | 96 |
| CLS, en yüksek | 0,0361 | 0,0267 |
| Features sayfasındaki üç referans görselin toplam dosya boyutu | 139.140 B | 28.644 B |

Lighthouse 13.7.0 ile `--preset=desktop` ve JSON çıktı kullanıldı. Yerel sunucuda Vercel Analytics script'i için 404/MIME kaydı Best Practices puanını etkiliyor. Var olmayan adres, beklenen HTTP 404 durumuyla ayrı tarandı. Geist Sans üretim derlemesinden servis ediliyor. Düzenleyici font bağlantıları `display=swap` ile yükleniyor. [Önce](raw/before/lighthouse-summary.json) · [Sonra](raw/after/lighthouse-summary.json)

## Wallace · Derlenmiş CSS

| Ölçüm | Önce | Sonra |
| --- | ---: | ---: |
| Benzersiz renk | 107 | 63 |
| Benzersiz font-size ifadesi | 27 | 13 |
| Benzersiz font-family | 6 | 3 |
| Benzersiz line-height | 14 | 7 |
| Toplam seçici | 897 | 806 |
| Benzersiz özgüllük değeri | 12 | 12 |
| Tekrarlanan deklarasyon | 2.001 | 1.623 |
| `!important` | 2 | 0 |

Wallace 5.0.0, üretim derlemesinden birleştirilen CSS'i ölçtü. Raporlanan 63 renk, 84 renk token bildirimi içinde. 13 font-size ifadesinin tamamı değişken referansı. Kodun okunabilirliğini sağlayan altı dil sözdizimi paleti `HighlightStyle` tanımlarında, kullanıcı kodunun renkleri ise kendi belge bağlamında. Çizgi kalınlığı, geometri sınırı ve breakpoint gibi ölçüler bağlama uygun CSS boyutları kullanıyor. [Önce](raw/before/wallace.json.gz) · [Sonra](raw/after/wallace.json.gz) · [Tasarım token'ları](../../src/design-tokens.css)

## Impeccable

### Audit

Kaynak taraması 3 → 0 bulguya, 39 adresin canlı taraması 1.085 → 455 işarete indi. Küçük arayüz yazısı, düşük kontrast ve küçük metin kategorileri son taramada 0. Doğrulanmış P0 veya P1 kalmadı. Kalan canlı dedektör işaretleri okunabilir satır uzunluğu tahminleri, editör ve kaydırma sınırları, sözdizimi renkleri, üç sıkışık dolgu tahmini, Geist'in kullanım sıklığı ve mevcut noktalama. Örneğin Event Loop içeriğindeki ölçülen uzun açıklama satırı 125 → 102 karaktere indi. Kod satırları kaydırılabiliyor. Menü, odak, dar panel ve kapatma davranışı gerçek etkileşimle ayrı doğrulandı. [İlk inceleme](raw/before/impeccable-review.md) · [Son değerlendirme](raw/after/impeccable-review.md) · [Canlı tarama](raw/after/impeccable-pages.json)

### Critique

Başlangıçta sistem durumu, kontrol ve özgürlük, tutarlılık, hatırlama yerine tanıma ve yardım başlıca sürtünme alanlarıydı. İki bağımsız inceleme, deneyimi canlı tarayıcıda test etti. Koddaki değişikliklerin hangi Nielsen ilkesine karşılık geldiği bulgular ve akış tablolarında gösterildi. İlk deneme tek eylemle başlıyor. Geri dönen kullanıcı klavye kısayollarıyla çalışmayı sürdürebiliyor. Çıkış, geri alma ve yedek indirme gerektiğinde görünür. [Critique başlangıç ölçütleri](raw/before/impeccable-review.md)

### Extract, polish ve harden

Token çıkarımı ortak ölçek ve anlamsal paletle başladı. Düğme, kontrol, editör ve konsol başlığı, okuma navigasyonu ve odak davranışı tekrar kullanılabilir hale geldi. `polish` ile hiyerarşi, yazı ve yerleşim, `harden` ile boş, hatalı, yavaş ve taşan durumlar işlendi. İstenen `npx skills add https://github.com/pbakaus/impeccable` kurulumu tamamlandı. Kurulum bir alt modül uyarısı verdi. Uyumlu dedektör ve playbook için mevcut Impeccable 4.3.1 eklentisi kullanıldı. Bu sürümde bağımsız `normalize` playbook'u bulunmadı. Normalizasyon `extract`, `polish` ve `harden` üzerinden yürütüldü.

## Playwright · Akışlar ve görsel karşılaştırma

- Chromium ve WebKit'te toplam 160 repo testi geçti. Ek dokuz bağımsız akış kontrolü, on dar embed etkileşimi ve sekiz klavye tamamlama kontrolü geçti. Yerel Firefox başlatıcısı profil klasörünü bulamadı. Son uygulama commit'inde Chromium, WebKit ve Firefox Linux CI üzerinde geçti. [Tarayıcı testleri](raw/after/playwright.log) · [Akış kontrolleri](raw/after/workflow-checks.json) · [Dar embed ve kontrast](raw/after/narrow-embed-and-diagnostics.json) · [Yerel Firefox](raw/after/firefox-local.log) · [GitHub Actions](raw/after/github-actions.json)
- 39 adres ve etkileşim durumları 1024, 1280, 1440, 1920 ve 375 px'te iki temada yakalandı. Önce ve sonra 944 eşleşen kayıpsız WebP görseli var. Boyut, yatay taşma ve görünür kontrol sınırları ölçüldü. 375 px'te sayfa taşması ve erişilemeyen kontrol kalmadı. [Önce](screens/before/) · [Sonra](screens/after/) · [Piksel karşılaştırması](raw/after/visual-comparison.json) · [Durum ölçümleri](raw/after/screen-layout-states.json) · [Sınır durumları](raw/after/screen-layout-edges.json)
- 181 Node testi, TypeScript denetimi, Oxlint ve üretim derlemesi geçti. Yerel canlı sunucuda 39 belge için SEO ve ayrı kaynaktan iframe güvenlik başlıkları doğrulandı. [Derleme](raw/after/check.log) · [SEO](raw/after/seo-live.log) · [Embed](raw/after/embed-live.log)

## Stylelint

Projede Stylelint yapılandırması bulunmadığı için ayrı Stylelint taraması uygulanmadı. Mevcut `npm run lint` Oxlint ile geçti. Derlenmiş CSS, Wallace ve Impeccable ile incelendi.

## Karşılaştırma bağlantıları

| 1440 px örneği | Önce | Sonra |
| --- | --- | --- |
| Çalışma alanı, koyu | [Görsel](screens/before/1440-dark/home.webp) | [Görsel](screens/after/1440-dark/home.webp) |
| Kaydedilmiş çalışmalar, koyu | [Görsel](screens/before/1440-dark/js-saved-library.webp) | [Görsel](screens/after/1440-dark/js-saved-library.webp) |
| Özellikler, açık | [Görsel](screens/before/1440-light/features.webp) | [Görsel](screens/after/1440-light/features.webp) |
| Event Loop örneği, açık | [Görsel](screens/before/1440-light/snippets--event-loop.webp) | [Görsel](screens/after/1440-light/snippets--event-loop.webp) |
| Dar TypeScript embed, açık | [Görsel](screens/before/1440-light/embed-typescript.webp) | [Görsel](screens/after/1440-light/embed-typescript.webp) |

## Ölçüm sınırları

İlk turda Umami erişimi olmadığı için kullanım sıklığı ölçülemedi. Bu raporun son bölümü sonradan alınan 90 günlük toplu verileri içeriyor. Akış değişikliklerinin kullanım etkisi için yayın sonrası yeni veri gerekir. Yeni olaylar bu adımları üretimde ölçülebilir hale getiriyor. Otomatik taramalar kendilerinin inceleyebildiği WCAG kurallarını kapsıyor. Klavye, odak, kaydırma, kontrast ve hata toparlama ayrıca kullanım senaryosuyla doğrulandı.

## 4 Aralık geri bildirimi · Çalışma alanının sadeleştirilmesi

### Umami · Son 90 gün

İlk incelemede erişilemeyen TryJS panosu, kullanıcı oturumu açtıktan sonra salt okunur incelendi. Genel bakışta yaklaşık 1.860 ziyaretçi, 2.490 ziyaret ve 5.370 sayfa görüntülemesi vardı. Hemen çıkma oranı %15, ortalama ziyaret süresi 3 dakika 10 saniyeydi. Laptop %83, masaüstü %3, mobil %13 pay aldı. Tarayıcılarda Chrome %79, Edge %7, Safari %3 ve Firefox %2 pay aldı. Umami’nin toplu kırılım alanlarında ekran genişliği bulunmadı. 1024–1920 px aralığı ürünün doğrulama hedefi olarak kullanıldı. [Genel bakış](https://cloud.umami.is/analytics/eu/websites/235b3242-186d-4f50-82a3-1ad170a985e3?date=90day)

| Sayfa | Ziyaretçi | Giriş tablosu | Çıkış tablosu |
| --- | ---: | ---: | ---: |
| `/` | 1.082 | 972 | 872 |
| `/web` | 571 | 328 | 388 |
| `/react` | 241 | 104 | 96 |
| `/features` | 69 | İlk üç dışında | 32 |
| `/snippets` | 43 | İlk üç dışında | İlk altı dışında |

Düşük trafikli yayınlanmış örnekler arasında `/snippets/vue-reactivity` ve `/snippets/css-container-queries` birer, `/snippets/group-array-by-property` ve `/snippets/react-optimistic-ui` ikişer ziyaretçiye ulaştı. Bu sayılar örneğe yönelik ilgiyle keşfedilebilirliği ayırmaya yetmez. Repoya yalnızca kanonik yollar ve toplu sayılar yazıldı. [Sayfa kırılımı](https://cloud.umami.is/analytics/eu/websites/235b3242-186d-4f50-82a3-1ad170a985e3?date=90day&view=path)

| İş | Olay | Adet |
| --- | --- | ---: |
| Modlar arası geçiş | `mode_switch` | 1.660 |
| Başarılı çalışma | `successful_run` | 1.580 |
| Örnek yükleme ve kısa örnek | `example_loaded`, `quick_example_loaded` | 177, 84 |
| Tema, font ve Vim | `theme_change`, `font_change`, `editor_keymap_change` | 171, 86, 36 |
| Elle çalıştırma | `code_run` | 90 |
| Arşivi açma, kayıt başlatma ve kaydetme | `playground_library_opened`, `playground_save_started`, `playground_saved` | 87, 64, 33 |
| Başarılı bağlantı ve embed paylaşımı | `share_created`, `embed_copied` | 21, 17 |
| Görsel dışa aktarma panelini açma | `screenshot_export` | 4 |

Olay görünümü 49 olay türünde yaklaşık 20.600 olay gösterdi. Başarılı çalışma olayı otomatik ve elle tetiklemeleri kapsıyor. `code_run` elle çalışma denemesini ölçüyor. Bu iki sayının paydaları farklı. [Olay raporu](https://cloud.umami.is/analytics/eu/websites/235b3242-186d-4f50-82a3-1ad170a985e3/events?date=90day)

Kayıtlı aktivasyon funnel’ında 729 girişten 274 ilk anlamlı düzenleme (%38), ardından 238 düzenlenmiş başarılı çalışma (%33) görüldü. Ölçülen en büyük kayıp giriş ile ilk düzenleme arasında. Features akışında 68 ziyaretçinin 7’si playground bağlantısına bastı. Journey raporunda ilk adım genel ziyaretçi ve sayfa olaylarını da içerdiği için ilk düzenlemeye ilişkin karar kayıtlı aktivasyon funnel’ına dayanıyor. Veriler tek başına bırakma nedenini göstermiyor. [Aktivasyon ve Features funnel’ları](https://cloud.umami.is/analytics/eu/websites/235b3242-186d-4f50-82a3-1ad170a985e3/funnels?date=90day)

### Uygulanan kararlar

| Geri bildirim | Değişiklik |
| --- | --- |
| Logo ve soldaki yoğunluk | Sarı monogramın yanındaki çift marka işareti tek TryJS yazısına indi. Çerçeveli mod grubu sadeleşti. En yoğun sayfalar olan JavaScript, Web ve React doğrudan erişilebilir. |
| Otomatik çalışan editörde sürekli Run | Varsayılan otomatik çalıştırma alt çubukta görünüyor. Ctrl/⌘+Enter elle çalıştırıyor. Settings’te otomatik çalıştırma kapatılınca Run görünür. Uzun işlemler Stop ile durdurulabilir ve yeniden başlatılabilir. |
| Üst çubuk ve boş editör | Üstte Examples, My playgrounds ve Settings var. İlk Save, My playgrounds ve kısayoldan erişiliyor. Açık kayıt değişince Save changes ilgili kayıtta beliriyor. Kod kopyalama Share, ürün kaynakları Help içinde. Boş editör tek bir kısa örnek sunuyor. |
| Ayarlar ve imleç | Tema, font, çizgi/blok/alt çizgi imleç, yanıp sönme, otomatik öneriler, Vim ve JS/TS çalıştırma tercihi tek panelde. Tercihler tarayıcıda saklanıyor. Vim, kendi mod imlecini kullanıyor. |
| IntelliSense | Enter satır ekliyor. Tab ve tıklama öneriyi kabul ediyor, Ctrl+Space önerileri isteğe bağlı açıyor. Öneriler önekle eşleşiyor. Üye erişimi genel snippet’lerle karışmıyor. Yorum ve düz metin bağlamları kod önerisi üretmiyor. |

Masaüstü üst çubuğunda doğrudan görünen kontrol sayısı 11’den 8’e, boş editördeki örnek ve gezinme seçenekleri 5’ten 1’e indi. Bu turda mevcut sonuç olayları kullanılmaya devam ediyor. Yeni bir Umami olayı eklenmedi. `successful_run.trigger` elle ve otomatik başarılı çalışmayı ayırabiliyor. Çalışma alanının önceki görünümü ve bu turdaki durumlar ayrı kaydedildi. [Önce](screens/after/1440-dark/home.webp) · [Sade çalışma alanı](screens/follow-up/1440-dark-workspace.webp) · [Ayarlar](screens/follow-up/1440-light-settings.webp) · [Tamamlama](screens/follow-up/1440-dark-completion.webp)

### Playwright · İş akışları ve yerleşim

Chromium ve WebKit’te 166 test geçti. JavaScript, Web ve React’te 375, 1024, 1280, 1440 ve 1920 px genişliklerin iki temasında 30 yerleşim kontrolü tamamlandı. 375×400 px görünümde panel kaydırılabiliyor ve Escape odağı Settings’e döndürüyor. Uzun çalıştırmayı durdurup devam etme, Share içinden kod kopyalama ve Enter ile yeni satıra geçme ayrıca doğrulandı. Typecheck, lint, 181 Node testi ve üretim derlemesi geçti. Uygulama commit’i `af8b84d`, Linux CI’da Chromium, WebKit ve Firefox’tan geçti. [Tarayıcı testleri](raw/follow-up/playwright.log) · [Yerleşim ve etkileşim](raw/follow-up/interaction-and-layout.json) · [Kısa ekran](raw/follow-up/short-settings.json) · [CI](raw/follow-up/github-actions.json)

### axe-core · WCAG 2.2 AA

39 adresin iki temadaki 78 taramasında ve açık Ayarlar panelinin iki temadaki taramalarında doğrulanmış ihlal sayısı 0. [Sayfalar](raw/follow-up/axe.json) · [Ayarlar açıkken](raw/follow-up/interaction-and-layout.json)

### Pa11y · axe ve HTML_CodeSniffer

39 adresin her iki temasında 0 doğrulanmış serious ve 0 critical ihlal. Her temada iç çerçeve kapsamı için 34 `frame-tested` inceleme işareti var. Çerçeveler Playwright axe ile ayrıca tarandı. [Koyu tema](raw/follow-up/pa11y.json) · [Açık tema](raw/follow-up/pa11y-light.json)

### Lighthouse · Desktop

39 adresin tamamında erişilebilirlik 100, en yüksek CLS 0,0267. En düşük Best Practices 96. Yerel sunucudaki Vercel Analytics 404 kaydı ve özel 404 rotasının beklenen HTTP durumu ilk turdaki koşulları taşıyor. [Lighthouse özeti](raw/follow-up/lighthouse-summary.json)

### Wallace · Derlenmiş CSS

63 benzersiz renk ve 13 font-size ifadesi ölçüldü. Seçici sayısı 806’dan 770’e indi. Derlenmiş CSS’te `!important` sayısı 0. [Wallace](raw/follow-up/wallace.json.gz)

### Impeccable · Audit ve distill

Kaynak taramasında 0 işaret, canlı taramada 455 inceleme işareti var. Doğrulanmış P0 ve P1 kalmadı. Kalan işaretler önceki rapordaki satır uzunluğu, sözdizimi paleti, kaydırma sınırı ve benzeri düşük öncelikli tahminlerdir. Pozitif kontrast, odak ve taşma ölçümleri masaüstü ve dar görünümde ayrı çalıştırıldı. [Kaynak taraması](raw/follow-up/impeccable-source.json) · [Canlı tarama](raw/follow-up/impeccable-pages.json)


### Yerel önizleme · Destek widget’ı ve sekme renkleri

Buy Me a Coffee, Settings panelinin en altındaki destek widget’ına taşındı. Widget mevcut destek sayfasını yeni sekmede açıyor. Tıklamalar, mevcut `support_clicked` olayında `placement=settings` olarak ölçülebilir. JavaScript sarı, TypeScript mavi, Web turuncu ve React camgöbeği vurgusunu kullanıyor. Alt çizgi seçili modda ve seçili dosyada görünüyor. [Settings](screens/follow-up/1440-light-settings.webp) · [Mod sekmeleri](screens/follow-up/workspace-tabs.webp)

Bu düzenlemeler yerel önizlemeye hazır. Chromium ve WebKit toplam 168 test, Node 181 test geçti. Ayarlar açıkken iki temada axe ihlali görülmedi. 375×400 px görünümde destek widget’ına kaydırarak ulaşılabildi ve Escape odağı Ayarlar düğmesine döndürdü. [Yerel kontroller](raw/follow-up/local-review.json) · [Playwright](raw/follow-up/local-review-playwright.log) · [Derleme](raw/follow-up/local-review-check.log)

### Yerel önizleme · Boş editörde doğrudan yazma

Tek örnek bağlantısı, kullanıcının alıştığı başlangıç seçeneklerini kaldırmıştı. Orijinal ortalanmış yerleşim ve dört kısayol geri geldi. Hızlı örnek ile kısayolların zemini saydam. Üstteki kısa ipucu önce yazmaya davet ediyor. İpucuna veya örnek kodun üzerine tıklamak editörü odaklıyor. TypeScript kısayolu varsa mevcut taslağı açıyor. Örnekler penceresi Escape ile kapatılınca odak açan düğmeye dönüyor. [Orijinal görünüm](screens/before/1440-dark/home.webp) · [Koyu tema](screens/follow-up/1440-dark-transparent-starter.png) · [Açık tema](screens/follow-up/1440-light-transparent-starter.png)

Chromium ve WebKit’te 174 tarayıcı testi geçti. Son yerleşim ayarından sonra 26 ilgili tarayıcı testi yeniden geçti. İki temada 375, 1024, 1280, 1440 ve 1920 px genişlikler, doğrudan editör odağı ve WCAG 2.2 AA axe taraması doğrulandı. 181 Node testi, typecheck, lint ve derleme geçti. Firefox’un yerel Playwright süreci geçici profilini açamadı.

### Yerel önizleme · Başlangıç alanının referansla eşleşmesi

Tasarım öncesi sürümdeki küçük TryJS yazısı, örnek kutusu, ayırıcı ve dört kesik çizgili kartın yerleşimi kullanıldı. 1440 px’de örnek kutusu her iki sürümde 458 px genişlikte, kartlar 110 × 97 px. Kutu ve kartların konumu ile örnek kutusunun yüksekliği referansla 1 px içinde eşleşiyor. Kutu dolgusu ve çerçeveler daha saydam. Pasif örnek metnine tıklama editörü odaklıyor. [Koyu tema](screens/follow-up/1440-dark-reference-starter.png) · [Açık tema](screens/follow-up/1440-light-reference-starter.png) · [Ölçümler](raw/follow-up/starter-reference-comparison.jsonl)

İki temada 375, 1024, 1280, 1440 ve 1920 px genişlikler kontrol edildi. WCAG 2.2 AA axe taramasında ihlal görülmedi. Chromium ve WebKit’te 174 test, son kart ayarından sonra ilgili 28 test geçti. 181 Node testi, typecheck, lint ve üretim derlemesi geçti.

### Yerel önizleme · Başlangıç kartlarının tıklama alanı

Hızlı örnek kutusunun ortasına tıklamak alttaki boş editörü odaklıyordu. Kutunun tamamı artık tek bir düğme. Otomatik çalıştırma açıkken kutunun ortasından örnek yüklenip konsolda `6` görülüyor. Başlangıç panelindeki NPM Imports ve TypeScript kod örneği yüklüyor, Examples galeriyi, Web Playground Web editörünü açıyor. Beş eylem Chromium ve WebKit’te fare ve dokunmayla, uygulama içi tarayıcıda fareyle doğrulandı. Chromium ve WebKit’te 176 tarayıcı testi, 181 Node testi, typecheck, lint ve üretim derlemesi geçti.
