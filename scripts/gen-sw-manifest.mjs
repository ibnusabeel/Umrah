#!/usr/bin/env node
/**
 * Service-worker precache list generator (T-041; ARCH §PWA caching layer 1).
 *
 * Runs BEFORE `next build` (next-pwa needs `additionalManifestEntries` at build start). The route
 * inventory comes from `scripts/gen-prep-manifest.mjs`, which derives ids from `/data` and URLs
 * from the same shape as `lib/routes.ts`. After the build, `audit-build.mjs` cross-checks every
 * entry here against a real file in `out/` — so a route can never be promised to the SW and be
 * absent from the export (risk R-B).
 *
 * next-pwa only globs `public/**` when `additionalManifestEntries` is UNSET (dist/index.js
 * `N || (N = glob(public))`). We set it, so this generator also enumerates the public assets with
 * a content-hash revision — otherwise fonts/icons/`/data` would silently drop out of the precache.
 *
 * No audio in v1 (D-010): no `.mp3` is enumerated.
 */
import { createHash } from "node:crypto";
import { execSync } from "node:child_process";
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";

const root = resolve(process.cwd());
const sidecar = JSON.parse(readFileSync(join(root, "lib", "prep-manifest.generated.urls.json"), "utf8"));

const revision = (() => {
  if (process.env.NEXT_PUBLIC_BUILD_ID) return process.env.NEXT_PUBLIC_BUILD_ID;
  try {
    return execSync("git rev-parse --short HEAD", { cwd: root, stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim();
  } catch {
    return JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version;
  }
})();

const routes = [...new Set([...sidecar.routes, "/offline/"])];
for (const url of routes) {
  if (!url.startsWith("/") || url.startsWith("//") || /^https?:/i.test(url)) {
    throw new Error(`gen-sw-manifest: non-same-origin route ${url}`);
  }
  if (/\.mp3($|\?)/i.test(url)) throw new Error(`gen-sw-manifest: audio is not cached in v1 (D-010): ${url}`);
}
if (!routes.includes("/offline/")) throw new Error("gen-sw-manifest: /offline/ is missing from the precache routes");

/** Public assets next-pwa would have globbed. Generated SW artifacts are excluded. */
const PUBLIC_SKIP = [/^sw\.js$/, /^sw\.js\.map$/, /^workbox-.*\.js(\.map)?$/, /^fallback-.*\.js(\.map)?$/, /^worker-.*\.js(\.map)?$/];
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
const publicFiles = walk(join(root, "public"))
  .map((path) => ({ path, url: `/${relative(join(root, "public"), path).split(sep).join("/")}` }))
  .filter(({ url }) => !PUBLIC_SKIP.some((pattern) => pattern.test(url.slice(1))))
  .map(({ path, url }) => ({ url, revision: createHash("md5").update(readFileSync(path)).digest("hex") }));

const manifest = {
  revision,
  routes,
  data: sidecar.data,
  /** The webmanifest is a generated metadata route (not under public/**), so it needs an entry. */
  extra: ["/manifest.webmanifest"],
  public: publicFiles,
};

writeFileSync(join(root, "sw-manifest.generated.json"), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(
  `[sw] ${routes.length} routes + ${manifest.data.length} data artifacts + ${publicFiles.length} public files + ${manifest.extra.length} metadata file(s), revision ${revision}; no audio (D-010)`,
);
