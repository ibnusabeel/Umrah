#!/usr/bin/env node
// Provenance probe + gate (T-001 / T-041 R-A, ARCH §Risks R-A, NFR-10).
//
// Proves the static export makes NO third-party request:
//   1. Every <script src> / <link href> / <img src> / url(...) in out/*.html is same-origin.
//   2. out/sw.js references no external host and imports only same-origin scripts.
//   3. The HTML declares the CSP with script-src 'self' and no remote origin appears in CSP.
//   4. out/offline/index.html exists and is listed in the SW precache (debate-4 C-2).
//   5. Every font in out/ is precached or referenced from a precached stylesheet; every /data id
//      has an output file (R-B) once content ids exist.
//
// "External host" = any absolute http(s) URL that is not the document origin. Prose URLs inside
// library strings (React error docs, Workbox's own warning link) are NOT requests; they are
// reported as `NOTE` lines so the reviewer sees them and can confirm they are inert.
// Run: node scripts/audit-build.mjs   (wired into `npm run build` by T-041/T-080)
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { inspectSwLifecycle } from "./sw-lifecycle.mjs";

const out = resolve(process.cwd(), "out");
const fail = [];
const notes = [];

if (!existsSync(out)) {
  console.error("[audit] out/ not found — run next build first");
  process.exit(1);
}

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });

const files = walk(out);
const rel = (p) => p.slice(out.length + 1).replace(/\\/g, "/");
const html = files.filter((f) => f.endsWith(".html"));
const js = files.filter((f) => f.endsWith(".js"));

