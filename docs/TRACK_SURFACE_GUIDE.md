# APEX pist yüzeyi ve araç zemin teması

## Pist yüzey katmanları

- Asfalt, tekrarlanabilir prosedürel agrega ve lastik aşınma izleri içeren `asphaltTexture()` kullanır.
- Asfaltın aynı dokusundan sRGB dışı bir bump haritası türetilir; düşük kabartı değeri yüzeyde hafif mikro gölge oluşturur.
- Banketler ayrı beton dokusuna sahiptir; betonun uzunlamasına tekrar aralığı asfalt deseninden daha seyrektir.
- Pist dışı verge şeridi prosedürel çim dokusu kullanır.
- Kırmızı/beyaz kerb, kenar çizgileri, kesikli işaretler ve damalı start/finish işaretleri ayrı katmanlar olarak korunur.

## Araç zemin teması

Gerçek zamanlı gölgelerin tabletlerde kapalı olduğu kalite seviyelerinde oyuncu aracı altında yumuşak, prosedürel bir temas gölgesi çizilir. Gölge araç konumu ve yönüyle güncellenir; gerçek zamanlı gölge haritası gerektirmez. Kaynak kodundaki gölge mesh'i oyun motoru kapatılırken ayrıca temizlenir.

## Performans

- Pist dokuları tek sefer oluşturulur ve geometri boyunca tekrar kullanılır.
- Yeni pist ayrıntıları ek InstancedMesh yoğunluğu yaratmaz.
- Bump etkisi düşük tutulur; mobil cihazda gerçek GPU maliyeti ve görsel sonucu cihaz testiyle ölçülmelidir.
- Bu değişikliklerde araç fiziği, yol genişliği, bariyer çarpışma sınırları veya tur hesaplama sistemi değiştirilmemiştir.

## Doğrulama

Kaynak modüllerinin sözdizimi kontrol edilmiştir. Gerçek cihazda görüntü, FPS, GPU maliyeti ve gölge hizası henüz doğrulanmamıştır.
