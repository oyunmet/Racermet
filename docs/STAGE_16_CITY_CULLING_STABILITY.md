# Stage 16 — Şehir hücrelerinde görünürlük geçişleri

## Yapılanlar
- Şehir hücreleri artık yalnızca hücre merkezinin uzaklığına göre gizlenmiyor.
- Hücrenin pist boyunca kapladığı yaklaşık yarım uzunluk görünürlük hesabına ekleniyor; böylece hücrenin uzak ucundaki yapılar erken kaybolmuyor.
- Görünür hücreler, gizleme sınırında 35 metrelik ek tolerans kullanıyor. Bu küçük histerezis, sınırda açılıp kapanma titreşimini azaltıyor.
- Mevcut 0,18 saniyelik güncelleme aralığı korunarak her karede tüm hücreleri kontrol etme maliyeti önleniyor.

## Doğrulama
- Environment.js statik JavaScript sözdizimi kontrolü.
- Hücre boyutu telafisi, görünürlük histerezisi ve güncelleme aralığı kaynak kontrolleri.
- Gerçek tarayıcı görsel testi ve Android tablet FPS ölçümü çalıştırılmadı.
