import type { MetadataRoute } from "next";

/**
 * Static web app manifest (T-040; SPEC US-9 AC 1; DESIGN tokens).
 *
 * `output: "export"` renders this metadata route to `out/manifest.webmanifest` at build time.
 * `audit-build.mjs` fails the build if the file, either icon size, or the maskable variant is
 * missing — installability is a build gate, not a hope.
 *
 * Colours are the DESIGN light tokens: `--c-bg` background, `--c-primary` theme. `display:
 * standalone` + `viewport-fit=cover` (app/layout.tsx) give the installed app the safe-area insets
 * C-1/C-2 expect.
 */
export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Umrah Buddy — คู่มืออุมเราะห์",
    short_name: "Umrah Buddy",
    description: "คู่มืออุมเราะห์ในกระเป๋า — ใช้งานได้แม้ไม่มีสัญญาณ",
    lang: "th",
    dir: "ltr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F6F1E4",
    theme_color: "#0F5B46",
    categories: ["travel", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-384.png", sizes: "384x384", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
