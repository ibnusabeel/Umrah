/**
 * Service-worker lifecycle gate (B-022).
 *
 * The SW is not a single file: next-pwa emits `out/sw.js`, which `importScripts()` a fallback
 * worker and loads the Workbox runtime through a webpack `define(["./workbox-…"])` shim. Scanning
 * only `sw.js` therefore proves nothing about the code that actually runs (REVIEWS/cto-11.md,
 * B-022). This module:
 *
 *   1. Enumerates every same-origin script target `out/sw.js` loads (literal `importScripts(...)`
 *      plus webpack `define([...])` dependencies) and fails on any external target.
 *   2. Scans sw.js AND every target for `skipWaiting()` / `clientsClaim()`:
 *        - `clientsClaim()` is never allowed (the SW must not take control of open pages).
 *        - `skipWaiting()` is allowed only when guarded by a `SKIP_WAITING` message.
 *   3. Runs an ACTIVATION SIMULATION against the built `out/sw.js`: a message that is not
 *      `{type:"SKIP_WAITING"}` must not activate the SW; `{type:"SKIP_WAITING"}` must call
 *      `skipWaiting()` exactly once. This proves the artifact, not the source intent.
 *
 * Used by `scripts/audit-build.mjs` (build gate) and `tests/sw-lifecycle.test.ts` (unit gate).
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import vm from "node:vm";

const count = (text, pattern) => (text.match(pattern) ?? []).length;
const rel = (outDir, file) => relative(outDir, file).split(sep).join("/");

/**
 * Every script `out/sw.js` loads at runtime, resolved to a file path.
 * `external` lists absolute http(s) targets (always a failure: NFR-10).
 */
