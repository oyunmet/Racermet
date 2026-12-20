# APEX araç GLB entegrasyon rehberi

Bu rehber, `src/game/AssetManager.js` içindeki genel araç yükleyicisinin beklediği GLB yapısını açıklar.

## Mevcut araç dosyaları

Araç modelleri `public/models/cars/` altında tutulur ve tarayıcıda `/models/cars/<dosya>.glb` yoluyla yüklenir:

- `sedan-sports.glb`
- `race.glb`
- `race-future.glb`
- `hatchback-sports.glb`
- `sedan.glb`
- `van.glb`

Araç seçimi ve model yolu `src/game/config.js` içindeki `CAR_MODELS` dizisinde tanımlanır. Yeni araç eklerken aynı kimliği mağaza/araç tanımı olan `CARS` kaydıyla eşleştirin.

## Model yönü ve ölçek

- Aracın burnu yerel **+Z** yönüne bakmalıdır.
- Modelin tekerlekleri zemine basacak şekilde modellenmelidir.
- Yükleyici modeli yatay eksende otomatik normalize eder ve en uzun yatay boyutu yaklaşık 4,4 dünya birimine ölçekler.
- `rotationY` ve `scale` değerleri, yalnızca modelin ekseni veya oranı farklıysa `CAR_MODELS` kaydında ayarlanmalıdır.
- Orijin merkezde olmak zorunda değildir; yükleyici yatay merkezi ve alt sınırı otomatik hizalar.

## Animasyonlu tekerlek düğümleri

Tekerlek mesh veya üst düğümlerinden en az birinde aşağıdaki adlandırmalardan biri bulunmalıdır:

- `wheel`
- `tire`
- `tyre`

Örnekler: `wheel_front_left`, `TireRearRight`, `tyre_FL`.

Ön tekerlekleri belirlemek için adlarda `front`; arka tekerlekler için `rear` veya `back` kullanın. Bu etiketler yoksa yükleyici tekerleğin +Z tarafında olup olmadığına göre ön/arka ayrımı yapar. Tekerleklerin kendi dönüş eksenleri model hiyerarşisine göre hesaplanır; mümkünse her tekerleği ayrı bir düğüm olarak dışa aktarın.

## Malzemeler ve boya

- GLB içindeki PBR malzemeleri, UV'ler ve texture haritaları korunur.
- Malzeme/düğüm adlarında `glass`, `window`, `wheel`, `tire`, `tyre`, `chrome`, `rim`, `alloy`, `lamp`, `light`, `brake`, `interior` gibi açıklayıcı adlar kullanın.
- Cam, kauçuk, metal trim ve ışık malzemeleri isimlerinden tanınarak farklı roughness/metalness ayarları alır.
- Oyuncu ve rakip araç rengi, boya dışındaki parçaların dokularını koruyarak boyanabilir. Gövde boya alacaksa gövde mesh/malzeme adında `body`, `paint`, `shell` veya benzeri bir tanım kullanın; cam/jant/lastik gibi parçaları ayrı ve anlamlı isimlerle tutun.

### Boya uygulama önceliği

- Boya sistemi önce mesh/malzeme adında `body`, `paint`, `shell` veya `exterior` gibi gövde etiketleri arar.
- Açık gövde etiketi yoksa en büyük uygun yüzeyi seçer; tüm araç materyallerini topluca boyamaz.
- Cam, lastik, jant, krom, karbon, trim, iç mekân, ışık ve şeffaf/transmission materyalleri boya seçiminden hariç tutulur.
- En iyi sonuç için GLB dışa aktarımında gövde boyasını ayrı bir materyal olarak adlandırın; örneğin `Body_Paint`. Cam ve metal parçaları da ayrı adlandırın.

## Sıkıştırma ve performans

- Yükleyici Three.js `GLTFLoader` ve `MeshoptDecoder` desteğiyle çalışır.
- DRACO sıkıştırması şu anda etkin değildir; DRACO ile dışa aktarılan modeller bu haliyle yüklenmeyebilir.
- Mobil/tablet cihazlarda da rakiplerin GLB modelleri yüklenir. Model geometrileri önbellekte tutulur; sahne örnekleri klonlanır.
- Rakip araçlar kameraya 155 dünya biriminden daha uzakta olduğunda düşük poligonlu siluet proxy'sine geçer; yakına geldiklerinde tam GLB görünümü geri yüklenir. Bu eşik cihaz testiyle ayarlanabilir.
- Hedef bütçeler modelin gerçek triangle sayısı ve cihaz testiyle doğrulanmalıdır. Henüz bu depodaki altı model için onaylanmış triangle bütçesi veya cihaz FPS ölçümü bulunmuyor.
- Dışa aktarmadan önce gereksiz iç yüzeyleri, görünmeyen parçaları ve yüksek çözünürlüklü texture'ları azaltın; mümkünse Meshopt sıkıştırması kullanın.
- Üçüncü taraf model eklerken kullanım/lisans koşullarını doğrulayın ve kaynağı/lisansı `CREDITS.md` dosyasına kaydedin.

## Hızlı kontrol listesi

1. GLB dosyasını `public/models/cars/` içine ekleyin.
2. `CAR_MODELS` içine benzersiz `id`, `name`, `url`, `rotationY` ve gerekirse `scale` kaydı ekleyin.
3. Mağazada seçilebilir olacaksa `CARS` içine aynı `model` kimliğiyle kayıt ekleyin.
4. Tekerlek düğümlerini `wheel/tire/tyre` ve `front/rear` olarak adlandırın.
5. Oyuncu ve rakip araçta model yönünü, boya rengini, tekerlek dönüşünü ve far/stop görünümünü kontrol edin.
6. Düşük güçlü Android cihazda yükleme süresini, bellek kullanımını ve kare hızını gerçek cihazda test edin.
