# Aşama 30 — Yaya animasyonunda frame allocation azaltımı

## Bulgu
Çevre sistemi her animasyon karesinde `_updateWalkers()` içinde yeni bir `THREE.Object3D` oluşturuyordu. Bu nesne yalnızca iki InstancedMesh için matris hesaplamakta kullanılıyor ve kareler arasında saklanmasına gerek yok.

## Değişiklik
- Yaya sistemi kurulurken tek bir transform helper oluşturuluyor.
- Her kare aynı helper'ın pozisyon, rotasyon ve ölçeği güncellenerek kullanılıyor.
- Environment dispose edilirken helper ve yaya kayıtları serbest bırakılıyor.

## Beklenen etki
Özellikle 60 FPS hedefinde gereksiz kısa ömürlü nesne üretimi ve buna bağlı çöp toplayıcı baskısı azalır. Görsel konumlandırma ve instancing davranışı değişmez.

## Kontroller
- Kod farkı ve helper'ın tek sefer oluşturulup yeniden kullanılması kaynak üzerinden kontrol edildi.
- Gerçek cihaz FPS/GC ölçümü ve Vite build bu ortamda çalıştırılmadı.
