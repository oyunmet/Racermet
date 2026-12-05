# TULPAR – İlerleme Kaydı
Son güncelleme: 2026-12-05 (Europe/Istanbul)
Genel durum: Aşama 0–4 tamamlandı; Aşama 5 gerçek telefonda FPS ölçümü bekliyor; Aşama 6 HUD/kamera cilası tamamlandı; yarış mantığı ve kıyı suyu hizalaması doğrulandı

## Aşama Durumu
| # | Aşama | Durum: Bekliyor/Devam Ediyor/Tamamlandı | Notlar |
|---|---|---|---|
| 1 | Proje iskeleti, Expo kurulumu, landscape, boş 3D sahne, FPS, TULPAR kimliği | Tamamlandı | Web önizlemesi ve Android JS paketi doğrulandı |
| 2 | Tulpar Prototip aracı, kamera ve temel kontroller | Tamamlandı | Native 3B model, üç kamera, sürüş kontrolleri ve web deneme alanı doğrulandı |
| 3 | Arcade-sim fizik motoru | Tamamlandı | Motor/vites, yüzey tutuşu, drift/nitro, çarpışma/hasar, süspansiyon ve atlayış doğrulandı |
| 4 | Spline pist, İstanbul rotası ve tur sayacı | Tamamlandı | İstanbul rotası 3.159 km'ye çıkarıldı; halka ve viraj güvenliği otomatik doğrulanıyor |
| 5 | HUD, yarış akışı, sonuç ekranı ve öğretici | Tamamlandı | İlk açılış öğreticisi, 3-2-1 geri sayım, minimap, duraklatma ve sonuç ekranı doğrulandı; push kullanıcıda |
| 6 | AI rakipler ve sivil trafik | Tamamlandı | Yedi AI yarışçı, üç sivil trafik aracı, güvenli sollama, slipstream/yakın geçiş ve sıra göstergesi doğrulandı |
| 7 | 14 araç ve özelleştirme altyapısı | Tamamlandı | 14 araç profili, sınıfa göre gövde ve fizik ayarları, kayıtlı araç seçimi ve boya garajı |
| 8 | 8 bölge/pist, hava ve gün-gece döngüsü | Tamamlandı | 8 bölge, 16 rota; seçilen pist oyuna bağlandı, dinamik koşullar doğrulandı |
| 9 | 12 yarış modu ve kuralları | Tamamlandı | 12 mod, özgün hedef/sonuç kuralları, hayalet tur ve düello ödülü doğrulandı |
| 10 | Hikâye, kariyer, patronlar, Türkiye haritası ve diyaloglar | Tamamlandı | 56 etkinlik, kayıt göçü ve Anka finali; TypeScript, web/Android paketleri ve akış senaryoları geçti |
| 11 | Garaj, ekonomi, geliştirme ve mağaza | Tamamlandı | Yarış ödülleri, Altın/XP, alış-satış, dokuz parçada beş seviye yükseltme doğrulandı |
| 12 | Ses, müzik, parçacık efektleri ve fotoğraf modu | Tamamlandı | TypeScript, Expo uyumluluğu, web önizlemesi ve Android JS paketi doğrulandı |
| 13 | Görevler, başarımlar, liderlik ve özel etkinlikler | Tamamlandı | Gece yarısı, Bayram ve ulusal gün etkinlikleri; 16 gizli kestirme |
| 14 | Optimizasyon, test, erişilebilirlik, README ve son düzenleme | Tamamlandı | 23 regresyon testi; özel GLB araç, 3B web sahnesi ve Expo/Android/web paketleri doğrulandı |

## Yeni Talep: Kritik Yön Hatası ve Araç Sistemi
| Aşama | Durum | Not |
|---|---|---|
| 0 – İleri yön sözleşmesi ve gaz/fren | Tamamlandı | Model burnu, fizik, pist ve kamera yönleri eşitlendi; 2 saniyelik gaz ve durduktan sonra geri vites testleri geçti |
| 1 – Dokunmatik/klavye kontrolleri | Doğrulanıp düzeltildi (racermetoku.md Aşama 1) | `src/game/input.ts`: `reverse` girişi eklendi, okunur birleşimde OR ile birleştirilir. `src/game/vehicleMotion.ts`: `createDriveControls` `reverse: false` ile başlatılır. `src/game/physics/arcadePhysics.ts`: geri vites yalnızca durgunlukta ve ayrı reverse tuşuyla girilir; fren asla geri vitese geçmez, sadece yavaşlatır. `src/ui/DrivingScreen.tsx`: klavyede 'R' tuşu = geri, UI'da GERİ butonu eklendi, yardım metni güncellendi. `tsc --noEmit` temiz; input ve physics regresyon testleri geçti (2 önceki hatalı bekleme düzeltildi). |
| 2 – Araç/araç galerisi/fizik | Tamamlandı | Mevcut fizik, 14 ayrı tuning profili, 12 özgün Meshopt GLB, boya/yansıma ve efektler denetlendi; eğimli rampalar ve native araç gövdeleri doğrulandı |
| 3 – Rakipler | Tamamlandı | Yedi farklı AI aracı/kimliği, 8 araçlık grid, geri sayım, sıra-fark HUD'u, sollama/temas/efektler ve native LOD denetlendi; `src/game/DriveScene.web.tsx` `InstancedRaceField`'e instanced AI/trafik arabaları için ön tekerlek direksiyonu eklendi (virajda/şerit değiştirken tekerlekler dönüyor, arabalar artık kaymıyor gibi durmuyor). `tsc --noEmit` temiz, testler geçti. |
| 4 – Pist/çevre | Tamamlandı | İstanbul rotası, gökyüzü/su/şehir/yağmur, pist ayrıntıları ve yol kenarı sahnesi denetlendi; Replit önizlemesi ve web/Android paketleri doğrulandı |
| 5 – Performans | Kısmen doğrulandı | OTO kalite, instancing, LOD, sis, piksel oranı ve yükleme akışı kod/testlerle doğrulandı; orta seviye telefonda 60 FPS ölçümü gerekiyor |
| 6 – Hissiyat/cila | Tamamlandı | Mobil HUD/kamera iyileştirildi; ses (RaceAudioEngine, motor oynatma oranı devre/hıza göre), sonuç ekranı ve kayıt akışları (raceRecords, playerProgress, garage) denetlendi ve doğrulandı; tsc --noEmit temiz. |

## Şu An Yapılan
Aşama 6 mobil HUD/kamera düzeltmeleri: dikey üst çubuk tek satır ve ikon ağırlıklı; TUR, süre, kontrol noktası, sıra ve rakip farkı portre/yatay ekranda çakışmadan gösteriliyor. Sürüş düğmeleri en az 56×56 px; jiroskop ve grafik ayarları duraklat menüsünde. Portre yön uyarısı, küçük öğretici şeridi, safe area ve mobil tarayıcı kaydırma/zoom engelleri eklendi. Takip kamerası ilk karede oyuncuya hizalanıyor ve portre kadrajı genişletildi. Model yükleme kartı yalnızca oyuncu aracı yüklenirken gösteriliyor. Yeniden dağıtıma açık CC0 lisanslı taksi, sokak lambası ve bank GLB'leri web kıyı pistlerine yerleştirildi; kaynak/lisans ve boyut/üçgen testleri eklendi.

