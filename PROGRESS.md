# TULPAR – İlerleme Kaydı
Son güncelleme: 2026-11-29 21:53 Europe/Istanbul
Genel durum: Aşama 1/14 – %7

## Aşama Durumu
| # | Aşama | Durum: Bekliyor/Devam Ediyor/Tamamlandı | Notlar |
|---|---|---|---|
| 1 | Proje iskeleti, Expo kurulumu, landscape, boş 3D sahne, FPS, TULPAR kimliği | Tamamlandı | Web önizlemesi ve Android JS paketi doğrulandı |
| 2 | Tulpar Prototip aracı, kamera ve temel kontroller | Bekliyor | — |
| 3 | Arcade-sim fizik motoru | Bekliyor | — |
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
Aşama 1 tamamlandı. Sıradaki aşama: Tulpar Prototip aracı, kamera takibi, eğim ve dokunmatik sürüş kontrolleri.

## Sıradaki Adım
1. Prosedürel Tulpar Prototip gövdesini oluştur.
2. Kamerayı aracı izleyecek şekilde bağla.
3. Eğim sensörü ve gaz/fren/sağ-sol dokunmatik kontrollerini ekle.
4. Temel hareketi telefonda ve güvenli web fallback'inde doğrula.

## Tamamlanan Özellikler
- Expo SDK 58 + React Native/TypeScript proje iskeleti ve Expo Router giriş akışı.
- Yatay yön, TULPAR splash/ikon/vektör amblem ve Replit web önizlemesi.
- Native 3B sahne kodu Android için paketlendi; web fallback'i tarayıcıda açıldı.
- FPS göstergesi eklendi.
- Strict TypeScript ve Expo bağımlılık uyumluluk kontrolleri geçti.

## Bilinen Hatalar ve Eksikler
- Expo Go'da gerçek cihaz testi henüz yapılmadı.
- Oyun içi hareket, araç ve yarış özellikleri henüz eklenmedi.

## Mimari Kararlar
- Expo SDK 58.1.0, React Native 0.88.1 ve React 19.3.0: güncel Expo 58 uyumlu temel.
- Expo Router ile dosya tabanlı ekranlar; `src/app` altında route'lar.
- Native 3D için React Three Fiber ve expo-gl; Replit web görünümü için çökmeden açılan React Native web fallback'i.
- Uygulama yatay ekran için yapılandırılır; fizik, UI ve oyun verileri ayrı modüllerde tutulur.

## Önemli Dosyalar
| Yol | Görevi |
|---|---|
| `App.tsx` | Uygulama giriş ekranı |
| `src/game/GameScene.native.tsx` | Native 3D test sahnesi |
| `src/game/GameScene.web.tsx` | Web önizlemesi için güvenli sahne |
| `src/app/index.tsx` | Expo Router ana rotası |
| `src/ui/LandingScreen.tsx` | TULPAR başlangıç görünümü |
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
