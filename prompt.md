GÖREV: src/ klasöründeki mevcut oyun kodunu yok say ve tarayıcıda çalışan, yüksek çözünürlüklü, Asphalt 8 tarzı arcade 3D yarış oyununu SIFIRDAN yaz. index.html ve package.json dosyalarını koru; package.json'a gerekirse bağımlılık ekle.

AİDER KURALLARI (çok önemli)
- Her dosya en fazla 150 satır olsun. Büyük işi birçok küçük dosyaya böl.
- Bir mesajda yalnızca istenen ADIMI yap, sonraki adıma geçme.
- Her dosyayı eksiksiz yaz, "..." ile kısaltma.
- Kod yorumları ve arayüz metinleri Türkçe.
- Tüm sabitler src/config.ts içinde olsun.

TEKNOLOJİ
Vite + TypeScript + React (sadece menü/HUD) + Three.js (@react-three/fiber, @react-three/drei) + @react-three/postprocessing + Zustand. Fizik için Rapier KULLANMA, kendi arcade raycast fiziğini yaz (daha az hata riski).

YÜKSEK ÇÖZÜNÜRLÜK VE GÖRSEL KALİTE
- Canvas dpr={[1, 2]} olsun, antialias açık, toneMapping ACESFilmic, outputColorSpace sRGB.
- Gölge: directionalLight, 2048x2048 shadow map, araca göre takip eden gölge kutusu.
- Ortam: drei <Environment> (preset="sunset" veya "city"), gerçekçi yansımalar.
- Araç boyası: MeshPhysicalMaterial (metalness, roughness, clearcoat).
- Post-processing: Bloom (nitro ve farlar için), hafif vignette, hız arttıkça hareket bulanıklığı hissi (FOV + hız çizgileri).
- Pist: asfalt dokusu CanvasTexture ile prosedürel üretilsin (dosya indirmek gerekmesin), anisotropy 16, tekrar eden dokular.
- Kalite ayarı: Düşük / Orta / Yüksek. Yüksek: dpr 2, 2048 gölge, bloom. Düşük: dpr 1, 1024 gölge, bloom yok. Otomatik FPS düşüşünde kalite azalt (drei PerformanceMonitor).
- Araç modeli: önce prosedürel (gövde, kabin, 4 tekerlek, arka kanat, farlar). Daha sonra src/models/ klasöründen .glb yükleme desteği ekle (useGLTF). Model dosyası uydurma, ben CC0 modeli kendim indirip koyacağım.

ADIMLAR (her biri ayrı mesajla istenecek)

ADIM 0 – TEŞHİS
- src/debug.tsx: window.onerror ve unhandledrejection hatalarını ekranın üstünde kırmızı bir kutuda gösteren bileşen. React ErrorBoundary da aynısını göstersin.
- src/App.tsx: ErrorBoundary + Canvas + dönen bir küp, bir zemin, ışık. FPS yazısı sol üstte.
- Siyah ekran olmamalı, olursa hata ekranda yazmalı.

ADIM 1 – ARAÇ VE KONTROL
- src/config.ts, src/input.ts (klavye WASD/ok, Boşluk el freni, Shift nitro; dokunmatik butonlar için de aynı input store), src/vehicle/physics.ts (ivme, fren, yanal tutuş, hızla azalan direksiyon, drift, nitro), src/vehicle/Car.tsx (görsel model), src/camera/FollowCam.tsx (yumuşak takip, hıza göre FOV, delta sınırlı, NaN koruması).
- Fizik dosyasındaki tüm değerler NaN kontrolünden geçsin.

ADIM 2 – PİST
- src/track/spline.ts: CatmullRom ile kapalı pist, kontrol noktaları config'de.
- src/track/Track.tsx: yol mesh'i, kerb, bariyer, orta çizgi, çevre zemini, gökyüzü.
- Bariyer çarpışması: yavaşlama ve kıvılcım. Checkpoint, tur sayacı, reset butonu (R tuşu).

ADIM 3 – HUD VE MOBİL KONTROL
- src/ui/Hud.tsx: hız, vites, nitro çubuğu, tur, süre. Yatay ekran uyarısı.
- src/ui/TouchControls.tsx: direksiyon, GAZ, FREN, NİTRO, EL FRENİ; çoklu dokunuş.

ADIM 4 – AI RAKİPLER
- src/ai/Racer.ts: 7 rakip, spline takibi, zorluk seviyesi, rubber-banding. Sıralama ve fark hesabı.

ADIM 5 – MENÜ VE CİLA
- Ana menü, 3-2-1 geri sayım, yarış sonu ekranı, WebAudio motor sesi, drift dumanı, lastik izi, nitro alevi.

Her adım sonunda: yaptıklarını 3 satırda yaz, nasıl test edeceğimi söyle.
Şimdi bütün adımları sıra sıra yap