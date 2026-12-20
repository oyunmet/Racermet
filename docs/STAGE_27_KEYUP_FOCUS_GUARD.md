# Aşama 27 — Klavye tuşlarının odak değişiminde güvenli bırakılması

## Bulgu
Bir oyun tuşuna basılıyken odak bir INPUT/TEXTAREA alanına taşınırsa keyup olayı form alanından gelebilir. Eski akış form alanı kontrolünü keyup temizliğinden önce yaptığı için tuş Set içinde takılı kalabiliyordu.

## Değişiklik
- Keyup olayları hedef elementten bağımsız olarak önce kayıtlı tuşu temizliyor.
- INPUT, TEXTAREA ve contentEditable alanlarında yeni oyun tuşu basışları hâlâ yok sayılıyor.
- Tekrarlanan keydown filtrelemesi ve kamera/pause kısayolları korunuyor.

## Kontroller
- Input.js sözdizimi: başarılı.
- Kaynak kontrolleri: 6/6 başarılı.
- Gerçek klavye ve tarayıcı odak testi: yapılmadı.
