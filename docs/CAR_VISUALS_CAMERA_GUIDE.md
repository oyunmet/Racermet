# APEX araç görselleri ve kamera

## Araç aydınlatması

- Araç GLB ve yedek modellerine fiziksel baş/stop lambası lensleri eklenir.
- Lensler, mevcut glow sprite katmanlarıyla birlikte çalışır; görsel parıltı ile gövde üzerinde görülen lamba yüzeyi ayrılır.
- Oyuncu ve rakip araçların fren lambası yoğunluğu frenleme durumuna göre artar.

## Yedek araç ayrıntıları

GLB yüklenemediğinde kullanılan düşük maliyetli yedek araçta:
- Ön hava girişi,
- Yan aynalar,
- Metal alaşım jant halkaları ve göbekleri,
- Dönen tekerlek grupları
bulunur.

Tekerlek dönüşü mevcut `updateWheels` API'siyle uyumludur; tekerlek grubu dönerken lastik ve jant ayrıntıları birlikte hareket eder.

## Kamera

- Takip kamerası hız arttıkça hafifçe geriye açılır.
- Yanal hız, takip kamerasında kontrollü bir kadraj kayması oluşturur.
- Drift/yanal hareket sırasında ufuk çizgisine sınırlı ve yumuşak bir kamera yatışı uygulanır.
- Mevcut üç kamera modu ve kamera değiştirme kontrolü korunur.

## Doğrulama ve sınırlar

Kaynak dosyalarının sözdizimi kontrolü yapılmıştır. Vite build, gerçek GLB görsel doğrulaması, Android tablet FPS ve cihaz üstü kamera hissi testi bu aşamada çalıştırılmamıştır. GLB varlıklarının lisans bilgisi ayrıca doğrulanmalıdır.