Kritik yön hatasının kökü görsel dönüş sözleşmesiydi: fizik ve spline ileri yönü `(sin(heading), -cos(heading))`, ancak `-Z` yönüne bakan GLB/prosedürel araç gövdesine `+heading` uygulanıyordu; web takip kamerasının virajdaki X hedefi de aynı sözleşmeyle uyuşmuyordu. Fizik/pist yönü korundu; araç sarmalayıcısı `-heading` ile döndürülüyor, web/native kamera ve AI araç yönleri eşlendi. Fren, araç durmadan geri vitese geçmiyor. `driveDebug=1` ile geçici ileri ve hız okları gösterilebilir. Aşama 0'da 43/43 test; Aşama 1'de giriş kaynakları ayrı izleniyor, direksiyon simidi ±450° dönüp bırakılınca merkeze yaylanıyor. Gaz, fren, el freni ve nitro her dokunma kimliğini ayrı izliyor; klavye eşlemesi ve jiroskop seçeneği güncel. Aşama 2 denetimi, altı vitesli motor/tork/devir sınırlayıcıyı, yüzey ve iki aks lastik fiziğini, çarpışma/hasarı, 14 farklı araç ayarını ve 12 özgün Meshopt GLB modelini doğruladı. Her GLB 1.5 MB ve 60 bin üçgen sınırının altında; modellerin kaynağı ve lisansı CREDITS.md'de açıklanıyor. İstanbul pistinde eğimi farklı üç rampa var; rampaya düzgün hizada giren araç hız kazanıp açıya göre havalanıyor. Native araç gövdeleri, dört teker, jant ve ayrıntıları geliştirildi. 63/63 regresyon testi, strict TypeScript ve web sürüş önizlemesi geçti. Kod doğrulaması tamamlandı; gerçek iPhone Safari/Android cihaz testi yapılmadı.

Aşama 3 denetimi tamamlandı: yedi AI yarışçısının farklı model dosyaları, ad/renk/numaraları ve yarış ayarları; 8 araçlık başlangıç gridi; 3-2-1/BAŞLA akışı; viraj hız ayarı, sollama ve küçük sürüş hataları; bot-bot/oyuncu temas tepkileri; lastik izi, duman/kıvılcım; sıra/fark HUD'u ve native uzak LOD doğrulandı. Debug üstten görünümünde araçlar çizilmediği için 0% yükleme kartı gösterilmesi düzeltildi. 67/67 test, strict TypeScript, web ve Android JS dışa aktarımları geçti; Replit web sürüş önizlemesi açıldı. Gerçek iPhone/Android cihaz ve Vercel yayını bu ortamda test edilmedi.

Aşama 4 denetimi tamamlandı: İstanbul Boğaz rotası 3.042 km ve 26 kontrol noktası/1.664 örnekle uzun düzlük, S virajı, hairpin ölçeğinde dönüşler ve hafif yükselti içeriyor. Geometri regresyonları saç tokası yarıçapını, S dönüş yönlerini, pist açıklığını ve kesişimsizliği doğruluyor. Web/native yol kenarına prosedürel İstanbul kubbe-minare silueti, lastik yığınları, tribünler ve hız tabelaları eklendi; düşük poligon seyirciler instanced olarak çiziliyor. Hareketli bulut/güneş, Boğaz suyu/vapur/iskele, gece cephe ve sokak lambası ışıkları, yağmur parçacıkları ve ıslak yol malzemesi mevcut sahnede denetlendi. Web sahnesinde model/doku yüklemesi tüm sahneyi askıya almıyor; dokular gelene kadar sahne düz renkli malzemelerle çiziliyor. 74/74 test, strict TypeScript, web ve Android dışa aktarımları geçti. Replit `/drive` önizlemesi ve üstten rota haritası açıldı; normal önizlemede ilk sürüş öğreticisi sahnenin bir kısmını kapatıyor. Önizleme tarayıcısının yazılım WebGL göstergesi 2 FPS'e kadar düştüğünden gerçek cihaz performansı ölçümü sayılmıyor.

Yeni yarış mantığı talebi tamamlandı: Tulpar Prototip İstanbul pistinde 10 saniyede 150 km/saati ve altıncı vitesi görüyor; bariyer teması yinelenen hasar üretmiyor, beş saniye sıkışan araç piste toparlanıyor ve geçersiz sayısal durum güvenli harekete dönüyor. Kontrol kapıları yalnızca doğru sırada ve ileri yönde sayılıyor; kestirme kontrol kapısı veya finiş çizgisi atlatamıyor. Başlangıç gridi yarışçı sayısına uyuyor, sıra ve rakip farkı yumuşatılıyor. Geri sayımda kontroller kilitli; duraklat/devam yarış durumunu koruyor, yeni yarış sıfırlanıyor. Kariyer, garaj ve ekonomi kayıt akışları değiştirilmedi. Node 24 altında 88/88 test, strict TypeScript ve çalışan web önizlemesi doğrulandı; fiziksel telefon testi yapılmadı.

Kullanıcının Vercel ekran görüntülerindeki araçların suyun altında görünme nedeni bulundu: İstanbul yol örneklerinin %49,4'ü sabit -0,22 m su düzleminin altındaydı; başlangıç gridi yaklaşık -0,54 m kotundaydı. Kıyı sahnelerinde su artık pistin en alçak noktasından 1,5 m aşağıda; terrain tabanı ve Boğaz vapurları aynı su seviyesine bağlı. İstanbul pisti ve başlangıç gridinin tamamının su üstünde kaldığını doğrulayan regresyon testi eklendi. 89/89 test, strict TypeScript ve Replit web önizlemesi geçti; Vercel'e push/yayın yapılmadı.

## Sıradaki Adım
1. Aşama 6 (Hissiyat/cila) tamamlandı; sonraki eksik aşama Aşama 5 (Performans) — orta seviye gerçek telefonda 60 FPS ölçümü gerekli (bu ortamda gerçek cihaz FPS testi yapılamıyor).
2. Gerçek iPhone Safari çoklu dokunma/jiroskop testi ve Vercel yayını bu ortamda doğrulanmadı.
3. Yarış ve kıyı suyu düzeltmeleri yerel commit'lerde saklı; bu oturumda GitHub push'u veya Vercel yayını yapılmadı.

