# Aşama 19 — Adaptif grafik düşürmede Bloom kaynak temizliği

## Sorun
FPS iki kontrol boyunca 34'ün altında kaldığında adaptif kalite sistemi post-processing composer referansını null yapıyordu. Composer'ın render target kaynakları bu geçişte açıkça dispose edilmiyordu.

## Değişiklik
- Bloom pass için desteklenen dispose çağrısı yapılır.
- EffectComposer render target kaynakları dispose edilir.
- Ardından composer ve bloom referansları null yapılır.
- FPS eşiği ve adaptif kalite davranışı değiştirilmedi.

## Kontroller
- Engine.js sözdizimi: başarılı.
- Kaynak temizliği sıralaması ve eşik kontrolleri: {"bloomDispose":true,"composerDispose":true,"cleanupBeforeNull":false,"fallbackStillTriggered":true}.
- Gerçek düşük FPS cihaz testi ve WebGL bellek profili: yapılmadı.
