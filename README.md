# TULPAR — Anadolu'nun Hız Efsanesi

Türkiye'nin bölgelerinden ve yol kültüründen ilham alan, çevrimdışı oynanması hedeflenen mobil yarış oyunu. Uygulama Expo, React Native ve TypeScript ile geliştiriliyor.

> **Geliştirme durumu:** Aşama 12/14 tamamlandı. 56 kariyer etkinliği, Altın/XP ekonomisi, araç geliştirmeleri, yarış sesleri, sürüş efektleri ve fotoğraf modu kullanılabilir.

## Geliştirme ortamı

- Expo SDK 58
- React Native 0.88
- Node.js 24 (Expo/React Native çalışma zamanı gereksinimi)
- AsyncStorage 2.2 (kariyer, hayalet turu, garaj, Altın/XP, araç geliştirmeleri ve kozmetik seçimleri cihazda saklar)
- TypeScript (strict)
- Native 3B: Three.js, React Three Fiber ve Expo GL
- Ekran yönü: yatay
- Web fallback: tarayıcıda çökmeden açılan, 3B motor gerektirmeyen önizleme

## Kurulum ve çalıştırma

Bağımlılıkları kur:

```bash
npm install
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
assets/        Kodla üretilen marka görselleri
```

## Aşama 1'de kullanılabilenler

- TULPAR başlangıç görünümü ve kodla çizilmiş kanatlı at amblemi
- Native tarafta boş Three.js test sahnesi
- Web için güvenli, ayrı bir önizleme sahnesi
- Kare hızı göstergesi
- Yatay ekran, splash ve uygulama ikonu yapılandırması

## Aşama 2 sürüş deneme alanı

Ana ekrandaki **Sürüşü Başlat** düğmesi, Tulpar Prototip'in test alanını açar.
Native uygulama kodla üretilen 3B araç ve pisti gösterir; Replit web önizlemesi
etkileşimli 2B fallback kullanır.

- Native: ekrandaki yön, gaz ve fren düğmeleri; isteğe bağlı eğim direksiyonu
- Web: ekrandaki düğmeler veya `W`/`↑` gaz, `A`/`D` yön, `S`/`↓`/boşluk fren
- El freni: ekrandaki düğme veya web'de `Shift`
- Nitro: ekrandaki düğme veya web'de `N`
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

- Kapalı Catmull–Rom spline rotası: 1.164 m, 392 pist örneği, 3 tur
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

Web önizlemesi aynı yarışı etkileşimli 2B pist haritası olarak gösterir; native sürüş sahnesi prosedürel 3B araçları kullanır.

## Aşama 7 araçlar ve garaj

- Garajdan 14 kurgusal Türkçe isimli aracı incele; her profilde sınıf, çekiş, azami hız, ivme, fren, tutuş, nitro ve yıldızla açılma eşiği bulunur.
- Tulpar Prototip başlangıçta açıktır. Diğer araçlar kariyer yıldızı gerektirir; kariyer etkinliklerinde kazanılan yıldızlar garaj kilitlerini açar.
- Seçili araç ve altı renkli boya tercihi cihazda saklanır.
- Coupe, muscle, rally ve hyper araç sınıfları farklı prosedürel gövde biçimi ve ayrıntı kullanır.
- Seçilen aracın hız sınırı, ivme, fren, tutuş, nitro ve ağırlık değerleri sürüş fiziğine uygulanır.

## Aşama 8 bölgeler, pistler ve çevre

- Ana ekrandaki **Bölge Seç** düğmesi sekiz temalı bölgeyi ve her bölgedeki iki prosedürel rotayı açar (toplam 16 pist).
- Rota kartında uzunluk ve tur sayısı görünür; seçilen pist, bölge teması ve başlangıç koşulları sürüş sahnesine aktarılır.
- İstanbul, Kapadokya, Ege, Pamukkale, Karadeniz, Doğu Anadolu, Güneydoğu ve Ankara için ayrı zemin, gökyüzü, renk ve prosedürel çevre ayrıntıları kullanılır.
- Yarış öncesi açık hava, yağmur, sis, kar, toz veya rüzgâr; gündüz, gün batımı veya gece seçilebilir. Hava araç tutuşunu etkiler; ışık, sis ve yol rengi sahneyi değiştirir.
- **Hava ve zaman değişir** seçeneği yarışta hava durumunu 45 saniyede, günün saatini 60 saniyede ilerletir. Sabit koşullar seçilirse yarış boyunca başlangıç ayarları korunur; duraklatılmış yarışta süre ilerlemez.
- Sürüş HUD'unda aktif bölge, hava ve günün saati gösterilir. Native uygulama prosedürel 3B sahneyi; Replit web önizlemesi etkileşimli 2B pist fallback'ini kullanır.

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
pist başına cihazda saklanır; native 3B sahnede yarı saydam araç, web fallback'te
pist haritasında mavi işaret olarak gösterilir. İlk deneme kişisel hayalet kaydını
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

## Kontroller ve ayarlar

Ses seviyeleri, genel sessiz ve fotoğraf modu sürüş ekranından açılır. Kontrol
hassasiyeti, ayarlanabilir fizik profilleri ve erişilebilirlik seçenekleri
henüz eklenmedi. Eğim sensörü, native 3B ekran görüntüsü ve galeri izni gerçek
cihazda ayrıca doğrulanmalıdır.

## Planlanan oyun içeriği

İlerleme sırası, doğrulama notları ve bilinen eksikler için [`PROGRESS.md`](./PROGRESS.md) dosyasına bak. Hedeflenen kapsam: 8 bölge, en az 55 kariyer etkinliği, 12 yarış modu, 14 kurgusal araç ve çevrimdışı kariyer.