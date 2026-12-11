// Vercel (Node) yapısında Cloudflare Workers çalışma zamanı yoktur.
// Base44'nin yönetilen hata-raporlama dosyası "cloudflare:workers"tan `env` ve
// `waitUntil` alır; bu ince katman o iki ismi Node tarafında karşılar.
export const env = {};

export function waitUntil(promise) {
  Promise.resolve(promise).catch(() => {});
}