## Tamamlanan Özellikler
- Mobil yarış HUD'u tek satırlı kompakt üst çubuk, çakışmayan tur/süre/kontrol/sıra/fark panelleri, 56×56 px üzeri sürüş düğmeleri ve portre yön uyarısıyla düzenlendi.
- Web takip kamerası ilk karede doğrudan oyuncu aracına hizalanır; mobil portre için sahne kadrajı genişletildi ve araç yükleme kartı oyuncu modeline bağlandı.
- Web kıyı pistlerine CC0 lisanslı taksi, sokak lambası ve bank GLB'leri eklendi; tüm varlıklar 100 KB ve 1.500 üçgen sınırının altında.
- Expo SDK 58 + React Native/TypeScript proje iskeleti ve Expo Router giriş akışı.
- Yatay yön, TULPAR splash/ikon/vektör amblem ve Replit web önizlemesi.
- Native 3B sahne kodu Android için paketlendi; web fallback'i tarayıcıda açıldı.
- FPS göstergesi eklendi.
- Strict TypeScript ve Expo bağımlılık uyumluluk kontrolleri geçti.
- Tulpar Prototip için kodla oluşturulmuş gövde, cam, far, stop, jant, ayna ve spoyler.
- 60 Hz sabit adımlı temel hızlanma, fren, yön ve yol sınırı hareketi.
- Takip, uzak ve kaput kamera açıları; basılı tutmalı dokunmatik sürüş düğmeleri.
- Native eğim sensörü direksiyonu; web deneme alanında klavye ve dokunmatik kontroller.
- Aşama 2 web ekranı tarayıcıda, Android JavaScript paketi Metro ile doğrulandı.
- Tork eğrisi, devir göstergesi ve altı ileri otomatik şanzıman.
- Yüzeye bağlı lastik tutuşu/slip angle, el freni drifti, drift skoru ve kombo.
- Nitro tüketimi ve dolumu; drift, slipstream ve yakın geçiş bonus girdileri.
- Aerodinamik sürükleme/downforce, yay-sönümlemeli gövde hareketi ve havada direksiyon etkisi.
- Bariyer hasarı, yeniden kullanılabilir araç çarpışma tepkisi ve test pistindeki üç atlayış rampası.
- Test pistinde asfalt, ıslak asfalt, çakıl, kar/buz, kum, çim ve ıslak traverten zeminleri.
- Sürüş HUD'unda vites, RPM, nitro, hasar ve aktif yüzey; mobil/web el freni ve nitro kontrolleri.
- Fizik senaryoları, TypeScript, web paketi ve Android JavaScript paketi doğrulandı.
- Sürüş düzeltmesi 2. adım: direksiyon yumuşatması ve hız duyarlı açı; 0–100 km/sa 4,4 sn, 200+ km/sa, %35 nitro hız rezervi, fren ve geri vites test edildi.
- Mobil sürüşte ±450° dönen ve bırakılınca merkeze dönen simit direksiyon; gaz/fren/el freni/nitro çoklu dokunuşu, beş alanlı giriş modülü ve sağ üstte kompakt FPS/grafik kontrolleri.
- Kapalı centripetal Catmull–Rom spline üzerinde 3.042 km İstanbul Boğaz Gecesi pisti; 26 kontrol noktası, 1.664 örnek, uzun düzlük/S virajı/hairpin dönüşleri, 3 kontrol kapısı ve 14 m yol genişliği.
- Otomatik pist denetimi kendi üstünden geçen çizgileri, dar paralel bölümleri ve 35 m'den sıkı virajları reddeder; 16 bölgesel rota aynı 3 km hedefi kullanır.
- Web/native yol mesh'lerinde asfalt UV'leri, ayrık yol/kerb/çizgi yükseklikleri, dışarı taşınmış korkuluklar, tam genişlik damalı çizgi ve TULPAR başlangıç kapısı bulunur.
- `?debug=1` temiz üstten pist görünümünü açar; regresyon testleri kesişim ve yakın paralel bölüm hatalarını doğrular.
- Native 3B ile web fallback pist çizgisi, başlangıç çizgisi, kerbler, bariyerler, köprü ve şehir siluetleri.
- Tulpar hızlanması, geçerli tur/kontrol kapısı hesabı, kestirme koruması, dinamik yarış gridi, sıra/fark kararlılığı, sıkışma kurtarma ve yarış duraklatma/devam/sıfırlama davranışı doğrulandı.
- Kıyı pistlerinde su seviyesi pistin en alçak noktasının altına alınır; arazi tabanı ve Boğaz vapurları su seviyesiyle eşlenir, başlangıç gridi su altında kalmaz.
- Sürüş fiziği piste bağlandı; ıslak yol bölümü, bariyer çarpışması/hasarı, tur süresi, en iyi tur ve yarış bitişi.
- Pist oluşturucu geçersiz yol genişliği, tur sayısı, yüzey aralığı ve rampa girdilerini açık hata ile reddeder.
- İlk sürüş öğreticisi, AsyncStorage tamamlanma kaydı, 3-2-1/başla geri sayımı ve yarış kontrollerinin kilidi.
- Native sürüş HUD'unda pist minimap'i ve analog/dijital hız göstergesi; web fallback'te tam pist haritası.
- Duraklat/devam/yeniden başlat akışı ve bitiş sonuçları: toplam süre, en iyi tur, drift puanı ve hasar.
- Tur, yarış toplam süresi, yarış bitişi ve bitiş sonrası frenleme için sabit adımlı fizik senaryosu doğrulandı.
- Yedi AI yarışçı zorluk/kişilik profilleriyle çalışır; pist eğrisinde hız ayarlar, şerit tercihini korur ve önündeki araca göre sollar veya hızını düşürür.
- Üç sivil trafik aracı (dolmuş, kamyonet ve sedan) pistte farklı hızlarda ilerler; AI ve trafik oyuncuyla çarpışma tepkisine girer.
- Rakip/trafik arkasında hizalanma fizik motoruna slipstream girdisi verir; yakın geçiş nitro doldurur ve kısa HUD bildirimi gösterir.
- Yarış sırası 8 katılımcı üzerinden hesaplanır; HUD, minimap ve sonuç kartında gösterilir.
- Aşama 6 AI, trafik, sıra hesabı, slipstream ve yakın geçiş senaryoları çalıştırıldı; web ve Android paketleri üretildi.
- On dört Türkçe isimli araç profili sınıf, sürüş istatistikleri, çekiş ve yıldızla açılma eşiği içerir.
- Garajdan araç seçimi ve altı boya rengi cihazda saklanır; seçilen aracın rengi ve hız/ivme/fren/tutuş/nitro/ağırlık ayarları sürüşe uygulanır.
- Coupe, muscle, rally ve hyper gövde varyantları prosedürel 3B sürüş aracında farklı biçim, renk ve ayrıntılarla çizilir; web fallback seçili araç rengini gösterir.
- Garaj ve seçili araç akışı için 14 profil, hız sınırı ve farklı ivme davranışı senaryoları doğrulandı; web ve Android paketleri üretildi.
- Sekiz bölge için iki prosedürel kapalı rota (toplam 16 pist), bölge açıklamaları, yüzey temaları ve ışık profilleri tanımlandı.
- Ana menüden erişilen bölge seçimi; rota uzunluğu/tur sayısı, başlangıç havası ve zaman ayarını yarışa iletiyor.
- Yağmur, sis, kar, toz ve rüzgâr seçimi araç tutuşu ile sahne renk/sis/ışık ayarlarına uygulanıyor; yarış içinde hava 45 saniyede bir ilerliyor.
- Yarış içi zaman gündüz, gün batımı ve gece arasında 60 saniyede bir ilerliyor; sabit koşul seçeneği değişimi kapatıyor.
- Web fallback ve Android JavaScript paketleri üretildi; 8 bölge/16 pist sayısı, her bölgede iki rota ve dinamik/sabit koşul adımları doğrulandı.
- Bölge/pist seçiminden sonra 12 yarış modu seçilebilir; katalogdaki her modun kuralları 60 Hz oyun döngüsünde ayrı değerlendirilir.
- Klasik, sprint, elenme, zamana karşı, drift, sınırsız nitro, düello, radar, trafik koşusu, hayatta kalma, kervan ve peşinde modları için farklı bitiş/hedef kuralları eklendi.
- Zamana karşı modu pist başına kişisel rekor örneklerini saklar ve eski turu hayalet araç/harita işareti olarak oynatır.
- Düello zaferi Karayel RS'yi yerel garaj açılımlarına ekler; kervan ve trafik modları yoğun sivil araçlar ile prosedürel kamyonlar kullanır.
- Mod seçimi, yarış HUD'u ve sonuç ekranı doğrulandı; kural senaryoları, TypeScript, Expo uyumluluk kontrolü, web ve Android paketleri geçti.
- Her bölgede altı ön etap ve bir patron düellosu ile 56 etkinliklik kesintisiz kariyer zinciri; etkinlik başına pist, mod, diyalog ve yıldız ödülü.
- Sekiz kurgu patronu için kişiye özgü replikler, araçlar, özel yarış kuralı açıklamaları ve AI sürüş ayarları; son patron Anka.
- İlk kariyer açılışında görünen, haritadan yeniden açılabilen hikâye girişi; tamamlama kaydı cihazda saklanır.
- Kariyer ekranında Türkiye haritası, bölge kilitleri, yedi etaplık ilerleme, diyalog/briefing ve yıldız toplamı.
- Yarış zaferi etkinlik ilerlemesini ve garaj yıldızlarını açar; başarısızlık ilerlemeyi kaydetmez; final düellosu kupa kapanışını gösterir.
- Önceki kariyer kaydı sürüm 2'ye yükseltilirken tamamlanmış eski patron zaferlerinin yeni önkoşulları ve karşılık gelen yıldızları korunur.
- Aşama 10 senaryoları: 56 etkinlik/8 bölge, sıra-kilit kuralları, 72 toplam yıldız, eski kayıt göçü ve hikâye kaydı geçti; TypeScript, Expo uyumluluk kontrolü, web ve Android paketleri geçti.
- Yarış bitiminde derece, drift puanı ve hasara göre Altın/XP hesaplanır; ödül ve yeni sürücü seviyesi cihazda saklanır ve sonuç ekranında gösterilir.
- Garaj 14 araç için satın alma ve satış akışını sunar; Tulpar Prototip satılamaz, seçili araç satışa kapalıdır.
- Motor, turbo, şanzıman, fren, lastik, süspansiyon, aerodinamik, nitro ve hafifletme araç başına beş seviyede yükseltilir; değerler yarış fiziğine uygulanır.
- Boya, satın alınabilir gövde desenleri ve jantlar saklanır; native 3B önizleme ve web SVG fallback'i çalışır.
- Aşama 11 doğrulaması: strict TypeScript, Expo bağımlılık uyumluluk kontrolü, web önizleme ve Android JavaScript paketi geçti.
- Sentezlenmiş motor/müzik/efekt sesleri yarışa bağlandı; ses seviyeleri ve sessiz tercihi cihazda saklanıyor.
- Drift dumanı, nitro alevi ve çarpışma kıvılcımları eklendi; web fallback için sade efektler üretildi.
- Fotoğraf modu kamera/renk ayarları, native galeri kaydı ve web PNG indirmesiyle tamamlandı.
- Aşama 12 doğrulaması: strict TypeScript, Expo bağımlılık uyumluluğu, web önizlemesi ve Android JavaScript paketi geçti.
- Üç günlük ve üç haftalık görev, günlük giriş ödülü ve artan giriş serisi cihazda saklanır; tekrar giriş aynı gün ikinci ödül vermez.
- Yarış bitişi günlük/haftalık görevleri, yarış istatistiklerini, 58 başarımı, etkinlik koşullarını ve pist başına yerel tur/drift sıralamasını günceller.
- Başarım, görev ve etkinlik ödülleri tek seferlik makbuzlarla verilir; yerel sıralama son 100 yarış kaydını kullanır.
- Dört mevsim etkinliği yanında yerel saate bağlı 22.00–02.00 Gece Yarısı Yarışı, her yıl 30 Ağustos ve 29 Ekim ulusal gün yarışları ve Diyanet'in 2026–2030 Bayram tarihlerini kapsayan etkinlikler.
- Cumhuriyet/Zafer günü yarışlarında kırmızı-beyaz bayraklı pist flamaları; Bayram rotalarında sade kırmızı-altın yol süsleri gösterilir.
- 16 pistin her birinde iç şeritten tetiklenen gizli kestirme: 60 Hz yarış ilerlemesi hızlanır, nitro dolar; ilk keşifte 100 Altın/60 XP bir kez verilir.
- Yarış merkezinde ilk tamamlama sonrasında açılan bölgesel kestirme ipuçları ve keşif kayıtları.
- Aşama 13 senaryoları: görev sayısı ve kararlılığı, 58 başarım, günlük giriş serisi, yinelenen yarış kaydının engellenmesi, mevsim/takvim etkinlikleri, Bayram tarih aralıkları, ödül tekilliği ve kestirme keşif/kazancı doğrulandı.
- Aşama 13 doğrulaması: strict TypeScript, Expo bağımlılık uyumluluğu, web ve Android dışa aktarımları, Replit web önizlemesi ve tarayıcı konsolu kontrol edildi.
- Aşama 14 için 21 Node.js regresyon testi eklendi; fizik, AI/trafik, tur sayacı, kariyer/oyuncu kaydı, eski kayıt göçü, ekonomi, takvim etkinlikleri ve gizli kestirmeler kapsanıyor.
- AI/trafik simülasyonunda kare başına yinelenen dizi birleştirme, filtreleme ve sıralama kaldırıldı; native 3B çizim çözünürlüğü uzun süre düşük FPS'de azaltılıp toparlanınca geri yükseltiliyor.
- Ses sessize alma ve fotoğraf filtresi kontrolleri ekran okuyucu durum/etiketleriyle tamamlandı.
- README.md kurulum, Expo Go, tüm oyun sistemleri, kontroller, test komutları ve doğrulanmamış cihaz özellikleriyle güncellendi.
- Aşama 14 doğrulaması: 21/21 test ve strict TypeScript geçti. Önceki Vercel kilit düzeltmesiyle 626 paket doğrudan HTTPS npm adresinden `npm ci` ile kuruldu; taşınabilirlik regresyon testi geçti.
- Replit web sürüşünde 2B SVG yerine gerçek 3B WebGL sahnesi kullanılıyor; gerçek pist fiziği, AI rakipler, trafik, yağış/kar parçacıkları, bölgesel çevre ve kamera aynı yarış kayıtlarına bağlı.
- TULPAR için harici model kullanmadan 26 birleştirilmiş PBR mesh, 9 materyal ve tekerlek pivotları içeren GLB üretildi; Python kaynak oluşturucusu ve varlık doğrulama testi eklendi.
- Web sahnesi performansı için çevre nesneleri ve rakip araçlar instanced mesh ile çiziliyor; çizim ölçeği düşük kare hızında adaptif olarak düşüyor.
- Web/native performans ayarlarında otomatik ve elle seçilen düşük/orta/yüksek kalite, 40 FPS altında otomatik kademe düşürme, en fazla 2x piksel oranı, sınırlı gölge haritaları, mesafe sis/kısması ve sabit 60 Hz simülasyon bulunuyor. 41/41 test, strict TypeScript, Expo uyumluluğu ve web/Android dışa aktarımları geçti.
- Kullanıcı geri bildirimi sonrası İstanbul başlangıç koşulları gündüze alındı, prosedürel bina yüzeyi ve ufuk düzenlendi, mobil ana/kariyer/sürüş ekranları yeniden akıtıldı; geri sayımda sürüş kontrollerinin kilitli olduğu açıkça belirtiliyor. 23 regresyon testi ve TypeScript kontrolü geçti.
- İstanbul ve Ankara sürüş sahnelerinde yol kenarı şehir dokusu yoğunlaştırıldı; İstanbul'da pencereli cepheler, evler ve banklı yürüyüş yolları olan parklar, doğal taçlı ağaçlar çiziliyor. Native sürüş sahnesinde de şehir çevresi 40 bölgesel nesneyle dolduruldu.
- Web ve native takip kameralarında bakış hedefi yumuşatıldı; native görüş açısı hız ve nitroya göre genişliyor.
- Aşama 4 çevre güncellemesi: native/web pistinde İstanbul kubbe-minare silueti ve yol kenarı lastik bariyerleri; web'de doku/model yüklenirken boş sahne yerine çevre ve yolun hemen çizilmesi.
- Üç kontrol noktasına düşük poligon tribünler ve 40/60/80 hız tabelaları eklendi; yerleşim testleri yol yüzeyinin dışında kaldıklarını doğruluyor.

