# APEX pist atmosferi ve rakip sürüşü

## Tünel ayrıntıları

- Mevcut tünel kemerleri ve tavan aydınlatmaları korunur.
- Her tünel segmentine alt duvar seviyesinde altı yansıtıcı eklenir.
- Yansıtıcılar tek bir `InstancedMesh` ile çizilir; her reflektör için ayrı draw call oluşturulmaz.
- Segment başına ince bir tavan taşıyıcı kirişi eklenir.

## Rakip sürüş davranışı

- Rakipler viraj yaklaşımındaki eğriliğe göre hızlarını yumuşak biçimde azaltır.
- Öndeki araçlar pist turu mesafesi dikkate alınarak tespit edilir; start/finish çizgisini geçen araçlar da hesaba katılır.
- Sollama öncesinde iki yan şerit değerlendirilir ve yakın trafik/kenar güvenliği puanlanır.
- Seçilen sollama şeridi kısa süre sabitlenerek sağ-sol kararsız şerit değişimi engellenir.
- Direksiyon açısı yumuşatılarak ön tekerlek animasyonuna aktarılır.
- Yakın takipte hız kontrollü biçimde düşürülür.

## Korunan sistemler

- Mevcut intro sinematik kamera, üç saniyelik start countdown ve start ışıkları korunur.
- Mevcut tünel/boğaz köprüsü/şehir çevresi yapıları yeniden kullanılmaktadır.
- Yeni harici model veya paket eklenmemiştir.

## Doğrulama sınırları

Bu aşamada kaynak sözdizimi ve kod yolları statik olarak kontrol edilmiştir. Vite build, tarayıcıda gerçek oynanış, rakip sollama davranışı ve Android tablet FPS testi cihazda ayrıca doğrulanmalıdır.
