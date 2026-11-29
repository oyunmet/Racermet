# TULPAR — Anadolu'nun Hız Efsanesi

Türkiye'nin bölgelerinden ve yol kültüründen ilham alan, çevrimdışı oynanması hedeflenen mobil yarış oyunu. Uygulama Expo, React Native ve TypeScript ile geliştiriliyor.

> **Geliştirme durumu:** Aşama 1/14. Şu an proje iskeleti, marka başlangıç ekranı, native 3B test sahnesi ve web önizleme fallback'i hazırlanıyor. Yarış, araç ve kariyer özellikleri henüz eklenmedi.

## Geliştirme ortamı

- Expo SDK 58
- React Native 0.88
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

## Kontroller ve ayarlar

Henüz sürüş kontrolleri veya oyun ayarları yok. Bunlar ilgili aşamalarda eklenecek. Fizik sabitleri ve erişilebilirlik ayarları da henüz tanımlanmadı.

## Planlanan oyun içeriği

İlerleme sırası, doğrulama notları ve bilinen eksikler için [`PROGRESS.md`](./PROGRESS.md) dosyasına bak. Hedeflenen kapsam: 8 bölge, en az 55 kariyer etkinliği, 12 yarış modu, 14 kurgusal araç ve çevrimdışı kariyer.