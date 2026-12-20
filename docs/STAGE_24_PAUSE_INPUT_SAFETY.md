# Aşama 24 — Duraklatma sırasında takılı kalan girdileri temizleme

## Bulgu
Dokunmatik bir kontrol basılıyken pause arayüzü açılırsa pointer-up olayı oyun kontrolüne ulaşmayabilir. Bu durumda tekrar yarışa dönüldüğünde eski gaz, fren, nitro veya direksiyon girdisi kalabilirdi.

## Değişiklik
- Yarış duraklatılırken Input.reset() çağrılır.
- Sabit zaman adımlayıcıdaki birikmiş kısmi süre sıfırlanır.
- Aynı pause durumunun tekrar uygulanması gereksiz ses/UI bildirimlerini üretmez.
- Bitmiş yarışın pause durumu değiştirilmez.
- Ses duraklatma ve state bildirimi akışı korunur.

## Kontroller
- Engine.js ve Input.js sözdizimi: başarılı.
- Kaynak kontrolleri: 6/6 başarılı.
- Gerçek cihazda dokunmatik pause/resume testi ve tarayıcı runtime testi: yapılmadı.