## Bilinen Hatalar ve Eksikler
- Expo Go'da gerçek cihaz ve eğim sensörü testi henüz yapılmadı.
- Native 3B görünüm Expo Go ile gerçek cihazda henüz doğrulanmadı.
- Dönen direksiyonun ve çoklu dokunmanın gerçek iPhone Safari davranışı, ayrıca jiroskop izni gerçek cihazda doğrulanmadı.
- Replit GitHub bağlantısı kopuk; yerel commit push edilemiyor, bağlantı yenilenince tekrar denenmeli.
- Native fotoğraf kaydı, GL sahne yakalama izinleri ve ses oynatımı gerçek cihazda doğrulanmadı.
- WebGL sahnesi tarayıcı önizlemesinde görüntülendi; WebGL desteklemeyen eski tarayıcılarda sahne çalışmaz.
- Replit görsel denetim tarayıcısı yazılım WebGL fallback'i kullandığı için FPS göstergesi 2'ye kadar indi; bu değer gerçek cihaz FPS ölçümü değildir.
- Proje Node.js 24 çalışma zamanına hizalandı; bu, Expo 58 ve React Native 0.88'in Node.js >=22.13.0 gereksinimini karşılar.
- Expo uyumluluk aracı kurulu `expo@58.1.0` ve `expo-router@58.0.33` için sırasıyla `58.1.1` ve `58.0.34` bekliyor; web dışa aktarımı başarılı, bağımlılık yaması uygulanmadı.
- Grafik kalite seçimi otomatik/düşük/orta/yüksek olarak mevcut; orta seviye telefonda gerçek FPS davranışı henüz ölçülmedi. Haptik, özel kontrol hassasiyeti/ölü bölge, renk körlüğü paleti, büyük yazı anahtarı ve dil seçimi henüz yok; README'de sınırlar açıkça belgelenmiştir.
- Diyanet'in tarih tablosu Bayram etkinlikleri için 2026–2030 aralığında tanımlı; 2030 sonrasının tarihleri eklenmedi.

