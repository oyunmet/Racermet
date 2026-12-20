# Stage 13 — Sürüş ve lastik tutuşu

Bu aşama, mevcut arcade sürüş modelini bozmadan araç tepkilerini daha okunur ve kontrollü hâle getirir.

## Değişiklikler

- El freni çekiliyken ve araç yeterli hızdayken direksiyon yaw tepkisine sınırlı destek eklendi; amaç ani spin değil, kontrollü drift başlatmayı kolaylaştırmak.
- El freni yavaşlatması hafifçe güçlendirildi.
- Lastik tutuşu çok yüksek hızlarda kademeli ve sınırlı biçimde azaltıldı.
- Islak zeminde ve pist dışındaki yüzeyde tutuş farkı daha belirgin hâle getirildi.
- Normal sürüşteki temel tutuş, araç istatistikleri, nitro, yarış turu ve skor akışı korunmuştur.

## Doğrulama sınırları

Kaynak kodu kontrolü yapılabilir; ancak gerçek sürüş hissi, fren mesafesi, drift dengesi ve dokunmatik cihaz performansı tarayıcıda/tablette oynanarak doğrulanmalıdır. Bu commit için cihaz üzerinde oynanış testi yapılmamıştır.
