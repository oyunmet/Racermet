# TULPAR — Anadolu'nun Hız Efsanesi

Türkiye'nin bölgelerinden ve yol kültüründen ilham alan, çevrimdışı oynanması hedeflenen mobil yarış oyunu. Uygulama Expo, React Native ve TypeScript ile geliştiriliyor.

> **Geliştirme durumu:** Oyun 56 kariyer etkinliği, 12 yarış modu, 15 araç, yerel ilerleme, görevler, başarımlar, yarış sesleri ve fotoğraf modu içerir. Native sürüş sahnesi Expo GL, Replit tarayıcı sürüş sahnesi Three.js WebGL kullanır; web garajında özgün GLB'lerin yanında lisansı CC0 olan bir Formula modeli de bulunur.

## Geliştirme ortamı

- Expo SDK 58
- React Native 0.88
- Node.js 24 (Expo/React Native çalışma zamanı gereksinimi)
- AsyncStorage 2.2 (kariyer, hayalet turu, garaj, Altın/XP, görev, başarım ve yarış geçmişi cihazda saklanır)
- TypeScript (strict)
- Native 3B: Three.js, React Three Fiber ve Expo GL
- Ekran yönü: yatay
- Web sürüş sahnesi: Three.js WebGL, dinamik yarış alanı ve projeye özel GLB araç modeli

## Kurulum ve çalıştırma

Bağımlılıkları kur:

```bash
npm ci
```

Replit tarayıcı önizlemesi:

```bash
npm run start:web
```

Expo Go ile telefonda açmak için:

```bash
npm run start:expo-go
```

Terminalde çıkan QR kodu Expo Go ile tara. Tünel, Replit'teki geliştirme sunucusunu telefonun internet bağlantısı üzerinden erişilebilir kılar.

> Expo Go, SDK 58 desteği için güncel olmalıdır. Native splash ekranı Expo Go yerine bağımsız uygulama derlemesinde doğrulanır.

TypeScript kontrolü:

```bash
npm run typecheck
```

Otomatik regresyon testleri:

```bash
npm test
```

Testler fizik ve tur sayacını, AI/trafik davranışını, kariyer ve oyuncu kayıtlarını,
ödül hesaplarını ve sürücü seviyelerini kapsar. Expo bağımlılık uyumluluğunu
kontrol etmek ve iki platformun JavaScript paketlerini üretmek için:

```bash
npx expo install --check
npx expo export --platform web
npx expo export --platform android
```

## Klasör yapısı

```text
src/
  app/         Ekranlar ve uygulama akışı
  audio/       Oyun sesleri ve sentez
  components/  Paylaşılan görsel bileşenler
  constants/   Renkler ve ayarlanabilir sabitler
  data/        Araç, pist, hikâye ve görev verileri
  game/        3B sahne, fizik, AI, pist ve yarış modları
  store/       Oyun durumu ve kayıt
  types/       TypeScript türleri
  ui/          Menü ve HUD
  utils/       Yardımcı işlevler
tests/         Fizik, AI, tur, kayıt ve ekonomi regresyon testleri
assets/        Kodla üretilen marka görselleri
```

## Aşama 1'de kullanılabilenler

- TULPAR başlangıç görünümü ve kodla çizilmiş kanatlı at amblemi
- Native tarafta boş Three.js test sahnesi
- Web için güvenli, ayrı bir önizleme sahnesi
- Kare hızı göstergesi
- Yatay ekran, splash ve uygulama ikonu yapılandırması

## Aşama 2 sürüş deneme alanı

Ana menüden **Kariyere Devam Et** ile hikâyeye, **Serbest Yarış · 12 Mod**
ile pist/mod seçimine, **Garaj** ile araçlara, **Görevler** ile ilerleme
merkezine ulaşılır. Serbest sürüş denemesi pist/mod seçiminden başlar.
Native uygulama ve Replit web önizlemesi sürüşü gerçek zamanlı 3B sahnede gösterir.
Web sürüşünde oyuncu ve yedi rakip, araç kataloğuna göre seçilen projeye özel GLB
modellerini kullanır; pist ve bölge çevresi Three.js geometrisiyle çizilir.

