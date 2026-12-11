/**
 * Custom service-worker fragment (T-041; ARCH §PWA caching layer 3; debate-4 C-2).
 *
 * next-pwa's `fallbacks` option emits `self.fallback` but registers no navigation route, so an
 * uncached navigation offline reached the browser's own error page (WC-5 violation). This worker
 * registers the navigation handler directly:
 *
 *   - offline (`navigator.onLine === false`): serve the exact precached route immediately;
 *   - online: network-first with a short timeout, then the precached route;
 *   - neither: the prerendered `/offline/` S-17 route;
 *   - finally: a minimal HTML 503 — never a raw browser/JSON error.
 *
 * `ignoreSearch: true` is required: Workbox stores precache entries under a revisioned URL
 * (`/dua/x/?__WB_REVISION__=…`), and `/qa/?cat=…` must resolve to `/qa/`.
 *
 * This file is injected via importScripts, so it is part of the B-022 lifecycle scan.
 */
const NAV_TIMEOUT_MS = 3000;
const OFFLINE_FALLBACK = "/offline/";

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.mode !== "navigate") return;

  event.respondWith(
    (async () => {
      const cached = await caches.match(request, { ignoreSearch: true });
      if (self.navigator && self.navigator.onLine === false) {
        return cached || (await caches.match(OFFLINE_FALLBACK, { ignoreSearch: true })) || offlineResponse();
      }

      try {
        const network = await Promise.race([
          fetch(request),
          new Promise((_, reject) => setTimeout(() => reject(new Error("navigation timeout")), NAV_TIMEOUT_MS)),
        ]);
        if (network && network.ok) return network;
        return cached || network || (await caches.match(OFFLINE_FALLBACK, { ignoreSearch: true })) || offlineResponse();
      } catch {
        return cached || (await caches.match(OFFLINE_FALLBACK, { ignoreSearch: true })) || offlineResponse();
      }
    })(),
  );
});

function offlineResponse() {
  return new Response(
    "<!doctype html><html lang=\"th\"><meta charset=\"utf-8\"><title>Umrah Buddy</title><body style=\"font-family:sans-serif;padding:24px\"><p>ยังเชื่อมต่อไม่ได้ — เปิด Wi‑Fi หรือข้อมูลมือถือ แล้วลองอีกครั้ง</p></body></html>",
    { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } },
  );
}
