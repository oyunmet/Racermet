# Aşama 18 — Lastik izi GPU aktarımını toplulaştırma

## Değişiklikler
- Lastik izi InstancedMesh instance buffer'ı dinamik kullanım için işaretlendi.
- Her lastik izi eklemesinde GPU güncelleme bayrağı açılmıyor.
- Bir karede kaç lastik izi eklenirse eklensin instance buffer güncellemesi Effects.update içinde tek seferde işaretleniyor.
- Görsel iz yerleşimi ve 150 izli döngüsel havuz davranışı korunuyor.

## Kontroller
- Effects.js sözdizimi: başarılı.
- Dinamik buffer, dirty flag ve kare başına tek upload işareti kontrolleri: 3/3 başarılı.
- Gerçek GPU draw/upload profili ve tablet FPS testi: yapılmadı.
