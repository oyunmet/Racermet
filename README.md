# MET Racing

Tarayıcıda çalışan arcade tarzı 3D yarış prototipi. Sahne Three.js ve React Three Fiber ile, araç fiziği yerel arcade simülasyonuyla çalışır.

## Kurulum ve çalıştırma

```bash
npm install
npm run dev
```

Vite geliştirme sunucusu varsayılan olarak `http://localhost:5173/` adresindedir.

Üretim derlemesi:

```bash
npm run build
npm run preview
```

Vercel dağıtımında build komutu `npm run build`, çıktı klasörü `dist` olmalıdır.

## Kontroller

- `W` / `Yukarı`: gaz
- `S` / `Aşağı`: fren ve geri vites
- `A` / `Sol`, `D` / `Sağ`: direksiyon
- `Boşluk`: el freni ve drift
- `Shift`: nitro
- `R`: yarış başlangıcına dön
- Mobilde ekran yatayken ekrandaki gaz, fren, direksiyon, nitro ve el freni tuşları kullanılabilir.

## Oyun akışı

MET Production açılışından sonra hikâye bölümü, araç garajı, aksesuar atölyesi, sezon tablosu ve günlük ödül ekranları kullanılabilir. Yarışta altın ve nitro toplanır; rampalar zıplama sağlar. Tek Yarış modu yedi yerel AI pilotu kullanır. Zamana Karşı modu rakipsizdir. Gerçek çevrim içi eşleştirme için sunucu tarafı altyapı henüz bulunmuyor.

## Mimari

- `src/track`: spline, yol geometrisi, prosedürel asfalt, bariyerler ve çevre yerleşimi.
- `src/vehicle`: arcade fizik, araç modeli, yarış ilerlemesi ve efektler.
- `src/ai`: spline üzerinde ilerleyen AI pilotları.
- `src/game`: Zustand kayıt/ayar durumu, yarış öğeleri ve ses.
- `src/ui`: intro, menü, garaj, HUD ve mobil kontroller.
- `tools/prepare-models.mjs`: ham GLB varlıklarını optimize edip manifest üretir.

Model hattını yeniden çalıştırmak için `npm run models` kullanın. Girdi yedekleri `public/models-raw/` altında kalır; tarayıcı kataloğu `public/models/manifest.json` üzerinden yükler.