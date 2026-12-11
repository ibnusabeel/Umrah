#!/usr/bin/env node
/**
 * QA-owned static server for the Playwright suite (T-025).
 *
 * Serves the Next static export exactly as a plain static host would:
 *   - `/` and `/section/` -> `out/index.html`, `out/section/index.html`
 *   - `/section`          -> `out/section/index.html` (trailingSlash: true)
 *   - any real file       -> served with its MIME type
 *   - anything else       -> `out/404.html` with status 404
 *
 * It intentionally has no SPA rewrite: WC-3 is a claim that every route is a real prerendered
 * file, so the test server must 404 a missing route rather than silently serving the shell.
 *
 * Usage: node tests/e2e/support/static-server.mjs out 4173
 */
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";

const root = resolve(process.cwd(), process.argv[2] ?? "out");
const port = Number(process.argv[3] ?? 4173);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".wasm": "application/wasm",
};

const isFile = async (path) => {
  try {
    return (await stat(path)).isFile();
  } catch {
    return false;
  }
};

const candidate = (pathname) => {
  const decoded = decodeURIComponent(pathname.split("?")[0].split("#")[0]).replace(/\\/g, "/");
  const target = normalize(join(root, decoded));
  if (target !== root && !target.startsWith(root + sep)) return null; // traversal guard
  return target;
};

const resolveFile = async (pathname) => {
  const base = candidate(pathname);
  if (!base) return null;
  if (await isFile(base)) return base;
  if (pathname.endsWith("/") && (await isFile(join(base, "index.html")))) return join(base, "index.html");
  const ext = extname(base);
  if (!ext) {
    for (const next of [join(base, "index.html"), `${base}.html`]) {
      if (await isFile(next)) return next;
    }
  }
  return null;
};

const server = createServer(async (req, res) => {
  const pathname = req.url ?? "/";
  let file = await resolveFile(pathname);
  let status = 200;
  if (!file) {
    file = join(root, "404.html");
    status = 404;
  }

  try {
    const body = await readFile(file);
    const rel = file.slice(root.length + 1).replace(/\\/g, "/");
    const type = MIME[extname(file)] ?? "application/octet-stream";
    const immutable = rel.startsWith("_next/static/") || rel.startsWith("fonts/");
    res.writeHead(status, {
      "Content-Type": type,
      "Content-Length": body.byteLength,
      "Cache-Control": immutable ? "public, max-age=31536000, immutable" : "no-cache",
      "X-Content-Type-Options": "nosniff",
      ...(rel === "sw.js" ? { "Service-Worker-Allowed": "/" } : {}),
    });
    res.end(body);
  } catch {
    res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("static server: cannot read build output (run `npm run build` first)");
  }
});

server.listen(port, "127.0.0.1", () => {
  // Playwright's webServer waits for the URL, so a single line is enough.
  console.log(`[qa-static] ${root} -> http://127.0.0.1:${port}`);
});