## Mimari Kararlar
- Expo SDK 58.1.0, React Native 0.88.1 ve React 19.3.0: güncel Expo 58 uyumlu temel.
- Expo Router ile dosya tabanlı ekranlar; `src/app` altında route'lar.
- Native 3D için React Three Fiber ve expo-gl; Replit web sürüşü için React Three Fiber WebGL ve platforma özel sahne dosyası.
- Uygulama yatay ekran için yapılandırılır; fizik, UI ve oyun verileri ayrı modüllerde tutulur.
- Sürüş girdileri ve hareket durumu kare döngüsünde mutable ref olarak tutulur; hız göstergesi 10 Hz güncellenir.
- React Native 0.88.1'in motor gereksinimini karşılamak için Node.js 24 kullanılır.
- Fizik ayarları `src/constants/vehiclePhysics.ts` içinde; oyun döngüsü 60 Hz sabit adımlı arcade-sim integrasyonuyla çalışır.
- Araç çarpışma tepkisi fizik modülünde bağımsızdır; AI/trafik gövdeleri eklendiğinde ortak kullanılabilir.
- Yarışçı ve trafik durumu oyun döngüsünde mutable ref'te tutulur; HUD telemetrisi 10 Hz'de okunur.
- Oyuncu slipstream ve yakın geçiş girdileri yarış alanındaki göreli mesafe/şerit hizasından hesaplanıp mevcut nitro fiziğine bağlanır.
- Araç kataloğu `VehicleTuning` profilleri kullanır; sürüş fiziği azami hız, ivme, fren, tutuş, nitro ve ağırlığı seçilen profilden alır.
- Kapalı spline mesafesi tek yarış ilerleme kaynağıdır; fizik, yüzey seçimi, kontrol noktaları ve tur hesabı aynı kümülatif mesafeyi kullanır.
- AsyncStorage'ın Expo SDK 58 uyumlu 2.2.0 sürümü ilk sürüş öğreticisinin tamamlanma bilgisini kalıcı tutar.
- Yarış modu kuralları render katmanından ayrı, sabit simülasyon adımında çalışır; pist başına hayalet turu ve düello araç açılımı yerel AsyncStorage kayıtlarıdır.
- Kariyer verisi her bölge için altı ön etap ve bir patron düellosunu tek bağımlılık zincirinde tutar; eski kariyer kayıtları sürüm 2 biçimine taşınırken tamamlanmış patronların yeni önkoşulları eklenir.
- Garaj ilerlemesi sürümlü AsyncStorage kaydıdır; araç geliştirmeleri araca göre saklanır ve sürüş başında fizik ayarlarına uygulanır.
- Yarış sesi miksajı master/müzik/efekt kanallarına ayrılır; seviye ve sessiz tercihi AsyncStorage'da saklanır.
- Fotoğraf kaydı platforma göre ayrıdır: native galeride MediaLibrary, web'de PNG indirmesi; ekran yakalanırken HUD gizlenir.
- Araç yön sözleşmesi: heading, dünya `-Z` ekseninden `+X` yönüne ölçülür; fizik/pist ileri vektörü `(sin(heading), -cos(heading))`, sağ vektör `(cos(heading), sin(heading))`. Araç modellerinin burnu yerel `-Z` olduğundan model sarmalayıcısının Y dönüşü `-heading` olmalıdır; pozitif throttle ileri ivmedir, fren durdurur, araç durduktan sonra basılı kalan fren geri vitesi seçer.

