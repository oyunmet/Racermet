# Aşama 21 — Yağmur ve parçacık GPU buffer iyileştirmesi

## Değişiklikler
- Yağmur parçacıklarının konum BufferAttribute'u DynamicDrawUsage olarak işaretlendi.
- Duman/kıvılcım havuzunda konum, boyut ve alfa BufferAttribute'ları DynamicDrawUsage olarak işaretlendi.
- Mevcut parçacık sayıları, animasyon ve görünüm davranışı değiştirilmedi.
- Her karede güncellenen buffer'ların kullanım amacı GPU'ya önceden bildirildi.

## Kontroller
- Environment.js ve Effects.js sözdizimi: başarılı.
- Kaynak kontrolleri: 5/5 başarılı.
- Gerçek GPU profili, tarayıcı testi ve tablet FPS ölçümü: yapılmadı.
