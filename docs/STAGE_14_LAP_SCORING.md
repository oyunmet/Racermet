# Stage 14 — Tur bazlı puan kapıları

## Değişiklik
- Drift kapıları ve zamana karşı kontrol noktaları artık tek seferlik `passed` bayrağı yerine son tetiklendikleri tur numarasını saklar.
- Yarış motoru mevcut tur numarasını engel sistemine iletir.
- Her kapı/kontrol noktası her turda bir kez puan verir; aynı tur içinde tekrar tekrar tetiklenmez.
- Koniler, lastik engelleri ve hareketli varillerin çarpışma davranışı değiştirilmedi.

## Kontroller
- `Engine.js` ve `Obstacles.js` için statik JavaScript sözdizimi kontrolü.
- Tur numarasının iletildiği ve puan kapılarının tur başına bir kez tetiklendiği kaynak kontrolü.
- Tarayıcıda gerçek oynanış/build testi bu aşamada çalıştırılmadı.
