# GÖREV: TULPAR yarış oyununu baştan sona onar ve 3D kalitesini yükselt

## Proje bağlamı
- TULPAR — Anadolu'nun Hız Efsanesi. Expo SDK 58, React Native 0.88, TypeScript.
- Native sürüş sahnesi Expo GL, tarayıcı sürüş sahnesi Three.js WebGL kullanıyor.
- Web sürümü Vercel'de yayında. Repo: oyunmet/Racermet, dal: main.
- Garajda CC0 lisanslı bir Formula GLB modeli ve özgün GLB'ler var.
- Menü, harita ve hikâye ekranları var; sürüş sahnesi bozuk.

## Çalışma kuralları (çok önemli)
1. Kod yazmadan önce projeyi oku: package.json, App.tsx, src/ ve tools/ klasörlerini incele. Mevcut mimariyi koru, gereksiz yeniden yazma.
2. İşi aşamalara böl. Her seferinde SADECE bir aşama yap, bitirince dur ve bana özet ver.
3. Her aşama sonunda PROGRESS.md dosyasını güncelle: yapılanlar, kalanlar, bilinen hatalar, sonraki aşama. Ben "kaldığın yerden devam et" dediğimde önce PROGRESS.md'yi oku.
4. Her aşama sonunda `npx tsc --noEmit` ile tip hatalarını kontrol et ve düzelt. Çalışan özellikleri bozma.
5. Dosyaları eksiksiz yaz, "geri kalanı aynı" gibi kısaltma yapma.
6. Performans öncelikli: mobilde 60 FPS hedefle. Geometri/malzemeleri yeniden kullan, gereksiz render ve gölge kullanma.
7. Yeni bağımlılık eklemeden önce nedenini söyle. Harici model indirme, tüm 3D nesneleri kodla (procedural) üret ya da mevcut GLB'leri kullan.

## Bilinen hatalar
- Gaz tuşuna basınca araç geri gidiyor, fren/gaz tuşları düzgün çalışmıyor.
- Joystick hiç çalışmıyor. İstediğim: joystick yerine direksiyon simidi.
- Pist kendi üzerinden geçiyor (kapanmayan/çakışan çizgi).
- Ortam boş: ağaç, bina, tabela, dağ, gökyüzü yok.
- Araç modelleri çok basit, rakip araçlar düzgün davranmıyor.
- HUD birbirinin üstüne biniyor, menü akışında sorunlar var.

## AŞAMA 1 — Denetim ve kontroller (önce bunu yap)
- Projedeki tüm sürüş koduna bak ve sorunların kök nedenini bul, listele.
- Gaz/fren mantığını düzelt: gaz ileri iter, fren yavaşlatır, geri vites ancak durunca ve ayrı tuşla.
- Joystick'i kaldır, yerine dokunmatik direksiyon simidi yap: parmakla döndürülür, bırakınca yumuşakça ortaya döner, dönüş açısı araç yönüne yumuşak bağlanır.
- Gaz ve fren pedalları ekranın sağında, çoklu dokunuşla direksiyonla aynı anda çalışmalı.
- Klavye desteği (web): ok tuşları / WASD.
- Basit ve gerçekçi sürüş fiziği: ivme, sürtünme, viraj kayması, azami hız.

## AŞAMA 2 — Pist
- Kendi üstünden geçmeyen, kapalı, düzgün bir döngü pist üret (spline tabanlı, kontrol noktaları kendini kesmeyecek şekilde).
- Yol yüzeyi, şerit çizgileri, kerb (yan şerit), bariyerler, başlangıç/bitiş çizgisi ve kontrol noktaları.
- Pistten çıkınca yavaşlama, bariyere çarpınca sekme.
- Birden fazla pist (en az 3), her biri Türkiye'den bir bölgeden ilham alsın (Kapadokya, Karadeniz, Ege kıyısı gibi).

## AŞAMA 3 — Ortam
- Gökyüzü (gradyan veya skybox), güneş ışığı, hafif sis ile uzaklık derinliği.
- Pist kenarında ağaç, kaya, bina, tabela, direk, çit; bölgeye göre farklı.
- Çok sayıda aynı nesne için instancing kullan (performans).
- Uzak nesneler için basit LOD, kameranın görmediği nesneleri çizme.

## AŞAMA 4 — Araçlar ve rakipler
- Araç modelleri: gövde, tekerlekler, camlar, farlar, stop lambaları, spoyler; tekerlekler dönsün, direksiyonla ön tekerlekler yönlensin.
- Mevcut GLB modellerini doğru yükle, ölçek ve pivot sorunlarını düzelt.
- Araç renk/boya seçimi ve gölge.
- Rakip araçlar pist çizgisini takip eden yapay zekâyla sürsün, zorluk seviyesine göre hızları değişsin, birbirine çarpınca sekme olsun.
- Sıralama (1., 2., 3.) ve tur sayacı doğru çalışsın.

## AŞAMA 5 — Menü ve HUD
- HUD'u yeniden düzenle: hız göstergesi, tur, sıra, mini harita, süre. Hiçbir öğe üst üste binmesin, farklı ekran boyutlarında (telefon ve tablet, dikey ve yatay) düzgün görünsün.
- Menü akışını (ana menü → harita → araç seçimi → yarış → sonuç) baştan sona test et ve tüm butonları çalışır hâle getir.
- Duraklat, yeniden başlat, çıkış, ses aç/kapat.

## AŞAMA 6 — Cila
- Kamera: arkadan takip, hıza göre mesafe/görüş açısı değişimi, hafif sarsıntı.
- Parçacık efektleri: egzoz, toz, lastik izi (hafif tut).
- Ses: motor sesi hızla değişsin.
- Son performans kontrolü, gereksiz kod temizliği, PROGRESS.md son güncelleme.

## Şimdi yapılacak
Sadece AŞAMA 1'i yap. Önce bulduğun hataların kök nedenlerini kısaca listele, sonra düzelt, tsc ile kontrol et, PROGRESS.md'yi güncelle ve dur.