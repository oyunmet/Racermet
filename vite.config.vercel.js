import base44 from "@base44/vite-plugin";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Vercel yapı hedefi: statik SPA.
// Uygulama hiçbir sunucu fonksiyonu kullanmıyor (tüm veri erişimi tarayıcıdaki
// Base44 SDK'sı üzerinden), bu yüzden Vercel'de Cloudflare Workers yerine
// dist/client içine yazılan statik bir site üretmek yeterli.
// Base44'nin kendi yapısı (vite.config.js + Cloudflare eklentisi) değişmeden kalır.
export default defineConfig({
  plugins: [
    base44({
      hmrNotifier: false,
      navigationNotifier: false,
      analyticsTracker: false,
      visualEditAgent: false,
    }),
    tanstackStart({
      srcDirectory: "src",
      spa: {
        enabled: true,
        // Kabuk dosyası dist/client/index.html olarak yazılsın
        prerender: { outputPath: "/index" },
      },
    }),
    react(),
  ],
});