export function listImportTargets(outDir, swPath = join(outDir, "sw.js")) {
  const sw = readFileSync(swPath, "utf8");
  const targets = new Set();
  const external = [];

  // Literal classic-worker imports: importScripts("/fallback-abc.js", "/worker-abc.js").
  for (const call of sw.matchAll(/importScripts\s*\(([^)]*)\)/g)) {
    for (const arg of call[1].matchAll(/(["'])([^"']+)\1/g)) {
      const target = arg[2];
      if (/^https?:\/\//i.test(target)) external.push(target);
      else if (target.startsWith("/")) targets.add(join(outDir, target.slice(1)));
      else targets.add(resolve(dirname(swPath), target));
    }
  }

  // Webpack's module loader: define(["./workbox-abc"], factory) -> importScripts("./workbox-abc.js").
  for (const match of sw.matchAll(/define\s*\(\s*\[([^\]]*)\]/g)) {
    for (const dep of match[1].matchAll(/["']([^"']+)["']/g)) {
      const spec = dep[1];
      if (/^https?:\/\//i.test(spec)) {
        external.push(spec);
        continue;
      }
      if (!spec.startsWith(".") && !spec.startsWith("/")) continue;
      const base = spec.startsWith("/") ? join(outDir, spec.slice(1)) : resolve(dirname(swPath), spec);
      if (existsSync(base)) targets.add(base);
      else targets.add(`${base}.js`);
    }
  }

  return { targets: [...targets], external };
}

/**
 * Execute the built sw.js in a fake ServiceWorkerGlobalScope with a stubbed Workbox module and
 * prove the activation contract. Returns booleans the caller can turn into audit failures.
 */
export function simulateActivation(source) {
  const calls = [];
  const listeners = Object.create(null);

  const self = {
    location: { href: "https://app.local/sw.js", origin: "https://app.local" },
    registration: { scope: "https://app.local/" },
    addEventListener: (type, fn) => {
      (listeners[type] ??= []).push(fn);
    },
    skipWaiting: () => calls.push("skipWaiting"),
    clientsClaim: () => calls.push("clientsClaim"),
    caches: {
      keys: async () => [],
      match: async () => undefined,
      open: async () => ({}),
    },
  };
  self.self = self;

  // The real Workbox runtime is not executed here (it is scanned statically above); the factory
  // only needs the API surface the generated SW calls. Any lifecycle call is recorded.
  class PluginStub {
    constructor() {}
  }
  const workbox = {
    precacheAndRoute: () => {},
    registerRoute: () => {},
    cleanupOutdatedCaches: () => {},
    setCatchHandler: () => {},
    setDefaultHandler: () => {},
    clientsClaim: () => self.clientsClaim(),
    skipWaiting: () => self.skipWaiting(),
    // runtimeCaching strategies/plugins are constructed while the module initialises.
    ExpirationPlugin: PluginStub,
    CacheableResponsePlugin: PluginStub,
    RangeRequestsPlugin: PluginStub,
    BackgroundSyncPlugin: PluginStub,
    CacheFirst: PluginStub,
    CacheOnly: PluginStub,
    NetworkFirst: PluginStub,
    NetworkOnly: PluginStub,
    StaleWhileRevalidate: PluginStub,
  };

  // next-pwa's SW starts with `if (!self.define) { …loader… }`. Predefining it skips the loader
  // and hands us the generated factory directly, without executing webpack's module machinery.
  const define = (_deps, factory) => factory(workbox);
  self.define = define;

  const sandbox = {
    self,
    define,
    location: self.location,
    importScripts: () => {},
    URL,
    Promise,
    setTimeout,
    clearTimeout,
    console,
    Response,
    Request,
    Headers,
    fetch: async () => {
      throw new Error("offline");
    },
  };
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox, { timeout: 5000 });

  const dispatch = (data) => {
    for (const listener of listeners.message ?? []) listener({ data });
  };

  dispatch({ type: "NOT_SKIP_WAITING" });
  const afterOther = calls.length;
  dispatch({ type: "SKIP_WAITING" });
  const afterSkip = calls.length;

  return {
    activatesOnSkipWaiting: afterSkip === afterOther + 1 && calls[afterOther] === "skipWaiting",
    activatesOnOther: afterOther !== 0,
    calls,
  };
}

/**
 * Full lifecycle inspection of a built `out/` directory.
 * @returns {{ failures: string[], targets: string[], external: string[], activation: object | null }}
 */
export function inspectSwLifecycle(outDir) {
  const failures = [];
  const swPath = join(outDir, "sw.js");
  if (!existsSync(swPath)) return { failures: ["out/sw.js missing"], targets: [], external: [], activation: null };

  const { targets, external } = listImportTargets(outDir, swPath);
  for (const url of external) failures.push(`sw.js: external import target ${url}`);

  let skipWaitingCalls = 0;
  for (const file of [swPath, ...targets]) {
    if (!existsSync(file)) {
      failures.push(`${rel(outDir, file)}: imported by sw.js but missing from out/`);
      continue;
    }
    const text = readFileSync(file, "utf8");
    const name = rel(outDir, file);

    const claims = count(text, /\.clientsClaim\s*\(/g);
    if (claims > 0) failures.push(`${name}: calls clientsClaim() ${claims}x — must never take control of open pages`);

    const skips = count(text, /\.skipWaiting\s*\(/g);
    if (skips > 0) {
      const guarded = count(text, /SKIP_WAITING[\s\S]{0,240}?\.skipWaiting\s*\(/g);
      if (guarded !== skips) failures.push(`${name}: unconditional skipWaiting() — force-activates the SW`);
      skipWaitingCalls += skips;
    }
  }
  if (skipWaitingCalls === 0) failures.push("sw.js: no SKIP_WAITING-gated skipWaiting() found (S-18 could never apply)");

  let activation = null;
  try {
    activation = simulateActivation(readFileSync(swPath, "utf8"));
    if (!activation.activatesOnSkipWaiting) failures.push("activation test: {type:'SKIP_WAITING'} did not call skipWaiting()");
    if (activation.activatesOnOther) failures.push("activation test: a non-SKIP_WAITING message activated the SW");
  } catch (error) {
    failures.push(`activation test could not run the built sw.js: ${error instanceof Error ? error.message : String(error)}`);
  }

  return { failures, targets: [swPath, ...targets].map((file) => rel(outDir, file)), external, activation };
}
