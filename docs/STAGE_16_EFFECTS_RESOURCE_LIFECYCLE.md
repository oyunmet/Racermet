# Aşama 16 — Efekt GPU kaynaklarının yaşam döngüsü

## Amaç
Yarış yeniden başlatıldığında ve motor nesnesi kapatıldığında efektlere ait WebGL kaynaklarının temizlenmesini güvenceye almak.

## Değişiklikler
- Parçacık havuzları, kendilerine özel duman/kıvılcım dokularını da dispose eder.
- Nitro alevlerinde iki alev ve çekirdekler arasında paylaşılan geometri yalnızca bir kez temizlenir.
- Nitro dış/çekirdek materyalleri açıkça dispose edilir.
- Efekt temizliği idempotent hale getirildi; tekrarlı dispose çağrıları kaynakları yeniden temizlemeye çalışmaz.
- Yarış motorunun mevcut `Effects.dispose()` çağrısı korunmuştur.

## Kontroller
- Effects.js sözdizimi kontrolü: başarılı.
- Kaynak temizliği kontrolleri: 4/4 başarılı.
- Gerçek cihazda WebGL bellek profili ve yeniden başlatma testi: yapılmadı.
