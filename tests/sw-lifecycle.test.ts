/**
 * B-022 — the lifecycle gate must cover the WHOLE service worker, not only `out/sw.js`.
 *
 * next-pwa's SW imports a fallback worker and the Workbox runtime. A force-activation hidden in
 * one of those files is invisible to a sw.js-only scan, and the real artifact is what runs on a
 * pilgrim's phone. These fixtures prove the scanner catches each shape, and (when a build is
 * present) that the shipped artifact passes both the static scan and the activation simulation.
 */
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { inspectSwLifecycle, simulateActivation } from "../scripts/sw-lifecycle.mjs";

const dirs: string[] = [];

function fixture(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), "ub-sw-"));
  dirs.push(dir);
  mkdirSync(dir, { recursive: true });
  for (const [name, content] of Object.entries(files)) {
    const path = join(dir, name);
    mkdirSync(join(path, ".."), { recursive: true });
    writeFileSync(path, content);
  }
  return dir;
}

const GOOD_SW = `
define(["./workbox-test"], function (e) {
  importScripts("/fallback-test.js");
  self.addEventListener("message", function (event) {
    if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
  });
  e.precacheAndRoute([]);
});
`;

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe("SW lifecycle scanner (B-022)", () => {
  it("passes a correctly gated SW and follows both importScripts and webpack define deps", () => {
    const dir = fixture({
      "sw.js": GOOD_SW,
      "workbox-test.js": "self.define('workbox-test', function () { return {}; });",
      "fallback-test.js": "self.fallback = async () => Response.error();",
    });
    const result = inspectSwLifecycle(dir);
    expect(result.failures).toEqual([]);
    expect(result.targets).toContain("sw.js");
    expect(result.targets).toContain("workbox-test.js");
    expect(result.targets).toContain("fallback-test.js");
  });

  it("fails when an IMPORTED script force-activates", () => {
    const dir = fixture({
      "sw.js": GOOD_SW,
      "workbox-test.js": "self.define('workbox-test', function () { return {}; });",
      "fallback-test.js": "self.skipWaiting();",
    });
    const result = inspectSwLifecycle(dir);
    expect(result.failures.join("\n")).toMatch(/fallback-test\.js: unconditional skipWaiting/);
  });

  it("fails when an IMPORTED script calls clientsClaim()", () => {
    const dir = fixture({
      "sw.js": GOOD_SW,
      "workbox-test.js": "self.clientsClaim();",
      "fallback-test.js": "self.fallback = async () => Response.error();",
    });
    const result = inspectSwLifecycle(dir);
    expect(result.failures.join("\n")).toMatch(/workbox-test\.js: calls clientsClaim/);
  });

  it("fails on an external import target", () => {
    const dir = fixture({
      "sw.js": `importScripts("https://cdn.example.com/workbox.js");\n${GOOD_SW}`,
      "workbox-test.js": "",
      "fallback-test.js": "",
    });
    const result = inspectSwLifecycle(dir);
    expect(result.failures.join("\n")).toMatch(/external import target/);
  });

  it("fails when an imported file is missing from the build", () => {
    const dir = fixture({
      "sw.js": GOOD_SW,
      "workbox-test.js": "",
    });
    const result = inspectSwLifecycle(dir);
    expect(result.failures.join("\n")).toMatch(/fallback-test\.js: imported by sw\.js but missing/);
  });

  it("activation: a non-SKIP_WAITING message never activates; SKIP_WAITING activates exactly once", () => {
    const result = simulateActivation(GOOD_SW);
    expect(result.activatesOnOther).toBe(false);
    expect(result.activatesOnSkipWaiting).toBe(true);
    expect(result.calls).toEqual(["skipWaiting"]);
  });

  it("activation: an unconditional skipWaiting activates on any message", () => {
    const result = simulateActivation(`self.skipWaiting();\n${GOOD_SW}`);
    expect(result.activatesOnOther).toBe(true);
  });

  it("the real built artifact passes the whole gate (run `npm run build` first)", () => {
    const out = resolve(process.cwd(), "out");
    if (!existsSync(join(out, "sw.js"))) {
      // A unit-only checkout has no build; the audit gate runs it in CI after `next build`.
      return;
    }
    const result = inspectSwLifecycle(out);
    expect(result.failures).toEqual([]);
    expect(result.activation?.activatesOnSkipWaiting).toBe(true);
    expect(result.activation?.activatesOnOther).toBe(false);
  });
});
