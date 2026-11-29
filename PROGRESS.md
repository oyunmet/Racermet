# TULPAR – İlerleme Kaydı
Son güncelleme: 2026-11-29 23:05 Europe/Istanbul
Genel durum: Aşama 3/14 – %21

## Aşama Durumu
| # | Aşama | Durum: Bekliyor/Devam Ediyor/Tamamlandı | Notlar |
|---|---|---|---|
| 1 | Proje iskeleti, Expo kurulumu, landscape, boş 3D sahne, FPS, TULPAR kimliği | Tamamlandı | Web önizlemesi ve Android JS paketi doğrulandı |
| 2 | Tulpar Prototip aracı, kamera ve temel kontroller | Tamamlandı | Native 3B model, üç kamera, sürüş kontrolleri ve web deneme alanı doğrulandı |
| 3 | Arcade-sim fizik motoru | Tamamlandı | Motor/vites, yüzey tutuşu, drift/nitro, çarpışma/hasar, süspansiyon ve atlayış doğrulandı |
| 4 | Spline pist, İstanbul rotası ve tur sayacı | Bekliyor | — |
| 5 | HUD, yarış akışı, sonuç ekranı ve öğretici | Bekliyor | — |
| 6 | AI rakipler ve sivil trafik | Bekliyor | — |
| 7 | 14 araç ve özelleştirme altyapısı | Bekliyor | — |
| 8 | 8 bölge/pist, hava ve gün-gece döngüsü | Bekliyor | — |
| 9 | 12 yarış modu ve kuralları | Bekliyor | — |
| 10 | Hikâye, kariyer, patronlar, Türkiye haritası ve diyaloglar | Bekliyor | — |
| 11 | Garaj, ekonomi, geliştirme ve mağaza | Bekliyor | — |
| 12 | Ses, müzik, parçacık efektleri ve fotoğraf modu | Bekliyor | — |
| 13 | Görevler, başarımlar, liderlik ve özel etkinlikler | Bekliyor | — |
| 14 | Optimizasyon, test, erişilebilirlik, README ve son düzenleme | Bekliyor | — |

## Şu An Yapılan
Aşama 3 tamamlandı. Aşama 4 henüz başlamadı; sıradaki iş spline pist üreteci ve İstanbul Boğaz Gecesi rotasıdır.

## Sıradaki Adım
1. Spline tabanlı test pisti oluşturucusunu ekle.
2. İstanbul – Boğaz Gecesi rotasını, kerb ve bariyerleri kur.
3. Pist mesafesini tur sayacı ve HUD ile bağla.
4. Web ve Android paketlerini yeniden doğrula.

## Tamamlanan Özellikler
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

## Bilinen Hatalar ve Eksikler
- Expo Go'da gerçek cihaz ve eğim sensörü testi henüz yapılmadı.
- Pist spline'ı, yarış turu ve AI/trafik sonraki aşamalarda geliştirilecek.
- Web önizlemesi 3B yerine etkileşimli 2B sürüş fallback'i gösterir.
- Slipstream ve yakın geçiş bonusları fizik girdisi olarak hazır; rakip/trafik kaynağı Aşama 6'da bağlanacak.

## Mimari Kararlar
- Expo SDK 58.1.0, React Native 0.88.1 ve React 19.3.0: güncel Expo 58 uyumlu temel.
- Expo Router ile dosya tabanlı ekranlar; `src/app` altında route'lar.
- Native 3D için React Three Fiber ve expo-gl; Replit web görünümü için çökmeden açılan React Native web fallback'i.
- Uygulama yatay ekran için yapılandırılır; fizik, UI ve oyun verileri ayrı modüllerde tutulur.
- Sürüş girdileri ve hareket durumu kare döngüsünde mutable ref olarak tutulur; hız göstergesi 10 Hz güncellenir.
- React Native 0.88.1'in motor gereksinimini karşılamak için Node.js 24 kullanılır.
- Fizik ayarları `src/constants/vehiclePhysics.ts` içinde; oyun döngüsü 60 Hz sabit adımlı arcade-sim integrasyonuyla çalışır.
- Araç çarpışma tepkisi fizik modülünde bağımsızdır; AI/trafik gövdeleri eklendiğinde ortak kullanılabilir.

## Önemli Dosyalar
| Yol | Görevi |
|---|---|
| `App.tsx` | Uygulama giriş ekranı |
| `src/game/GameScene.native.tsx` | Native 3D test sahnesi |
| `src/game/GameScene.web.tsx` | Web önizlemesi için güvenli sahne |
| `src/game/DriveScene.native.tsx` | Prosedürel araç ve native test pisti |
| `src/game/DriveScene.web.tsx` | Etkileşimli web sürüş fallback'i |
| `src/game/vehicleMotion.ts` | Temel hareket modeli ve sürüş girdileri |
| `src/game/physics/arcadePhysics.ts` | Motor, vites, tutuş, drift, nitro ve çarpışma hesapları |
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
- Expo Go (internet tüneli): `npm run start:expo-go`, QR kodu Expo Go ile tara.
- Yatay yön ve native splash ayarları kurulum sonrasında yeni bir native uygulama derlemesinde görünür; Expo Go kendi splash ekranını gösterir.
- TypeScript kontrolü: `npm run typecheck`

## Oturum Günlüğü
- 2026-11-29 – Aşama 1 tamamlandı; Expo, marka başlangıç ekranı, native 3D paketi, web fallback ve Replit çalıştırma akışı kuruldu.
- 2026-11-29 – Aşama 2 tamamlandı; prosedürel araç, sürüş alanı, kamera ve kontroller eklendi, web ve Android paketleri doğrulandı.
- 2026-11-29 – Aşama 3 tamamlandı; otomatik şanzıman, yüzey fiziği, drift/nitro, çarpışma/hasar, süspansiyon ve atlayış doğrulandı.
