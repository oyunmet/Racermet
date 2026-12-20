# Aşama 25 — Mobil yarış tuşlarında pointer capture

## Bulgu
Dokunmatik tuşlarda pointerLeave olayı, parmak butonun sınırından çıktığında basılı girdiyi erken bırakabiliyordu. Bu da özellikle direksiyon ve gaz kullanımında kesintiye yol açabilirdi.

## Değişiklik
- Basışta pointer capture etkinleştirilir.
- Parmağın buton dışına hareket etmesi basılı girdiyi kesmez.
- Pointer up/cancel olaylarında girdi bırakılır ve capture serbest bırakılır.
- Tarayıcı capture'ı kendisi sonlandırırsa lost-pointer-capture güvenlik temizliği yapar.
- Capture desteklenmeyen gömülü tarayıcılar için korumalı fallback bırakılır.

## Kontroller
- Kaynak kontrolleri: 6/6 başarılı.
- JSX derlemesi ve fiziksel cihaz testi bu ortamda çalıştırılmadı.
