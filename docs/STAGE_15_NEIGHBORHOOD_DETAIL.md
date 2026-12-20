# Stage 15 — Pist çevresinde mahalle dokusu

## Yapılanlar
- Daha önce tanımlı olan ev/mahalle katmanı artık yarış ortamına ekleniyor.
- Ev sayısı cihaz kalite seviyesine göre 30 / 42 / 54 olarak ölçekleniyor.
- Ev gövdeleri ve çatıları tek tek mesh yerine hücre başına InstancedMesh gruplarıyla çiziliyor.
- Ev grupları mevcut şehir hücresi uzaklık görünürlüğünü kullanıyor; kamera uzaklaştığında ilgili hücre gizleniyor.
- Pencere dokusu, çatı biçimi ve pist güvenlik mesafesi korunuyor.
- Evlerin çatı yönleri gövde yönleriyle hizalanıyor.

## Doğrulama
- Environment.js statik JavaScript sözdizimi kontrolü.
- Ev katmanının çağrıldığı, kaliteye göre yoğunluk ayarlandığı ve instancing/culling kullandığı kaynak kontrolleri.
- Gerçek tarayıcı render testi, Android tablet FPS ölçümü ve görsel çakışma testi bu aşamada çalıştırılmadı.