## Önemli Dosyalar
| Yol | Görevi |
|---|---|
| `App.tsx` | Uygulama giriş ekranı |
| `src/game/GameScene.native.tsx` | Native 3D test sahnesi |
| `src/game/GameScene.web.tsx` | Web önizlemesi için güvenli sahne |
| `src/game/DriveScene.native.tsx` | Prosedürel araç ve native test pisti |
| `src/game/DriveScene.web.tsx` | Etkileşimli web sürüş fallback'i |
| `src/game/performanceQuality.ts` | Otomatik grafik kalite kademeleri ve performans profilleri |
| `src/game/track/splineTrack.ts` | Kapalı spline, pist örnekleme, yüzey ve bariyer sınırları |
| `src/game/track/istanbulBogazGecesi.ts` | İstanbul rotası, kontrol noktaları ve yüzey/rampa tanımı |
| `src/game/track/FreeRoadsideAssets.tsx` | CC0 yol kenarı GLB'lerinin pistlere yerleşimi |
| `src/data/regions.ts` | Sekiz bölge profili ve 16 rota kataloğu |
| `src/data/career.ts` | 56 kariyer etkinliği, sekiz patron, diyalog ve hikâye metinleri |
| `src/game/track/environment.ts` | Hava, zaman ve yarış koşulu geçişleri |
| `src/ui/RegionSelectScreen.tsx` | Bölge/pist seçimi ve başlangıç koşulları |
| `src/ui/ModeSelectScreen.tsx` | 12 yarış modunun seçimi ve yarışa geçiş |
| `src/ui/CareerScreen.tsx` | Türkiye kariyer haritası, etkinlik akışı ve ilerleme |
| `src/ui/CareerStoryOverlay.tsx` | İlk açılış ve tekrar izlenebilir hikâye girişi |
| `src/store/careerProgress.ts` | Kariyer yıldızları, etap sonuçları ve kayıt geçişi |
| `src/data/economy.ts` | Yarış Altın/XP ödülleri ve sürücü seviyeleri |
| `src/data/vehicleUpgrades.ts` | Dokuz geliştirme türü, seviye maliyeti ve yükseltilmiş araç ayarları |
| `src/store/garage.ts` | Garaj ilerlemesi, Altın/XP, alış-satış, kozmetik ve parça kayıtları |
| `src/ui/GarageScreen.tsx` | Araç mağazası, önizleme, kozmetik ve parça geliştirmeleri |
| `src/ui/RaceOverlays.tsx` | Yarış sonucu, ekonomi ödülü ve sürücü seviyesi bildirimi |
| `src/data/progression.ts` | Günlük/haftalık görevler, 58 başarım ve mevsim etkinliği kataloğu |
| `src/game/track/splineTrack.ts` | Spline pist geometrisi ve gizli kestirme tanımları |
| `src/store/playerProgress.ts` | Günlük giriş, yarış istatistikleri, görev/başarım ilerlemesi ve yerel sonuç geçmişi |
| `src/ui/ProgressHubScreen.tsx` | Görev, başarım, yerel sıralama ve etkinlik ekranları |
| `tests/` | Fizik, AI, tur, ilerleme kayıtları, ekonomi ve kariyer için regresyon testleri |
| `tests/helpers/register-typescript.cjs` | Node testlerinde TypeScript modülleri ve geçici AsyncStorage taklidi |
| `src/data/raceModes.ts` | Mod kataloğu, oyuncu/rakip/trafik ayarları ve hedef tanımları |
| `src/game/modes/raceModeEngine.ts` | Mod kuralları, hedef takibi, hayalet turu ve sonuç kararı |
| `src/game/ai/raceField.ts` | AI yarışçıları, sivil trafik, slipstream, yakın geçiş ve oyuncu sıralaması |
| `src/data/aiRacers.ts` | Yedi AI yarışçı için hız, zorluk ve kişilik profilleri |
| `src/data/vehicles.ts` | 14 araç, istatistik, gövde sınıfı, boya paleti ve açılma eşiği |
| `src/store/garage.ts` | Araç/boya seçimi ve kariyer yıldızı için yerel kayıt |
| `src/store/raceRecords.ts` | Pist başına zamana karşı hayalet tur kaydı |
| `src/ui/GarageScreen.tsx` | Araç listesi, kilit durumu, istatistik ve boya garajı |
| `src/ui/TrackMinimap.tsx` | Native HUD pist haritası |
| `src/ui/RaceOverlays.tsx` | Öğretici, geri sayım, duraklatma ve sonuç ekranı |
| `src/ui/AnalogSpeedometer.tsx` | HUD analog hız göstergesi |
| `src/game/vehicleMotion.ts` | Temel hareket modeli ve sürüş girdileri |
| `src/game/physics/arcadePhysics.ts` | Motor, vites, tutuş, drift, nitro ve çarpışma hesapları |
| `src/audio/RaceAudioEngine.ts` | Yarış sesleri, olay tetikleri ve ses miksi |
| `src/audio/generateAudioAssets.cjs` | Kodla sentezlenen WAV efektlerinin üretimi |
| `src/ui/PhotoModePanel.tsx` | Fotoğraf kamerası, filtreler ve çekim kontrolü |
| `src/ui/RaceAudioSettingsPanel.tsx` | Ses kanalı seviyeleri ve sessize alma |
| `src/utils/capturePhoto.*` | Native galeri kaydı ve web PNG indirme |
| `src/constants/vehiclePhysics.ts` | Ayarlanabilir araç fiziği ve yüzey profilleri |
| `src/app/index.tsx` | Expo Router ana rotası |
| `src/app/drive.tsx` | Sürüş deneme alanı rotası |
| `src/ui/LandingScreen.tsx` | TULPAR başlangıç görünümü |
| `src/ui/DrivingScreen.tsx` | Sürüş HUD'u, kamera ve kontroller |
| `src/components/FpsCounter.tsx` | Kare hızı göstergesi |
| `app.json` | Expo kimliği, yatay yön, ikon ve splash ayarları |
| `assets/tulpar-mark.svg` | Kodla hazırlanmış kanatlı at amblemi |

## Çalıştırma Notları
- Replit web önizlemesi: `npm run start:web`
- Expo/React Native 0.88 için Node.js 24 çalışma zamanı kullanılır.
- Expo Go (internet tüneli): `npm run start:expo-go`, QR kodu Expo Go ile tara.
- Yatay yön ve native splash ayarları kurulum sonrasında yeni bir native uygulama derlemesinde görünür; Expo Go kendi splash ekranını gösterir.
- TypeScript kontrolü: `npm run typecheck`