- Dokunmatik: soldaki dönen direksiyon simidi, sağdaki gaz/fren ve ayrı el freni/nitro düğmeleri
- Web klavyesi: `W`/`↑` gaz, `S`/`↓` fren, `A`/`D` veya `←`/`→` direksiyon
- El freni: ekrandaki düğme veya `Space`; nitro: ekrandaki düğme veya `Shift`
- Mobil ayarlardan jiroskop direksiyonu açılabilir
- Kamera: takip, uzak takip ve kaput açıları arasında geçiş
- Hız, vites, RPM, nitro, drift, hasar, zemin ve FPS sürüş ekranında görünür

## Aşama 3 arcade-sim fiziği

- Tork eğrisi ve 6 vitesli otomatik şanzıman
- Kuru/ıslak asfalt, çakıl, kar-buz, kum, çim ve traverten zeminlerinde değişen tutuş
- Slip angle, el freni drifti, drift puanı ve nitro dolumu
- Nitro kullanımı; aerodinamik direnç/downforce ve yay-sönümleme gövde tepkisi
- Bariyer hasarı, ortak araç çarpışma tepkisi ve test pistinde atlayış rampaları

Slipstream ve yakın geçiş bonusları, Aşama 6'da AI ve trafik araçlarının göreli konumlarına bağlanmıştır.

## Aşama 4 İstanbul – Boğaz Gecesi pisti

- Kapalı, centripetal Catmull–Rom spline rotası: 3.159 km, 1.536 pist örneği, 3 tur
- Native pistte yol, kırmızı-krem kerbler, bariyerler, başlangıç çizgisi, kontrol kapıları ve köprü
- Web fallback'te aynı rota, yol sınırları, kontrol noktaları ve yüzey durumu
- Pist mesafesine bağlı sürüş fiziği, ıslak asfalt bölümü ve bariyer çarpışma/hasarı
- HUD'da tur, geçen tur süresi, en iyi tur, kontrol noktası ve yarış bitişi
- Kontroller: Aşama 2'de listelenen gaz, fren, yön, el freni, nitro ve kamera seçenekleri

## Aşama 5 yarış akışı ve HUD

- İlk sürüşte dört adımlı, atlanabilir kontroller/drift/nitro öğreticisi; tamamlanma bilgisi cihazda saklanır.
- 3-2-1-başla geri sayımı boyunca sürüş girdileri kilitlidir.
- Native HUD'da analog ve dijital hız, pist minimap'i, tur, süre, en iyi tur, kontrol noktası ve sıra bilgisi.
- Web fallback'te tam pist görünümü; klavye ve dokunmatik sürüş kontrolleri.
- Yarış duraklatma/devam, yarış baştan başlatma ve toplam süre/en iyi tur/drift/hasar sonuç ekranı.

## Aşama 6 AI rakipler ve trafik

- Yedi kurgusal AI yarışçı; kolay, orta, zor ve efsane zorlukları ile agresif, temkinli ve dengeli kişilik profilleri.
- Viraja yaklaşırken hız azaltma, pist şeridini koruma, güvenli geçiş boşluğunda sollama ve ayarlanabilir rubber-banding.
- Üç sivil araç: farklı hızlarda giden dolmuş, kamyonet ve sedan; oyuncuyla çarpışmada hız/hasar tepkisi.
- Rakip veya trafik aracının arkasında hizalanınca slipstream hızı ve nitro dolumu; yakın geçişte tek seferlik nitro bonusu ve HUD bildirimi.
- Sekiz yarışmacılı sıra göstergesi HUD, minimap ve sonuç ekranında yer alır.

Web önizlemesi aynı yarışı Three.js WebGL üzerinde 3B olarak gösterir; pist,
AI araçları, trafik, hava ve kamera mevcut yarış simülasyonuna bağlıdır.

## Aşama 7 araçlar ve garaj

