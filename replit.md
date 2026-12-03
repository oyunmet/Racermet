# TULPAR proje yönergeleri

1. Her oturumun başında önce `PROGRESS.md` dosyasını tamamen oku.
2. Kullanıcı “kaldığın yerden devam et” veya benzeri bir şey derse: `PROGRESS.md` dosyasını oku, “Şu An Yapılan” ve “Sıradaki Adım” bölümlerine göre soru sormadan devam et. Tamamlanmış işleri tekrar yapma veya yeniden yazma.
3. Her önemli iş bittiğinde `PROGRESS.md` dosyasını güncelle ve commit at. GitHub push'unu kullanıcı yapar; `git push` çalıştırma ve push yapılmış gibi gösterme.
4. Mimari kararlar ve klasör yapısı için `PROGRESS.md` ve `README.md` dosyalarına uy; onlarla çelişme.
5. Oturum aniden kesilebilir; ilerleme kaydını işin sonunda değil, işin içinde sık sık güncelle.

## Çalıştırma
- `npm run start:web`: Replit web önizlemesi.
- `npm start`: Expo geliştirme sunucusu ve Expo Go QR kodu.
- `npm run start:expo-go`: Replit dışındaki telefondan test etmek için Expo tüneli.
- `npm run typecheck`: strict TypeScript kontrolü.
- `npm test`: Node.js yerleşik test çalıştırıcısıyla fizik, AI, kayıt, kariyer ve ekonomi senaryoları.
- `.replit` dosyasındaki Node.js 24 sürümünü koru; Expo 58 ve React Native 0.88 bu sürümü gerektirir.

## Proje kuralları
- Mevcut Expo / React Native yapısını koru; başka yığına taşıma.
- Yeni özellikleri `PROGRESS.md` içindeki aşama sırasına göre ekle.
- Native 3D sahne ile web fallback'ini ayrı platform dosyalarında tut.
- Harici 3B model veya ses eklenmesi istenirse yalnızca yeniden dağıtıma açık lisansları kullan; kaynak ve lisansı `CREDITS.md` dosyasına ekle. Marka veya lisansı belirsiz içerik ekleme.
