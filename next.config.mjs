import path from "node:path";
import { readFileSync } from "node:fs";
import withPWAInit from "@ducanh2912/next-pwa";

// ARCH rev2: static export, trailing slashes, no server routes/middleware/actions.
// PWA: @ducanh2912/next-pwa@10 (maintained next-pwa lineage), Workbox is bundled into
// public/sw.js at build time — no CDN host may appear in sw.js or the exported HTML
// (provenance probe R-A, see REVIEWS/dev-wave0.md). Update flow is owned by lib/sw-client.ts
// (T-043): skipWaiting/clientsClaim stay false (in workboxOptions — see B-018) so S-18 can
// announce, never force-reload.

/**
 * T-041: the route inventory is generated before `next build` by
 * `scripts/gen-prep-manifest.mjs` + `scripts/gen-sw-manifest.mjs`. It is the same list the
 * prepare walk uses, so the SW can never promise a route the walk does not verify.
 * `audit-build.mjs` cross-checks every entry against `out/` after the build.
 */
const swManifest = JSON.parse(readFileSync(new URL("./sw-manifest.generated.json", import.meta.url), "utf8"));
const REVISION = swManifest.revision;

/** Next's RSC payload for a route: `/guide/` -> `/guide/index.txt`, `/` -> `/index.txt`. */
const rscPayload = (route) => (route === "/" ? "/index.txt" : `${route}index.txt`);

// next-pwa's fallback injection only adds `/offline/` when no entry URL starts with it; because
// our list includes `/offline/index.txt`, we add the route itself explicitly.
const additionalManifestEntries = [
  ...swManifest.routes.flatMap((route) => [
    { url: route, revision: REVISION },
    { url: rscPayload(route), revision: REVISION },
  ]),
  ...swManifest.extra.map((url) => ({ url, revision: REVISION })),
  // next-pwa skips its public/** glob when additionalManifestEntries is set, so the generator
  // enumerates fonts/icons/data/theme-boot here with a content hash (T-041).
  ...swManifest.public,
];

const withPWA = withPWAInit({
  dest: "public",
  register: false,
  cacheStartUrl: false,
  dynamicStartUrl: false,
  // A reload on `online` would fire mid-count in the crowd; S-18 owns updates instead.
  reloadOnOnline: false,
  disable: process.env.NODE_ENV === "development",
  // T-041: the S-17 route (debate-4 C-2). next-pwa precaches it and injects the fallback worker.
  fallbacks: { document: "/offline/" },
  // T-041: navigation fallback is wired by worker/index.js (next-pwa's `fallbacks` alone only
  // emits `self.fallback`; nothing calls it). The custom worker is an importScripts target and is
  // scanned by the B-022 lifecycle gate.
  customWorkerSrc: "worker",
  customWorkerDest: "public",
  // R-A probe finding (REVIEWS/dev-wave0.md): next-pwa's DEFAULT runtime cache includes two
  // Google-Fonts routes (/^https:\/\/fonts\.googleapis\.com/…) that reference an external host in
  // sw.js. `runtimeCaching` is read from `workboxOptions`; a non-empty list + extendDefaultRuntimeCaching
  // false REPLACES the defaults. Fonts are self-hosted, so those routes can never serve us.
  extendDefaultRuntimeCaching: false,
  workboxOptions: {
    // B-018: these are GenerateSW options. @ducanh2912/next-pwa reads them from
    // `workboxOptions` (dist/index.js, resolveWorkboxPlugin destructures
    // `{ skipWaiting, clientsClaim } = options.workboxOptions`); at the plugin's TOP level they
    // were silently ignored and Workbox emitted an unconditional self.skipWaiting() +
    // clientsClaim(), bypassing S-18. audit-build.mjs now fails if that call returns.
    skipWaiting: false,
    clientsClaim: false,
    // T-041: every route + its RSC payload + the manifest (ARCH §PWA caching layer 1).
    additionalManifestEntries,
    runtimeCaching: [
      {
        // Same-origin static chunks only; no method filter so Next's RSC .txt payloads stay cacheable.
        urlPattern: ({ url }) => url.origin === self.location.origin && url.pathname.startsWith("/_next/static/"),
        handler: "CacheFirst",
        options: { cacheName: "ub-next-static-v1", expiration: { maxEntries: 128, maxAgeSeconds: 60 * 60 * 24 * 30 } },
      },
      {
        // T-041: `/data/*.json` — the prepare walk fetches these to prove the SW stored the payload.
        urlPattern: ({ url }) => url.origin === self.location.origin && url.pathname.startsWith("/data/"),
        handler: "CacheFirst",
        options: {
          cacheName: "ub-data-v1",
          expiration: { maxEntries: 32, maxAgeSeconds: 60 * 60 * 24 * 365 },
        },
      },
    ],
  },
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
  poweredByHeader: false,
  // Prefer the vendored woff2 in public/fonts over node_modules: next-pwa precaches
  // public/** by default and nothing else, so self-hosted fonts are offline by design.
  webpack(config) {
    config.resolve.alias = {
      ...config.resolve.alias,
      "@fontsource": path.resolve(process.cwd(), "node_modules/@fontsource"),
    };
    return config;
  },
};

export default withPWA(nextConfig);
