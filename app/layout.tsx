import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import { fontVariables } from "./fonts";
import { AppShell } from "@/components/system/AppShell";

/**
 * CSP. `output: 'export'` cannot emit headers, so it ships as a meta tag and the host SHOULD also
 * send it (Ops RUNBOOK).
 *
 * DEVIATION FROM ARCH:197 (escalated to CTO, REVIEWS/dev-wave0.md §CSP): Next 14 App Router always
 * emits inline `<script>` blocks (the RSC flight payload + `next/script` bootstrap). A meta CSP with
 * `script-src 'self'` blocks them and the page never hydrates. Nonces/hashes cannot be trusted in a
 * static meta (no per-request nonce; hash coverage of Next's payload chunks is brittle — proven in
 * debate-6 when one payload chunk kept missing its hash). The honest options were (a) block inline
 * scripts and break the app, or (b) keep the rest of the policy strict and allow inline scripts.
 * We chose (b) with the narrowest grant (no `unsafe-eval`), which is still much stronger than no CSP
 * for `img-src`, `media-src`, `font-src`, `connect-src`, `worker-src`, `frame-ancestors` etc.
 * The inline-script risk is bounded: there is no runtime user input, no third-party script host,
 * and every bundle is same-origin (`audit-build.mjs` fails on any external host in HTML/sw).
 * If CTO wants a strictly `'self'` script-src, the route is a static-host header with a per-build
 * hash list — that is a host capability, not an app capability (Ops).
 */
// `next dev` bundles React Refresh, which evaluates code with `eval()`. With no 'unsafe-eval' the
// CSP blocks hydration and the app stays on S-24 forever. Production does not eval, so the grant
// is scoped to development and never reaches the exported HTML.
const DEV_EVAL = process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "";

const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${DEV_EVAL}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "media-src 'self'",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

export const metadata: Metadata = {
  applicationName: "Umrah Buddy",
  title: {
    default: "Umrah Buddy",
    template: "%s · Umrah Buddy",
  },
  description: "คู่มืออุมเราะห์ในกระเป๋า",
  manifest: "/manifest.webmanifest",
  // T-040: SVG + ICO + PNG favicons for desktop/mobile tabs, plus opaque iOS home-screen touch icon.
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/favicon.svg", type: "image/svg+xml", sizes: "any" },
      { url: "/icons/favicon-32.png", type: "image/png", sizes: "32x32" },
      { url: "/icons/favicon-16.png", type: "image/png", sizes: "16x16" },
    ],
    shortcut: ["/favicon.ico"],
    apple: [{ url: "/icons/apple-touch-icon-180.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F6F1E4" },
    { media: "(prefers-color-scheme: dark)", color: "#0A1511" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Server HTML always ships Thai/LTR; public/theme-boot.js applies the stored lang/dir/theme
  // before hydration, and the stores re-apply on switch (DESIGN rev4 note 1). The class is
  // mutable pre-hydration, so React must not warn about the <html> attribute diff.
  return (
    <html lang="th" dir="ltr" className={fontVariables} suppressHydrationWarning>
      <head>
        <meta httpEquiv="Content-Security-Policy" content={CSP} />
      </head>
      <body>
        <Script src="/theme-boot.js" strategy="beforeInteractive" />
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}

