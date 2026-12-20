# APEX İstanbul çevre sahnesi

## Yerel çevre varlıkları

Şehir binaları, ağaçlar ve dekorlar `src/game/config.js` içindeki `ENV_MODELS` üzerinden `public/models/` altından yüklenir. Yarış sahnesi bu temel çevre modelleri için harici CDN bağlantısına bağımlı değildir.

## İstanbul görsel öğeleri

- Uzak şehir siluetinde cami/kubbe ve minareler ile kuleler bulunur.
- Mevcut Boğaz köprüsü arka plan siluetidir.
- Pist üzerinden geçen yaya köprüsünün taban altı yüksekliği 8 metrenin üzerindedir; ayakları pist bariyerlerinin dışında konumlandırılır.
- Su yüzeyinde düşük ayrıntılı feribot siluetleri yer alır.
- Yol kenarlarında Türk bayrağı dokulu flamalar, banklar, saksılar ve çalı grupları bulunur.
- Bank, saksı ve çalılar InstancedMesh ile çizilir; adetleri kalite seviyesine göre değişir.

## Yerleşim ve performans

- Yerleşimler sabit seed ile üretilir.
- Yol kenarı nesneleri `Track.margin` ve `_fits()` kontrolü ile pist açıklığının dışında tutulur.
- GLB bina/ağaç/dekor örnekleri 12 şehir hücresine dağıtılır ve kamera mesafesine göre görünürlükleri azaltılır.
- Düşük kalite seviyesi daha az GLB, ağaç, yaya ve çevre dekoru üretir.
- Bu değişiklikler görsel çevre öğeleridir; pist geometrisi, sürüş fiziği ve çarpışma bariyerleri değiştirilmemiştir.

## Doğrulama notu

Kaynak kodu sözdizimi ve model yolları kontrol edilmiştir. Gerçek cihazda görsel inceleme, FPS, GPU bellek ve draw-call ölçümü henüz yapılmamıştır. GLB dosyalarının lisans/provenans bilgisi doğrulanmadan yeni lisans iddiası yapılmamalıdır.
