# TULPAR proje yönergeleri

1. Her oturumun başında önce `PROGRESS.md` dosyasını tamamen oku.
2. Kullanıcı “kaldığın yerden devam et” veya benzeri bir şey derse: `PROGRESS.md` dosyasını oku, “Şu An Yapılan” ve “Sıradaki Adım” bölümlerine göre soru sormadan devam et. Tamamlanmış işleri tekrar yapma veya yeniden yazma.
3. Her önemli iş bittiğinde `PROGRESS.md` dosyasını güncelle, commit at ve GitHub'a push et. Push erişimi yoksa bunu açıkça bildir; başarısız push'u tamamlanmış gibi gösterme.
4. Mimari kararlar ve klasör yapısı için `PROGRESS.md` ve `README.md` dosyalarına uy; onlarla çelişme.
5. Oturum aniden kesilebilir; ilerleme kaydını işin sonunda değil, işin içinde sık sık güncelle.

## Çalıştırma
- `npm run start:web`: Replit web önizlemesi.
- `npm start`: Expo geliştirme sunucusu ve Expo Go QR kodu.
- `npm run start:expo-go`: Replit dışındaki telefondan test etmek için Expo tüneli.
- `npm run typecheck`: strict TypeScript kontrolü.
- `.replit` dosyasındaki Node.js 24 sürümünü koru; Expo 58 ve React Native 0.88 bu sürümü gerektirir.

## Proje kuralları
- Mevcut Expo / React Native yapısını koru; başka yığına taşıma.
- Yeni özellikleri `PROGRESS.md` içindeki aşama sırasına göre ekle.
- Native 3D sahne ile web fallback'ini ayrı platform dosyalarında tut.
- Harici marka, model, ses veya telifli içerik ekleme.
