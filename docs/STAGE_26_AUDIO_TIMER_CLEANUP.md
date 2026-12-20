# Aşama 26 — Gecikmeli ses efektlerinin yaşam döngüsü

## Bulgu
Altın toplama ve yarış bitişi sesleri kısa gecikmeli setTimeout çağrıları kullanıyordu. Ses motoru bu callback'ler çalışmadan dispose edilirse callback'ler kuyrukta gereksiz yere kalıyordu.

## Değişiklik
- Gecikmeli SFX zamanlayıcıları Set içinde izleniyor.
- Altın ve bitiş melodisi zamanlayıcıları merkezi yardımcı üzerinden oluşturuluyor.
- Çalışan zamanlayıcı callback'i kendi kaydını temizliyor ve motorun hâlâ aktif olduğunu doğruluyor.
- dispose bütün bekleyen timeout'ları iptal edip Set'i temizliyor.
- Var olan müzik interval temizliği korunuyor.

## Kontroller
- AudioEngine.js sözdizimi: başarılı.
- Kaynak kontrolleri: 6/6 başarılı.
- Tarayıcı Web Audio playback ve dispose sırasında işitsel test: yapılmadı.
