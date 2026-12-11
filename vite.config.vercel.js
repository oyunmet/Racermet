import { fileURLToPath } from "node:url";
import base44 from "@base44/vite-plugin";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const cloudflareShim = fileURLToPath(new URL("./src/lib/vercel/cloudflare-workers.js", import.meta.url));

// Vercel (Node) ortamında Cloudflare Workers çalışma zamanı bulunmaz; Base44'nin
// yönetilen hata-raporlama dosyası "cloudflare:workers" import eder. Bu küçük
// eklenti o importu Node'da çalışan bir uyum katmanına yönlendirir.
const cloudflareWorkersShim = {
  name: "vercel-cloudflare-workers-shim",
  enforce: "pre",
  resolveId(id) {
    if (id === "cloudflare:workers") return cloudflareShim;
    return null;
  },
  // "cloudflare:workers" bir şema olduğu için rolldown onu çözümleyicilere
  // sormadan dış bağımlılık sayıyor; kaynağı derleme sırasında uyum katmanına
  // yönlendiriyoruz (diskteki Base44 dosyasına dokunmadan).
  transform(code) {
    if (!code.includes("cloudflare:workers")) return null;
    return {
      code: code.replace(/(["'])cloudflare:workers\1/g, JSON.stringify(cloudflareShim)),
      map: null,
    };
  },
};

// Vercel yapı hedefi: statik SPA.
// Uygulama hiçbir sunucu fonksiyonu kullanmıyor (tüm veri erişimi tarayıcıdaki
// Base44 SDK'sı üzerinden), bu yüzden Vercel'de Cloudflare Workers yerine
// dist/client içine yazılan statik bir site üretmek yeterli.
// Base44'nin kendi yapısı (vite.config.js + Cloudflare eklentisi) değişmeden kalır.
export default defineConfig({
  plugins: [
    cloudflareWorkersShim,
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