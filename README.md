# TULPAR — Anadolu'nun Hız Efsanesi

Türkiye'nin bölgelerinden ve yol kültüründen ilham alan, çevrimdışı oynanması hedeflenen mobil yarış oyunu. Uygulama Expo, React Native ve TypeScript ile geliştiriliyor.

> **Geliştirme durumu:** Aşama 8/14 tamamlandı. Sekiz bölgede 16 rota seçilebilir; hava ve günün saati yarış sırasında değişebilir. İstanbul – Boğaz Gecesi yarışında yedi AI rakip, sivil trafik, 8 kişilik sıra ve seçilebilir araç profilleri çalışıyor.

## Geliştirme ortamı

- Expo SDK 58
- React Native 0.88
- Node.js 24 (Expo/React Native çalışma zamanı gereksinimi)
- AsyncStorage 2.2 (ilk sürüş öğreticisi ilerlemesini saklar)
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
- Tulpar Prototip başlangıçta açıktır. Diğer araçlar kariyer yıldızı gerektirir; yıldız kazanımı kariyer aşamasında eklenecektir.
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

## Kontroller ve ayarlar

Kontrol hassasiyeti, ayarlanabilir fizik profilleri ve erişilebilirlik seçenekleri
henüz eklenmedi; bunlar sonraki aşamalarda geliştirilecek. Eğim sensörü gerçek
cihazda ayrıca doğrulanmalıdır.

## Planlanan oyun içeriği

İlerleme sırası, doğrulama notları ve bilinen eksikler için [`PROGRESS.md`](./PROGRESS.md) dosyasına bak. Hedeflenen kapsam: 8 bölge, en az 55 kariyer etkinliği, 12 yarış modu, 14 kurgusal araç ve çevrimdışı kariyer.