- Garajdan 14 kurgusal Türkçe isimli aracı incele; her profilde sınıf, çekiş, azami hız, ivme, fren, tutuş, nitro ve yıldızla açılma eşiği bulunur.
- Tulpar Prototip başlangıçta açıktır. Diğer araçlar kariyer yıldızı gerektirir; kariyer etkinliklerinde kazanılan yıldızlar garaj kilitlerini açar.
- Seçili araç ve altı renkli boya tercihi cihazda saklanır.
- Coupe, muscle, rally ve hyper araç sınıfları farklı prosedürel gövde biçimi ve ayrıntı kullanır.
- Seçilen aracın hız sınırı, ivme, fren, tutuş, nitro ve ağırlık değerleri sürüş fiziğine uygulanır.

## Aşama 8 bölgeler, pistler ve çevre

- Ana menüdeki **Serbest Yarış** akışı sekiz temalı bölgeyi ve her bölgedeki iki prosedürel rotayı açar (toplam 16 pist).
- Rota kartında uzunluk ve tur sayısı görünür; seçilen pist, bölge teması ve başlangıç koşulları sürüş sahnesine aktarılır.
- İstanbul, Kapadokya, Ege, Pamukkale, Karadeniz, Doğu Anadolu, Güneydoğu ve Ankara için ayrı zemin, gökyüzü, renk ve prosedürel çevre ayrıntıları kullanılır.
- Yarış öncesi açık hava, yağmur, sis, kar, toz veya rüzgâr; gündüz, gün batımı veya gece seçilebilir. Hava araç tutuşunu etkiler; ışık, sis ve yol rengi sahneyi değiştirir.
- **Hava ve zaman değişir** seçeneği yarışta hava durumunu 45 saniyede, günün saatini 60 saniyede ilerletir. Sabit koşullar seçilirse yarış boyunca başlangıç ayarları korunur; duraklatılmış yarışta süre ilerlemez.
- Sürüş HUD'unda aktif bölge, hava ve günün saati gösterilir. Native uygulama Expo GL; Replit web önizlemesi Three.js WebGL sahnesini kullanır.

## Aşama 9 yarış modları

Bölge ve pist seçtikten sonra **Mod Seç** ekranından 12 moddan birini seç:

1. **Klasik Yarış** — standart tur sayısında yedi rakiple yarış.
2. **Sprint** — kapalı rotada tek turda finişe ulaş.
3. **Elenme** — her 20 saniyede son sıradaki yarışçı elenir.
4. **Zamana Karşı** — tek turu bitir; önceki en iyi turun hayalet aracı haritada iz bırakır.
5. **Drift Yarışı** — iki turda en az 5.000 drift puanı topla.
6. **Nitro Çılgınlığı** — sınırsız nitroyla tek turu tamamla ve rakipleri geç.
7. **Düello** — Poyraz Kaptan'ı iki turluk yarışta yen; Karayel RS cihazdaki garajda açılır.
8. **Radar Geçişi** — üç kontrol noktasındaki hız ortalamasını en az 110 km/sa tut.
9. **Trafik Koşusu** — yoğun sivil trafikte en az beş yakın geçiş yapıp iki turu bitir.
10. **Hayatta Kalma Turu** — yüzde 35 hasara ulaşmadan bir turu tamamla.
11. **Kervan Yarışı** — kamyonlar ve yoğun sivil trafik arasından geçerek 100 saniye içinde bitir.
12. **Peşinde** — Hayalet Araç'a 22 metre yaklaş ve sekiz saniye yakın takipte kal.

Her modun hedefi HUD'da ve sonuç ekranında gösterilir. Zaman denemesi hayalet turu
pist başına cihazda saklanır; native ve web 3B sahnelerinde yarı saydam araç
olarak gösterilir. İlk deneme kişisel hayalet kaydını
oluşturur. Düello ödülü yerel garaj açılımı olarak saklanır.

## Aşama 10 hikâye ve kariyer

