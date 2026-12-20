# Aşama 17 — Oyun kaynaklarının güvenli kapatılması

## Değişiklikler
- Engine, Track, Environment ve Obstacles dispose işlemleri tekrar çağrıldığında erken çıkar.
- Pist ve çevrede paylaşılan geometri, materyal ve dokular her temizleme kapsamı içinde Set ile tekilleştirilir.
- Engellerde paylaşılan geometri ve materyaller bir kez temizlenir.
- Motorun renderer/context temizleme adımı ikinci kez çalıştırılmaz.

## Kontroller
- Değiştirilen dört JavaScript dosyası sözdizimi kontrolü: başarılı.
- Kaynak temizliği kontrolleri: 5/5 başarılı.
- Gerçek tarayıcıda yeniden başlatma, WebGL bellek ve FPS testi: yapılmadı.
