# Aşama 20 — GLB varlık önbelleği kaynak temizliği

## Bulgu
RaceEngine kendi dispose akışında araç ve sahne kaynaklarını temizliyordu ancak AssetManager'ın GLTF önbelleği temizlenmiyordu. Önbellekteki GLB sahneleri geometri ve kaynak materyalleri bellekte tutabiliyordu.

## Değişiklikler
- AssetManager.dispose artık idempotent.
- Önbellekteki GLTF sahnelerinin geometri, materyal ve materyal dokuları tekilleştirilerek dispose ediliyor.
- Henüz yüklenmekte olan GLTF istekleri tamamlandığında kaynak temizliği yapılıyor.
- Dispose sonrasında yeni AssetManager yükleme isteği reddediliyor.
- RaceEngine dispose sırasında, araç grupları kaldırıldıktan sonra AssetManager.dispose çağırıyor.

## Kontroller
- AssetManager.js ve Engine.js sözdizimi: başarılı.
- Kaynak kontrolleri: 5/5 başarılı.
- Gerçek WebGL bellek profili, sayfa yeniden başlatma testi ve Android tablet testi: yapılmadı.