- İlk kariyer girişinde atlanabilir hikâye sahnesi, merhum babadan kalan tamirhaneyi ve Tulpar Prototip'le verilen sözü anlatır; giriş daha sonra harita ekranından yeniden açılabilir.
- Türkiye haritasında sekiz bölgenin açılma durumu, seçili bölgedeki ilerleme, patron ve kariyer yıldızları görünür.
- Her bölgede altı farklı ön etap ve bir patron düellosu bulunur: toplam 56 etkinlik. Etkinlikler 12 yarış modunun farklı hedeflerini, rotalarını, hava ve gün koşullarını kullanır.
- Sekiz kurgusal patronun ayrı diyalogları, aracı, yarış tarzı ve AI sürüş ayarları vardır. Her etkinliğin öncesinde kısa brifing, sonuçta başarı/yenilgi diyaloğu gösterilir.
- Yarış sonucu başarı durumuna göre cihazda saklanır; kazanılan yıldızlar garajdaki araç açılma eşiklerine yansır. Etkinlik zinciri tamamlanmadan sonraki etap açılmaz.
- Son bölgedeki Anka düellosu kampanyayı kapatır ve tamamlama sahnesini gösterir.
- Önceki kariyer kayıtları okunurken eski patron zaferlerinin önkoşulları genişletilmiş etap zincirine taşınır; mevcut ilerleme ve yıldızlar korunur.

## Aşama 11 ekonomi, garaj ve geliştirme

- Yarış sonunda derece, drift puanı ve hasara göre Altın ile XP kazanılır; bakiye ve sürücü seviyesi sonuç ekranında görünür.
- Sürücü ünvanları XP ile Çırak, Usta, Sokak Yıldızı, Şampiyon ve Efsane olarak ilerler.
- Kariyer yıldızı eşiğini geçen araçlar Altın karşılığında alınabilir; seçili olmayan araçlar alış fiyatının %55'i karşılığında satılabilir. Tulpar Prototip satılamaz.
- Motor, turbo, şanzıman, fren, lastik, süspansiyon, aerodinamik, nitro ve hafifletmenin her biri beş seviyede yükseltilir; iyileştirmeler sürüş fiziğine uygulanır.
- Boya, satın alınabilir gövde desenleri ve jant renkleri cihazda saklanır; garaj önizlemesi native uygulamada 3B, web önizlemesinde etkileşimli SVG'dir.

## Aşama 12 ses, efektler ve fotoğraf modu

- Yarış sesleri harici dosya kullanmadan kodla sentezlenir; motor sesi devirle, vites geçişi ve fren ciyaklaması sürüş girdileriyle, rüzgâr hızla, lastik sesi driftle, yağmur sesi hava durumuyla değişir. Geri sayım, kalkış, nitro, yakın geçiş, çarpışma ve İstanbul vapur düdüğü olayları da çalınır.
- Yarışta temel müzik ve sürüş yoğunluğuyla yükselen ritim katmanı birlikte çalışır. Ses ayarlarından genel ses, müzik ve motor/efekt seviyeleri ayrı ayrı düzenlenir; sessize alma ve seviyeler cihazda saklanır.
- Native 3B sahnede drift dumanı, nitro alevi ve çarpışma kıvılcımları oluşur. Web fallback aynı sürüş olaylarında sade duman ve nitro parlaması gösterir.
- Sürüş ekranındaki **Fotoğraf Modu** yarışı dondurur; yakınlaştırma, kamera yüksekliği, yana kaydırma ve bakış açısı ayarlanabilir. Doğal, gün batımı, serin ve gece renk kaplamaları seçilebilir.
- Native cihazda fotoğraf, izin verildiğinde galeriye PNG olarak kaydedilir; web önizlemesinde arayüz gizlenerek ekran PNG dosyası olarak indirilir. Native galeri izni gerçek cihazda ayrıca denenmelidir.

## Aşama 13 görevler, başarımlar ve yerel etkinlikler

