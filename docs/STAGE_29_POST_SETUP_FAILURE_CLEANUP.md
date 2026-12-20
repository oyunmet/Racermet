# Aşama 29 — Başarısız post-processing kurulumunda kaynak temizliği

## Bulgu
Post-processing pass'leri sırayla oluşturuluyor. Kurulumun ortasında bir pass hata verirse composer ve bloom render target kaynakları oluşturulmuş ama `this.composer` alanına henüz aktarılmamış olabiliyordu.

## Değişiklik
- Composer ve bloom geçici yerel referanslarda tutuluyor.
- Kurulum tamamlanınca engine alanlarına atanıyor.
- Herhangi bir adım hata verirse oluşturulmuş bloom ve composer güvenli biçimde dispose ediliyor.
- Başarısız kurulumda engine alanları null kalıyor ve normal renderer fallback'i korunuyor.

## Kontroller
- Hata yolunda kısmi kaynak temizliği kaynak kod üzerinden incelendi.
- Gerçek WebGL context-loss ve yapay pass-failure testi bu ortamda çalıştırılmadı.