## Oturum Günlüğü
- 2026-11-29 – Aşama 1 tamamlandı; Expo, marka başlangıç ekranı, native 3D paketi, web fallback ve Replit çalıştırma akışı kuruldu.
- 2026-11-29 – Aşama 2 tamamlandı; prosedürel araç, sürüş alanı, kamera ve kontroller eklendi, web ve Android paketleri doğrulandı.
- 2026-11-29 – Aşama 3 tamamlandı; otomatik şanzıman, yüzey fiziği, drift/nitro, çarpışma/hasar, süspansiyon ve atlayış doğrulandı.
- 2026-11-29 – Aşama 4 tamamlandı; İstanbul spline pisti, bariyer/kerb çarpışması, 3 tur ve tur süreleri uygulandı, TypeScript ve fizik senaryoları geçti.
- 2026-11-29 – Aşama 5 tamamlandı; ilk sürüş öğreticisi, geri sayım, minimap, duraklatma, yeniden başlatma ve yarış sonuçları doğrulandı.
- 2026-11-30 – Aşama 6 tamamlandı; AI şerit/sollama, sivil trafik, slipstream/yakın geçiş, minimap ve sonuç sırası doğrulandı; web ve Android paketleri üretildi. Push kullanıcıda.
- 2026-11-30 – Aşama 7 tamamlandı; 14 araç profili, seçilebilir başlangıç aracı, kalıcı boya, sınıfa göre prosedürel gövde ve araca bağlı sürüş ayarları doğrulandı. Push kullanıcıda.
- 2026-11-30 – Aşama 8 tamamlandı; sekiz bölge ve 16 rota ana menüden seçilebilir hale getirildi, yarış hava/zaman geçişleri piste ve sürüş fiziğine bağlandı; web ve Android paketleri doğrulandı.
- 2026-11-30 – Aşama 9 tamamlandı; 12 yarış modu, mod hedefleri/sonuçları, kişisel hayalet turu ve düello araç ödülü eklendi; kural senaryoları ile web/Android paketleri doğrulandı.
- 2026-11-30 – Aşama 10 tamamlandı; 56 etkinlik, sekiz patron, hikâye girişi, ilerleme/kayıt göçü ve Anka finali eklendi; TypeScript, web/Android paketleri ve senaryolar geçti.
- 2026-11-30 – Aşama 11 tamamlandı; yarış ödülleri ve Altın/XP, araç alış-satışı, kozmetik mağazası ve dokuz parçada beş seviyeli yükseltme bağlandı; TypeScript, Expo uyumluluğu, web önizlemesi ve Android paketi doğrulandı.
- 2026-11-30 – Aşama 12 başlatıldı; ses motoru yarış akışına bağlandı, ses ayarları saklanır hale getirildi, fotoğraf modu ve olay tabanlı native/web efektleri eklendi. Paket doğrulaması sürüyor.
- 2026-11-30 – Aşama 12 tamamlandı; ses, efekt ve fotoğraf akışları TypeScript, Expo uyumluluğu, web önizlemesi ve Android JavaScript paketiyle doğrulandı.
- 2026-11-30 – Aşama 13 tamamlandı; görev, günlük giriş serisi, 58 başarım, yerel sıralama ve mevsim etkinlikleri senaryolarla doğrulandı; TypeScript, Expo uyumluluğu, web/Android dışa aktarımları ve Replit önizlemesi geçti.
- 2026-11-30 – Aşama 14 tamamlandı; 15 regresyon testi, AI döngüsü optimizasyonu, adaptif native çizim çözünürlüğü, erişilebilir kontrol etiketleri ve güncel README doğrulandı; TypeScript, Expo, web ve Android kontrolleri geçti.
- 2026-11-30 – Vercel npm install hatasının nedeni olan 626 Replit iç registry adresi taşınabilir HTTPS npm adreslerine çevrildi; sürüm/integrity değerleri korundu ve kilit dosyası testi eklendi.
- 2026-11-30 – Yerel saatli Gece Yarısı Yarışı, 2026–2030 Bayram rotaları ve 30 Ağustos/29 Ekim süslemeleri eklendi; tarih aralıkları Diyanet takviminden doğrulandı.
- 2026-11-30 – 16 pistte iç çizgi kestirmeleri, nitro/ilerleme bonusu, tek seferlik keşif ödülü ve rota ipuçları eklendi; 21 regresyon testi ve strict TypeScript kontrolü geçti.
- 2026-11-30 – Replit tarayıcı sürüşü gerçek 3B WebGL sahnesine geçirildi; özgün TULPAR GLB aracı, bölge çevreleri ve instanced AI/traffic araçları eklendi, model varlığı testi ve strict TypeScript kontrolü geçti.
- 2026-11-30 – Ana menüden yarış HUD'una kadar açık tema, daha okunaklı kartlar ve basılı/etkin tuş durumları uygulandı; web ve native araç önizlemeleri 3B, pist ışığı ve asfaltı aydınlık hale getirildi.
- 2026-11-30 – Sekiz bölgenin tüm hava/zaman birleşimlerinde gökyüzü parlaklığı regresyon testi eklendi; strict TypeScript ve 24/24 test geçti, Replit önizlemesi temiz açıldı.
- 2026-11-30 – Yarış pisti merkez çizgisi 3.159 km'lik kesintisiz bir halkaya yenilendi; 16 rotada örnekleme, viraj yarıçapı, kesişim ve yol açıklığı test edildi; üstten debug ekranı görüntülendi.
- 2026-11-30 – Direksiyon girdisi yumuşatıldı ve hız arttıkça tekerlek açısı azaltıldı; 0–100 km/sa hızlanma, 200+ km/sa azami hız, %35 nitro rezervi, geri vites, 32/32 regresyon testi, strict TypeScript, web dışa aktarımı ve iki yarış ekranı görüntüsü doğrulandı.
- 2026-11-30 – Mobil direksiyon butonları analog joystick ile değiştirildi; gaz/fren etkileşimi ve HUD çakışmaları düzeltildi, İstanbul'da yol kenarı ev/ağaç/şehir yoğunluğu artırıldı; TypeScript ve 34/34 test geçti, Replit web önizlemesi açıldı.
- 2026-12-01 – Şehir rotalarına pencereli cepheler, evler, küçük parklar ve daha doğal ağaçlar eklendi; web/native kamera takibi yumuşatıldı. TypeScript, 34/34 test, Android dışa aktarımı ve web önizlemesi geçti.
- 2026-12-02 – İstek notundaki performans temeli doğrulandı; otomatik kalite kademeleri ve 40 FPS eşiği, sabit adım fiziği ve sahne optimizasyonlarıyla birlikte 41/41 test, strict TypeScript, Expo uyumluluğu, web/Android dışa aktarımları ve çalışan Replit önizlemesi kontrol edildi. Gerçek telefon FPS testi bekliyor.
- 2026-12-02 – GitHub push ön kontrolü, Replit GitHub bağlantısı kopuk olduğu için reddedildi; yerel ilerleme kaydı hazır, uzak depoya gönderim bağlantı yenilendikten sonra tamamlanmalı.
- 2026-12-02 – Yeni araç talebinin Aşama 0'ı tamamlandı: `-Z` model burnu, fizik/pist yönü ve takip kamerası eşitlendi; fren durmadan geri vitese geçmiyor. İleri vektör ve fren/geri vites regresyonlarıyla 43/43 test ve TypeScript geçti; Aşama 1 sırada.
- 2026-12-02 – Aşama 1 tamamlandı: joystick, ±450° dokunmatik direksiyon simidiyle değiştirildi; bütün pedallar ayrı dokunma kimliklerini izliyor. Giriş arayüzü yalnızca direksiyon/gaz/fren/el freni/nitro veriyor; Space el freni, Shift nitro. 49/49 test, strict TypeScript, web dışa aktarımı ve Replit sürüş önizlemesi geçti. Gerçek iPhone Safari ve Vercel yayını doğrulanmadı.
- 2026-12-02 – Aşama 1 yerel commit ve GitHub push işlemleri başarıyla tamamlandı.
- 2026-12-02 – Aşama 0 mevcut yön sözleşmesi ve fren/geri vites testleriyle yeniden doğrulandı. Web sürüşündeki GLB boya materyali dönüşüm çökmesi giderildi; regresyon testi eklendi. Replit Node.js çalışma zamanı 24'e hizalandı; 56/56 test, strict TypeScript ve `/drive` önizlemesi geçti. iPhone Safari ve Vercel bu ortamda doğrulanmadı.
- 2026-12-03 – Araç Aşama 2 iyileştirmesi: İstanbul pistine eğimi farklı üç fiziksel rampa eklendi; rampa hizası ve açısına göre hız artışı, sıçrama ve burun kaldırma test edildi. Native oyuncu/rakip araç gövdeleri ve jantları ayrıntılandırıldı. Replit Node.js 24 çalışma zamanı düzeltildi; 61/61 test, strict TypeScript ve web sürüş ekranı geçti. iPhone Safari ve Vercel doğrulanmadı; Aşama 2'nin diğer istekleri açık.
- 2026-12-03 – Aşama 2 kapsam denetimi tamamlandı: mevcut motor/lastik/çarpışma sistemleri, 14 benzersiz araç tuning profili, 12 lisansı net özgün Meshopt GLB modeli, boya/yansıma ve efekt akışları doğrulandı. Ağırlık aktarımı ve araç tuning/GLB eşleşmesi için regresyon testleri eklendi; 63/63 test, strict TypeScript ve `/drive` HTTP 200 geçti. Aşama 2 kod doğrulaması tamamlandı; gerçek cihaz testi bekliyor.
- 2026-12-03 – Aşama 4 tamamlandı: 3.042 km rotaya S virajı ve hairpin dönüşleri eklendi; İstanbul skyline, lastik yığınları, tribünler ve hız tabelaları yapıldı; hareketli bulut/güneş, Boğaz suyu/vapur/iskele, gece ışıkları ve yağmur davranışı denetlendi. 74/74 test, strict TypeScript, web/Android dışa aktarımları ve Replit önizlemesi geçti. Gerçek cihaz FPS'i ölçülmedi; Aşama 5 sırada.
- 2026-12-03 – Aşama 3 AI rakip denetimi tamamlandı: yedi farklı GLB/model kimliği, renk/numara/ad, 8 araçlık grid, geri sayım, sıra/fark HUD'u, sollama, bot ve oyuncu çarpışmaları, lastik izi/duman/kıvılcım ve native uzak LOD doğrulandı. Debug görünümünde araçlar çizilmediği halde kalan 0% yükleme kartı gizlendi. 67/67 test, strict TypeScript, web ve Android JS dışa aktarımları ve Replit web önizlemesi geçti; gerçek cihaz ve Vercel testi yapılmadı.
- 2026-12-04 – Mobil yarış ekranı portre/yatay ölçülerde yeniden düzenlendi; oyuncu aracı yükleme göstergesi düzeltildi ve ilk kare kamera sıçraması giderildi. Taksi, sokak lambası ve bank için CC0 GLB'ler eklendi, yalnızca web pistlerinde kullanılıyor. 75/75 test, strict TypeScript, Android dışa aktarımı ve dokunmatik sürüşlü 402×874/1024×459 önizlemesi geçti; gerçek telefon ve Vercel doğrulanmadı.
- 2026-12-05 – Yarış mantığı düzeltmeleri: Tulpar 10 saniyede 150 km/saati ve 6. vitesi görüyor; tur kapıları doğru sıra/yönle sayılıyor, kestirme kapı atlamıyor, sıkışma ve geçersiz fizik durumu güvenle toparlanıyor. Sıra/fark yumuşatıldı, grid yarışçı sayısına uyarlandı; duraklat/devam yarışı koruyor. 88/88 test, strict TypeScript ve Node 24 web önizlemesi geçti. `git push` çalıştırılmadı; fiziksel cihaz doğrulaması bekliyor.
- 2026-12-05 – Vercel'deki su altına gömülen yol/araç hatası düzeltildi: İstanbul pist örneklerinin %49,4'ü su düzleminin altındaydı. Kıyı suyu en düşük yol kotunun 1,5 m altına taşındı; zemin ve vapurlar eşlendi. 89/89 test, strict TypeScript ve Replit önizlemesi geçti; GitHub push/Vercel yayını yapılmadı.
- 2026-12-05 – İstanbul/Klasik/Tulpar birleşik yarışında başlangıç AI temasları ve aynı sıradaki rakibin 0,0 sn fark göstermesi giderildi: 10 m grid aralığı, AI yol verme/geçiş sonrası şerit koruma, tekrarlı temasa karşı bekleme ve 3 m fark-hedef histerezisi eklendi. Başlangıç farkı 1,25 sn; 10 saniyede 152,3 km/sa, 6. vites ve %4,7 hasar; 92/92 test ve strict TypeScript geçti. Replit ekranı açıldı; bu ortamın yazılım WebGL çizimi görsel araç hizalamasını doğrulamaya elvermedi.
- 2026-12-05 – Mobil HUD/öğretici düzeni düzeltildi: 874×402 yatay ve 402×874 dikey yarış ekranlarında panel-düğme çakışması yok; TUR/KONTROL/SIRA/ÖNÜNDE metinleri okunuyor, yarış düğmeleri en az 56×56 px. Jiroskop ve grafik ayarları duraklat menüsüne taşındı; portre uyarısı, kısa öğretici şeridi, ellipsis, `KM/SA`, safe area, `100dvh` ve touch/overscroll/zoom engelleri eklendi. Duraklat menüsü tarayıcıda doğrulandı; `npm run typecheck` geçti. Fizik ve yarış mantığı değiştirilmedi; gerçek telefon testi yapılmadı.
- 2026-12-05 – racermetoku.md'ye göre Aşama 1 sıfırdan yeniden yazıldı: `src/game/input.ts`, `src/game/vehicleMotion.ts`, `src/game/physics/arcadePhysics.ts`. Gaz ileri, fren yavaşlatır, geri vites yalnızca durgunlukta ve ayrı tuşla; dokunmatik direksiyon simidi ±450°, bırakılınca yumuşak merkeze dönüş; klavye (WASD/ok tuşları) ve çoklu dokunma desteği. `tsc --noEmit` temiz.
- 2026-12-05 – Aşama 2 (Pist) iyileştirmeleri: `src/game/track/splineTrack.ts`に `getTrackRunoffLimit`, `getTrackCenterlinePoint`, `getTrackSampleCount`, `getTrackTotalLength`, `isPointOnTrack` helper fonksiyonları eklendi; pist dışı tespit ve merkez çizgisi örnekleme artık programlı olarak kullanılabilir. `tsc --noEmit` temiz.
- 2026-12-05 – Aşama 3 (Ortam) iyileştirmeleri: `src/game/DriveScene.web.tsx` SKY_FRAGMENT_SHADER'a `uNight` ve `uNightColor` uniformleri eklendi; gündüz/gece geçişi shader tabanlı yumuşak karışımla yapılıyor; SkyDome uniforms güncellendi. `tsc --noEmit` temiz.
- 2026-12-05 – Aşama 4 (Araçlar ve rakipler) iyileştirmeleri: `RaceCar` bileşeninde GLB wheel node'ları `isFront` ayrımıyla filtreleniyor; ön tekerlekler direksiyonla, arka tekerlekler hızla doğru dönüyor. `tsc --noEmit` temiz.
- 2026-12-05 – Aşama 6 (Cila) iyileştirmeleri: `FollowCamera`'ya kamera sarsıntısı (screen shake) eklendi; çarpışma anında ve yüksek hızda drift sırasında titreşim etkisi; `shakeOffset` ile konum veFOV üzerinde geçici sarsıntı. `tsc --noEmit` temiz.
