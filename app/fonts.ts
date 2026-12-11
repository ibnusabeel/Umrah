import localFont from "next/font/local";

/**
 * Self-hosted, pre-subset woff2 from OFL packages, vendored into public/fonts by
 * scripts/fonts.mjs (T-003). We point at public/ rather than node_modules because next-pwa
 * precaches public/** by default — and nothing else — so the fonts are offline by design.
 * next/font/local still emits the preload link + @font-face with hashed URLs.
 *
 * v2 redesign: two families only.
 *   Sarabun           — Thai + Latin UI and body (400 / 600 / 700)
 *   Scheherazade New  — Arabic content and Arabic UI chrome (400 / 700)
 *
 * D-012 replaced Hussaini Nastaleeq with Scheherazade New at the owner's request. The trade-off
 * is deliberate: Scheherazade New is a Naskh-flavoured face with a real 700, so Arabic headings
 * and emphasised runs finally carry weight instead of leaning on size alone; it loses Nastaleeq's
 * calligraphic cant and needs less leading (see the arabic line-heights in styles/tokens.css).
 * Only the Arabic unicode subset ships — no UI string outside Arabic script renders in this face.
 * Budget: 8 files, ≤440 KB total (enforced by scripts/fonts.mjs).
 */

/** Sarabun — UI + body (Thai + Latin), 400 / 600 / 700. */
export const sarabun = localFont({
  src: [
    { path: "../public/fonts/sarabun-thai-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../public/fonts/sarabun-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../public/fonts/sarabun-thai-600-normal.woff2", weight: "600", style: "normal" },
    { path: "../public/fonts/sarabun-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "../public/fonts/sarabun-thai-700-normal.woff2", weight: "700", style: "normal" },
    { path: "../public/fonts/sarabun-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  display: "swap",
  preload: true,
  variable: "--font-sarabun",
  fallback: ["system-ui", "sans-serif"],
  adjustFontFallback: false,
});

/** Scheherazade New — Arabic content and Arabic UI chrome, 400 + 700 (Arabic subset only). */
export const scheherazade = localFont({
  src: [
    { path: "../public/fonts/scheherazade-new-arabic-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../public/fonts/scheherazade-new-arabic-700-normal.woff2", weight: "700", style: "normal" },
  ],
  display: "swap",
  // Not preloaded: Arabic is the content face, not the first-paint chrome face, and preloading a
  // 77 KB file on every route would cost the Thai reader bytes they never render.
  preload: false,
  variable: "--font-scheherazade",
  fallback: ["serif"],
  adjustFontFallback: false,
});

export const fontVariables = [sarabun.variable, scheherazade.variable].join(" ");
