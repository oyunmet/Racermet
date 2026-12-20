# Aşama 28 — Asenkron post-processing yaşam döngüsü koruması

## Bulgu
Masaüstü kalite seviyesinde `init()`, post-processing modüllerini dinamik import ile bekliyordu. Ekran bu bekleme sırasında kapatılırsa `dispose()` renderer'ı ve sahneyi serbest bırakabiliyordu. Import daha sonra tamamlandığında eski akış composer kurup observer/listener ekleyebilir ve render döngüsünü yeniden başlatabilirdi.

## Değişiklik
- Post-processing importları tamamlandıktan sonra renderer/sahne/kamera ve disposed durumu doğrulanıyor.
- `init()`, post-processing beklemesinden döndüğünde engine dispose edilmişse kurulumu sonlandırıyor.
- Böylece kapanmış yarış ekranı için yeni composer, ResizeObserver, visibility listener veya RAF döngüsü oluşturulmuyor.

## Kontroller
- Değişiklik yalnızca mevcut dinamik import ve init akışına guard ekler.
- GitHub kaynak kontrolüyle anchor ve guard varlığı doğrulanmalı.
- Vite build ve tarayıcıda hızlı unmount testi bu entegrasyon ortamında çalıştırılmadı.
