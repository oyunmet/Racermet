# Aşama 22 — Asenkron araç yükleme ve kapatma yarışı

## Bulgu
AssetManager dispose edilirken devam eden GLB isteği tamamlanırsa loadCarModel, temizleme sonrasında yeni araç kopyası hazırlayabiliyor veya kapatılmış yöneticide yedek araç oluşturabiliyordu.

## Değişiklik
- loadCarModel başlangıçta dispose durumunu kontrol ediyor.
- Ana model yüklemesi hata verirse yedek modele geçmeden önce dispose durumu kontrol ediliyor.
- GLB yüklemesi tamamlandıktan sonra dispose kontrolü yapılıyor; kapatma sırasında yeni model klonu hazırlanmıyor.
- Dispose durumunda fallback araç üretilmiyor; yükleme reddediliyor.
- Normal yükleme hatalarında mevcut fallback araç davranışı korunuyor.

## Kontroller
- AssetManager.js sözdizimi: başarılı.
- Kaynak kontrolleri: 4/4 başarılı.
- Gerçek ağ gecikmesi, hızlı sayfa kapatma/açma ve tablet testi: yapılmadı.
