/**
 * T-042 — the prepare walk's entry guard (debate-17).
 *
 * `navigator.serviceWorker.ready` never settles when no worker ever activates (blocked or failing
 * registration). Before this guard the walk awaited it forever, leaving S-23's non-dismissible modal
 * open with no way out. `createBrowserPrepEnv().ready()` must therefore give up and reject, so the
 * walk returns `prep.error.sw` and the online app stays usable.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { createBrowserPrepEnv, runPrepWalk } from "@/lib/prep";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("prepare walk entry guard", () => {
  it("gives up when the service worker never activates, instead of waiting forever", async () => {
    // jsdom has no serviceWorker: install one whose `ready` never settles, which is exactly what a
    // blocked/failed registration does in a real browser.
    const never = new Promise<void>(() => {});
    vi.stubGlobal("navigator", { serviceWorker: { ready: never }, onLine: true });
    vi.stubGlobal("caches", { match: async () => undefined });

    vi.useFakeTimers();
    const pending = createBrowserPrepEnv().ready();
    const assertion = expect(pending).rejects.toThrow(/did not activate/);

    // Only the guard's own timer may settle it; `ready` itself never does.
    await vi.advanceTimersByTimeAsync(10_000);
    await assertion;
  });

  it("rejects immediately when the environment cannot support a worker", async () => {
    vi.stubGlobal("navigator", { onLine: true });
    vi.stubGlobal("caches", undefined);
    await expect(createBrowserPrepEnv().ready()).rejects.toThrow(/unsupported/);
  });

  it("reports unsupported when ready() rejects", async () => {
    const result = await runPrepWalk({
      env: {
        supported: true,
        ready: () => Promise.reject(new Error("blocked")),
        fetch: () => Promise.resolve(),
        match: () => Promise.resolve(true),
        online: () => true,
      },
    });
    expect(result.reason).toBe("unsupported");
  });

  it("reports unsupported when the env is not supported at all", async () => {
    const result = await runPrepWalk({
      env: {
        supported: false,
        ready: () => Promise.resolve(),
        fetch: () => Promise.resolve(),
        match: () => Promise.resolve(true),
        online: () => true,
      },
    });
    expect(result.ok).toBe(false);
    expect(result.reason).toBe("unsupported");
  });
});
