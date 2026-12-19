// Vercel runs this project as a static SPA, not inside the Cloudflare Workers runtime.
// This module only satisfies the Base44 server error-reporting import during the Vercel build.
export const env = Object.freeze({});

export function waitUntil(promise) {
  Promise.resolve(promise).catch(() => {});
}
