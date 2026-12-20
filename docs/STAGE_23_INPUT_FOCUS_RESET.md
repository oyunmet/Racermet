# Aşama 23 — Odak kaybında kontrol kilitlenmesini önleme

## Bulgu
Input.blur olayında yalnızca klavye tuşları temizleniyordu. Mobil dokunmatik throttle, fren, direksiyon, el freni veya nitro girdisi basılı kalırsa sekme arka plana geçtiğinde oyun tekrar açıldığında kontrol takılı kalabilirdi.

## Değişiklikler
- Input.reset() klavye tuşlarını, bütün dokunmatik girdileri ve yumuşatılmış direksiyon değerini sıfırlar.
- Pencere odağı kaybolduğunda reset çağrılır.
- Yarış sekmesi gizlendiğinde oyun duraklatılmadan önce kontroller sıfırlanır.
- Input.dispose da aynı merkezi reset metodunu kullanır.

## Kontroller
- Input.js ve Engine.js sözdizimi: başarılı.
- Kaynak kontrolleri: 6/6 başarılı.
- Gerçek iOS/Android dokunmatik cihazda sekme değiştirme testi: yapılmadı.