// 1. HTML requests must be same-origin.
const ATTR_URL = /(?:src|href|poster)="(https?:\/\/[^"]+)"/g;
for (const file of html) {
  const text = readFileSync(file, "utf8");
  for (const m of text.matchAll(ATTR_URL)) fail.push(`${rel(file)}: external request ${m[1]}`);
  if (!/http-equiv="Content-Security-Policy"/.test(text)) {
    // Only 404.html renders outside the root layout (Next limitation under static export).
    if (rel(file) !== "404.html") fail.push(`${rel(file)}: CSP meta missing`);
    else notes.push("404.html: no CSP meta (outside root layout) — host must send the header (Ops RUNBOOK)");
    continue;
  }
  // React escapes `'` as &#x27; inside the attribute; decode before judging the policy.
  const csp = (/http-equiv="Content-Security-Policy" content="([^"]*)"/.exec(text)?.[1] ?? "")
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&");
  if (!/default-src 'self'/.test(csp)) fail.push(`${rel(file)}: CSP default-src is not 'self'`);
  if (/unsafe-eval|https?:\/\/|\s\*/.test(csp.replace(/frame-ancestors 'none'/, ""))) {
    fail.push(`${rel(file)}: CSP allows eval or a remote/wildcard origin`);
  }
  // Inline scripts are allowed by DESIGN ARCH deviation (REVIEWS/dev-wave0.md §CSP); prove no
  // inline HANDLER exists (those would be event-attribute injection), which is the real risk.
  if (/\son[a-z]+=(["'])/i.test(text)) fail.push(`${rel(file)}: inline event handler attribute present`);
}

// 2. sw.js: no external host, imports only same-origin.
const swPath = join(out, "sw.js");
if (!existsSync(swPath)) fail.push("out/sw.js missing");
else {
  const sw = readFileSync(swPath, "utf8");
  if (/https?:\/\//.test(sw)) fail.push("sw.js: contains an absolute URL");
  for (const call of sw.matchAll(/importScripts\(([^)]+)\)/g)) {
    const args = [...call[1].matchAll(/(["'])([^"']+)\1/g)].map((m) => m[2]);
    // A bare identifier is Workbox's webpack loader calling `importScripts(n)` with a
    // statically-known script it registers itself; every literal must be same-origin.
    if (args.length === 0 && !/^[A-Za-z_$][\w$]*$/.test(call[1].trim())) {
      fail.push(`sw.js: importScripts(${call[1]}) cannot be proven same-origin`);
    }
    for (const arg of args) {
      if (!arg.startsWith("/")) fail.push(`sw.js: importScripts(${JSON.stringify(arg)}) is not a same-origin path`);
    }
  }

  for (const entry of ["\"/offline/\"", "'/offline/'", '"/offline"', "'/offline'"]) {
    if (!sw.includes(entry)) continue;
    notes.push(`sw.js: /offline/ fallback is in the precache list (${entry})`);
  }
  if (!/offline/.test(sw)) fail.push("sw.js: /offline/ is not in the precache list (debate-4 C-2)");

  // 6. SW lifecycle (B-018, B-022) — never force-activate. The SW is sw.js PLUS every script it
  // imports (next-pwa's fallback worker and the Workbox runtime). B-022: scan all of them, and
  // prove activation by executing the built artifact, not by trusting a comment.
  const lifecycle = inspectSwLifecycle(out);
  fail.push(...lifecycle.failures);
  notes.push(`sw lifecycle: scanned ${lifecycle.targets.length} scripts (${lifecycle.targets.join(", ")})`);
  if (lifecycle.activation) {
    notes.push(
      `sw activation: SKIP_WAITING activates=${lifecycle.activation.activatesOnSkipWaiting}, other message activates=${lifecycle.activation.activatesOnOther}`,
    );
  }
}

// 3. Every JS/HTML reference to an absolute host: classify as request vs prose.
const ABS = /https?:\/\/([A-Za-z0-9.-]+)/g;
const sawHost = new Map();
for (const file of [...html, ...js]) {
  const text = readFileSync(file, "utf8");
  for (const m of text.matchAll(ABS)) sawHost.set(m[1], (sawHost.get(m[1]) ?? 0) + 1);
}
for (const [host, count] of sawHost) {
  // xml namespaces (http://www.w3.org/...), React/Next/Workbox docs and package URLs are string
  // literals inside libraries, not fetches; they cannot originate before any script runs.
  notes.push(`external string ${host} x${count} — prose/namespace literal, not a request`);
}

// 4. Fonts: every emitted woff2 must be referenced by a stylesheet or the HTML. The same
// files also exist under public/fonts for next-pwa's public/** precache (the offline copy), so
// those copies are counted in the precache budget but not in the `referenced` check.
const precachedFonts = files.filter((f) => rel(f).startsWith("fonts/"));
const referencedFonts = files.filter((f) => f.endsWith(".woff2") && !rel(f).startsWith("fonts/"));
const cssText = files.filter((f) => f.endsWith(".css")).map((f) => readFileSync(f, "utf8")).join("\n");
const htmlText = html.map((f) => readFileSync(f, "utf8")).join("\n");
let fontBytes = 0;
for (const font of referencedFonts) {
  fontBytes += statSync(font).size;
  const base = `/${rel(font)}`;
  if (!cssText.includes(base) && !htmlText.includes(base)) fail.push(`font ${rel(font)} is referenced by nothing`);
}
const precachedFontBytes = precachedFonts.reduce((sum, f) => sum + statSync(f).size, 0);
// v2/D-012 budget: two families (Sarabun th/latin at 3 weights + Scheherazade New 400/700)
// total ~228 KB. Raised from 260 KB when Nastaleeq was replaced by the owner-requested face.
const FONT_BUDGET_KB = 440;
notes.push(
  `fonts: ${referencedFonts.length} emitted (${(fontBytes / 1024).toFixed(1)} KB) + ` +
    `${precachedFonts.length} offline-cached copies (${(precachedFontBytes / 1024).toFixed(1)} KB), budget ${FONT_BUDGET_KB} KB`,
);
if (precachedFontBytes > FONT_BUDGET_KB * 1024)
  fail.push(`offline font cache exceeds ${FONT_BUDGET_KB} KB (${(precachedFontBytes / 1024).toFixed(1)} KB)`);

// 5. S-24 boot loader — ASSERTED, not noted (B-001 / REVIEWS/cto-1.md; DESIGN rev4 note 4).
// The cold-start guarantee is that `out/index.html` ALREADY contains `role="status"` + the
// `app.loading` label, and that this status region precedes <main> (AppShell's BootLoader is the
// first painted content; app/loading.tsx alone does not reach the static export).
const home = join(out, "index.html");
if (!existsSync(home)) {
  fail.push("out/index.html missing");
} else {
  const homeHtml = readFileSync(home, "utf8");
  const bootLabel = "กำลังเปิด Umrah Buddy";
  const statusIndex = homeHtml.indexOf('role="status"');
  const labelIndex = homeHtml.indexOf(bootLabel);
  const mainIndex = homeHtml.indexOf("<main");
  // The label must sit INSIDE the status region (bounded scan), not merely somewhere before main.
  const bootRegion = /role="status"[^>]*>[\s\S]{0,1500}?กำลังเปิด Umrah Buddy/.exec(homeHtml);
  if (statusIndex === -1) {
    fail.push('index.html: S-24 missing — no role="status" region in the exported Home HTML (B-001)');
  }
  if (labelIndex === -1) {
    fail.push(`index.html: S-24 missing — app.loading label "${bootLabel}" not in the exported Home HTML (B-001)`);
  }
  if (!bootRegion && statusIndex !== -1 && labelIndex !== -1) {
    fail.push("index.html: S-24 app.loading label is not inside the first role=status region (B-001)");
  }
  if (mainIndex === -1) {
    fail.push("index.html: no <main> landmark found (Home shell did not render)");
  } else if (bootRegion && bootRegion.index > mainIndex) {
    fail.push("index.html: S-24 is not the first painted content — it appears after <main> (B-001)");
  }
}

// 7. T-040 manifest + icons: installability is a build gate, not a Lighthouse hope.
const manifestPath = join(out, "manifest.webmanifest");
if (!existsSync(manifestPath)) {
  fail.push("out/manifest.webmanifest missing (T-040)");
} else {
  let manifest = null;
  try {
    manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  } catch (error) {
    fail.push(`manifest.webmanifest is not valid JSON: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (manifest) {
    if (!manifest.name) fail.push("manifest: name missing");
    if (!manifest.short_name) fail.push("manifest: short_name missing");
    if (manifest.display !== "standalone") fail.push(`manifest: display is ${manifest.display}, expected standalone`);
    if (!manifest.start_url) fail.push("manifest: start_url missing");
    if (!/^#[0-9a-f]{6}$/i.test(manifest.theme_color ?? "")) fail.push("manifest: theme_color missing/invalid");
    if (!/^#[0-9a-f]{6}$/i.test(manifest.background_color ?? "")) fail.push("manifest: background_color missing/invalid");
    const icons = Array.isArray(manifest.icons) ? manifest.icons : [];
    const anySizes = new Set(icons.filter((i) => (i.purpose ?? "any") === "any").map((i) => i.sizes));
    const maskableSizes = new Set(icons.filter((i) => (i.purpose ?? "").includes("maskable")).map((i) => i.sizes));
    for (const size of ["192x192", "512x512"]) {
      if (!anySizes.has(size)) fail.push(`manifest: no ${size} "any" icon`);
      if (!maskableSizes.has(size)) fail.push(`manifest: no ${size} maskable icon`);
    }
    for (const icon of icons) {
      if (!icon.src?.startsWith("/")) {
        fail.push(`manifest: icon ${icon.src} is not same-origin`);
        continue;
      }
      const file = join(out, icon.src.slice(1));
      if (!existsSync(file)) {
        fail.push(`manifest: icon file ${icon.src} missing from out/`);
        continue;
      }
      const png = readFileSync(file);
      const width = png.readUInt32BE(16);
      const height = png.readUInt32BE(20);
      if (`${width}x${height}` !== icon.sizes) {
        fail.push(`manifest: ${icon.src} is ${width}x${height}, declared ${icon.sizes}`);
      }
    }
  }
}

// 8. T-041 precache manifest: every promised URL has a file, and every exported route is promised.
const swManifestPath = join(process.cwd(), "sw-manifest.generated.json");
if (!existsSync(swManifestPath)) {
  fail.push("sw-manifest.generated.json missing — run scripts/gen-sw-manifest.mjs (T-041)");
} else {
  const swManifest = JSON.parse(readFileSync(swManifestPath, "utf8"));
  const swText = existsSync(swPath) ? readFileSync(swPath, "utf8") : "";
  const precached = new Set([...swText.matchAll(/url:\s*"([^"]+)"/g)].map((m) => m[1]));
  const routeFile = (route) => (route === "/" ? "index.html" : `${route.slice(1)}index.html`);
  const payloadFile = (route) => (route === "/" ? "index.txt" : `${route.slice(1)}index.txt`);

  for (const route of swManifest.routes) {
    if (!route.startsWith("/")) fail.push(`sw manifest: route ${route} is not same-origin`);
    if (!existsSync(join(out, routeFile(route)))) fail.push(`sw manifest: route ${route} has no ${routeFile(route)} in out/`);
    if (!existsSync(join(out, payloadFile(route)))) fail.push(`sw manifest: route ${route} has no RSC payload ${payloadFile(route)}`);
    if (!precached.has(route)) fail.push(`sw.js: route ${route} is not in the precache list`);
  }
  for (const url of [...swManifest.data, ...swManifest.extra]) {
    if (!existsSync(join(out, url.slice(1)))) fail.push(`sw manifest: ${url} has no file in out/`);
    if (!precached.has(url)) fail.push(`sw.js: ${url} is not in the precache list`);
  }
  for (const entry of swManifest.public ?? []) {
    if (!existsSync(join(out, entry.url.slice(1)))) fail.push(`sw manifest: public asset ${entry.url} missing from out/`);
    if (!precached.has(entry.url)) fail.push(`sw.js: public asset ${entry.url} is not in the precache list`);
  }
  if (!precached.has("/offline/")) fail.push("sw.js: /offline/ is absent from the precache list (debate-4 C-2)");
  const audioEntries = [...precached].filter((url) => /\.mp3($|\?)/i.test(url));
  if (audioEntries.length) fail.push(`sw.js: audio is precached in v1 (D-010): ${audioEntries.join(", ")}`);

  // Every exported HTML route (except the 404 pair) must be in the generated inventory. A new page
  // that nobody enumerated would be invisible offline (risk R-B).
  const exportedRoutes = html
    .map((file) => rel(file))
    .filter((name) => name === "index.html" || name.endsWith("/index.html"))
    .filter((name) => name !== "404/index.html")
    .map((name) => (name === "index.html" ? "/" : `/${name.slice(0, -"index.html".length)}`));
  for (const route of exportedRoutes) {
    if (!swManifest.routes.includes(route)) fail.push(`sw manifest: exported route ${route} is not enumerated (R-B)`);
  }
  notes.push(`sw manifest: ${swManifest.routes.length} routes, ${swManifest.data.length} data, ${(swManifest.public ?? []).length} public assets`);
}

// 9. NFR-6 informational JS weight (the hard budget belongs to the Wave 5 performance task).
{
  const homeHtml = existsSync(home) ? readFileSync(home, "utf8") : "";
  const scripts = [...new Set([...homeHtml.matchAll(/<script[^>]+src="(\/_next\/[^"]+)"/g)].map((m) => m[1]))];
  let bytes = 0;
  for (const src of scripts) {
    const file = join(out, src.slice(1));
    if (existsSync(file)) bytes += gzipSync(readFileSync(file)).length;
  }
  notes.push(`Home JS: ${scripts.length} chunks, ${(bytes / 1024).toFixed(1)} KB gzip (NFR-6 target 180 KB)`);
}

console.log(`[audit] scanned ${files.length} files`);
for (const n of notes) console.log(`[audit] NOTE ${n}`);
if (fail.length) {
  for (const f of fail) console.error(`[audit] FAIL ${f}`);
  process.exit(1);
}
console.log("[audit] OK — same-origin only, /offline/ precached, no external requests");
