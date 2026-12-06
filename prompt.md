GÖREV: Bu repodaki TÜM eski kodu sil (.git hariç) ve sıfırdan, mobil tarayıcıda çalışan, Asphalt 8 tarzı arcade bir 3D yarış oyunu kur. Eski oyun bozuktu; hiçbir eski dosyayı veya fikri referans alma.

TEKNOLOJİ
- Vite + TypeScript + React (yalnızca menü/HUD için) + Three.js (@react-three/fiber, @react-three/drei) + Rapier (@dimforge/rapier3d-compat) fizik + Zustand durum yönetimi.
- Tamamen web: Vercel'e deploy edilebilir (build: npm run build, çıktı: dist). React Native/Expo KULLANMA.
- Arayüz dili Türkçe. Kod yorumları Türkçe.

HEDEF KALİTE
- Mobilde 60 FPS hedefi, düşük cihazda otomatik kalite düşürme (gölge, parçacık, çözünürlük ölçeği). FPS göstergesi debug modunda.
- Yatay (landscape) ekran zorunlu; dikeyde "Telefonu yatay çevir" uyarısı.
- Her aşama sonunda npm run build hatasız geçmeli, çalışır halde git commit atılmalı.

AŞAMA 1 – İSKELET VE ARAÇ HİSSİ (en önemli)
- Sahne, ışık, gökyüzü, sis, tek düz test pisti.
- Arcade araç fiziği: raycast tabanlı süspansiyon, ivmelenme/fren eğrileri, yanal tutuş, hız arttıkça direksiyon azalması, el freniyle drift, drift sırasında nitro dolumu.
- Nitro: basılı tutunca hız artışı, FOV genişlemesi, kamera sarsıntısı, hız çizgileri efekti, bitince soğuma.
- Takip kamerası: yumuşak lerp, hıza göre uzaklaşma ve FOV, drift'te hafif yan açı.
- Kontroller: mobilde sol altta dokunmatik direksiyon, sağ altta GAZ/FREN, NİTRO ve EL FRENİ butonları, isteğe bağlı eğim (gyro) sensörü. Masaüstünde WASD/ok tuşları + Boşluk (el freni) + Shift (nitro). Çoklu dokunuş sorunsuz çalışmalı.
- Araç modeli: önce prosedürel (kutu+tekerlek) yer tutucu; model katmanı glTF ile değiştirilebilir olsun. Telifsiz (CC0) model kullanılacaksa kaynağını ve lisansını README'ye yaz, uydurma link verme.

AŞAMA 2 – PİST SİSTEMİ
- Pistler CatmullRom spline kontrol noktalarından üretilsin (yol mesh'i, kerb, bariyer, çizgiler otomatik).
- Görünmez duvar yerine bariyer çarpışması: sürtünme ve hız kaybı, kamera sarsıntısı, kıvılcım.
- Checkpoint sistemi, tur sayacı, yanlış yöne gidişi algılama, pistten çıkınca geri koyma (reset) butonu.
- Optimizasyon: pist parçalarını chunk'la, görünmeyenleri çizme, instancing kullan.
- İlk pist: "İstanbul Boğaz Sahil Yolu". Sonra Kapadokya, Pamukkale, Karadeniz yaylası eklenebilecek JSON tabanlı pist formatı kur.

AŞAMA 3 – YAPAY ZEKA RAKİPLER
- 7 AI rakip (toplam 8 araç): spline üzerinde racing line takibi, zorluk seviyesine göre hız/hata payı, hafif rastgele hat sapması, rubber-banding (çok açık farkta ayarlama), çarpışmada tepki.
- Sıralama, önündeki rakip ve fark (sn) hesabı gerçek zamanlı.

AŞAMA 4 – OYUN DÖNGÜSÜ VE ARAYÜZ
- Ana menü, garaj (araç seçimi, renk), pist/mod seçimi, ayarlar (kalite, ses, kontrol hassasiyeti).
- Yarış başı 3-2-1 geri sayım; geri sayımda kontroller kilitli.
- HUD: hız, vites, RPM, nitro çubuğu, tur, süre, sıra, minimap.
- Yarış sonu ekranı: sıralama, en iyi tur, ödül puanı.
- Kariyer: puanla araç açma ve geliştirme (motor, nitro, tutuş). localStorage'a kaydet.
- Modlar: Tek yarış, Zamana karşı, Eleme.

AŞAMA 5 – CİLA
- Ses: WebAudio ile hıza/RPM'e bağlı motor sesi, lastik gıcırtısı, nitro, çarpma. Dosya gerekmeden sentezle.
- Efektler: lastik izi, drift dumanı, nitro alevi, yağmur ve gece/gündüz seçeneği.
- Yükleme ekranı, hata sınırı (error boundary), duraklatma menüsü.

KURALLAR
- Her aşamayı bitirmeden sonrakine geçme. Her aşamanın sonunda: ne yaptığını, nasıl test edeceğimi ve bilinen eksikleri kısaca yaz.
- Gerçek bir oyun mantığı olmayan süslü ama çalışmayan arayüz yazma. Çalışmayan özelliği "yakında" diye bırakma, ya yap ya listele.
- Tüm sabitleri (ivme, tutuş, nitro gücü) tek bir config dosyasında topla ki kolay ayarlayayım.
- README'ye kurulum, kontroller, mimari ve Vercel deploy adımlarını yaz.

Şimdi eski kodu sil, projeyi kur ve SADECE AŞAMA 1'i tamamla.