- Her gün üç günlük, her hafta üç haftalık görev sunulur; görev ilerlemesi yarış sonuçlarından gelir ve ödül cihazda tek sefer verilir.
- Günlük giriş Altın ve XP kazandırır; art arda girişler seriyi ve ödülü artırır. Aynı gün tekrar açmak ikinci ödül vermez.
- Yarış, drift, temiz sürüş, bölge, mod, hava ve kariyer ilerlemesi için 58 başarım bulunur; gizli başarımlar koşula kadar ipucu olarak görünür.
- Pist seçimine göre yerel en hızlı tur ve en yüksek drift kayıtları listelenir. Sıralamalar çevrimiçi oyuncularla paylaşılmaz.
- Mevsim etkinlikleri, yerel saatle her gün 22.00–02.00 arasındaki Gece Yarısı Yarışı, Cumhuriyet/Zafer günü yarışları ve Bayram rotaları takvim ekranından açılır.
- Cumhuriyet ve Zafer günlerinde pist kenarlarında kırmızı-beyaz bayrak süsleri; Bayram etkinliklerinde sade kırmızı-altın yol flamaları görünür. Bayram tarihleri çevrimdışı kullanım için Diyanet'in [2026](https://vakithesaplama.diyanet.gov.tr/icerik.php?icerik=153), [2027](https://vakithesaplama.diyanet.gov.tr/icerik.php?icerik=154), [2028](https://vakithesaplama.diyanet.gov.tr/icerik.php?icerik=185), [2029](https://vakithesaplama.diyanet.gov.tr/icerik.php?icerik=186) ve [2030](https://vakithesaplama.diyanet.gov.tr/icerik.php?icerik=187) takvimlerinden tanımlanmıştır; bu tarihler oyun içinde dini anlatı veya içerik oluşturmaz.
- Her pistte bir gizli kestirme bulunur. İpucu, o rotada ilk yarış tamamlandıktan sonra açılır; kestirme iç çizgiyi takip ederek tur ilerlemesini artırır, nitro kazandırır ve ilk keşifte 100 Altın/60 XP verir.
- Etkinlikler ve kestirme keşifleri yerel kayda işlenir; ödüller yalnızca bir kez alınabilir.

## Aşama 14 kalite ve performans

- `npm test` fizik, yarış akışı ve GLB varlığı dahil odaklı regresyon senaryoları çalıştırır; `npm run typecheck` strict TypeScript kontrolüdür.
- Tarayıcı araçları `public/models/cars/` içindeki model kataloğundan yüklenir. Oyuncu gövdesi boyaya duyarlı clearcoat PBR malzeme, araç tekerleri dönen pivotlar ve fren lambaları ayrı emissive materyal kullanır. Özgün modeller `python3 tools/create_tulpar_glb.py` ile üretilir; her GLB 1.5 MB ve 60.000 üçgen sınırının altındadır. Harici model veya doku kullanılmaz; ayrıntılar `CREDITS.md` içindedir.
- İstanbul, Kapadokya, Ege, Pamukkale, Karadeniz, Doğu Anadolu, Güneydoğu ve Ankara çevreleri WebGL sahnesinde 3B zemin, su, şehir/doğa siluetleri ve bölge ayrıntılarıyla çizilir.
- Native ve web 3B sahneleri düşük kare hızında çizim çözünürlüğünü düşürüp toparlanınca geri yükseltir.
- Ekran okuyucu etiketleri ve seçili/anahtar durumları ana menü, kariyer, garaj, görevler, sürüş, fotoğraf ve ses kontrollerinde kullanılır.
- Replit web önizlemesi Three.js WebGL ile tam 3B sürüş sahnesi kullanır. Dokunmatik cihaz, eğim sensörü, native GL ve galeri izinleri gerçek cihazda ayrıca denenmelidir.

## Kontroller ve ayarlar

Ses seviyeleri, genel sessiz ve fotoğraf modu sürüş ekranından açılır. Kontrol
hassasiyeti, ayarlanabilir ölü bölge, grafik kalite seçimi, haptik, renk körlüğü
paleti ve uygulama içi büyük yazı anahtarı henüz bulunmuyor. Metinler cihazın
standart yazı ölçeklendirmesini kullanır; ekran okuyucu kontrollerinde açıklayıcı
etiketler vardır. Eğim sensörü, native 3B ekran ve galeri izni gerçek cihazda
ayrıca doğrulanmalıdır.

## Planlanan oyun içeriği

Gerçek cihazda Expo Go, eğim sensörü, native GL, galeri izni ve ses doğrulaması
henüz yapılmadı. Uygulama içi grafik kalite, haptik, özel kontrol hassasiyeti,
renk körlüğü paleti, büyük yazı seçeneği ve dil seçimi de henüz yok. Bayram
tarihleri 2030 sonrasına henüz eklenmedi. Aşama kaydı ve diğer bilinen eksikler
için [`PROGRESS.md`](./PROGRESS.md) dosyasına bak.