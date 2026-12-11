import { chromium, type BrowserContext, type Page } from "@playwright/test";

/**
 * WC-3 harness helpers — QA-owned (T-025, TEST-PLAN §WC-3). Used by
 * `wc3-offline-cold-start.spec.ts` when T-060/T-042 land.
 *
 * The point of these helpers is to make the *hard* parts of WC-3 impossible to fake:
 *   - a persistent user-data dir, so Cache Storage and the service-worker registration survive
 *     a full browser process exit (not just a context close);
 *   - all network blocked, so a CDN fallback (R-A) cannot make the test pass;
 *   - per-URL `caches.match` verification, so "visited once" is never accepted as "ready";
 *   - a quota probe that surfaces `prep.partial` / `audio.notReady` rather than a crash.
 */

export async function launchPersistent(userDataDir: string): Promise<BrowserContext> {
  return chromium.launchPersistentContext(userDataDir, {
    headless: true,
    viewport: { width: 375, height: 812 },
    locale: "th-TH",
    timezoneId: "Asia/Bangkok",
    serviceWorkers: "allow",
  });
}

/** Block every request. Cached SW responses must still render; anything else fails the test. */
export async function blockAllNetwork(context: BrowserContext): Promise<void> {
  await context.setOffline(true);
  await context.route("**/*", (route) => route.abort("internetdisconnected"));
}

/** Returns the URLs that are NOT present in Cache Storage. An empty array is the only pass. */
export async function missingFromCache(page: Page, urls: readonly string[]): Promise<string[]> {
  return page.evaluate(async (list) => {
    const missing: string[] = [];
    for (const url of list) {
      const hit = await caches.match(url);
      if (!hit) missing.push(url);
    }
    return missing;
  }, urls);
}

/**
 * Page-side Cache Storage quota mock (~6.5 MB, ARCH K-002). This intercepts cache writes made by
 * page code (the prepare-walk's verification path). Writes made inside the service worker are not
 * reached by an init script; the Chromium run must additionally use CDP
 * `Storage.overrideQuotaForOrigin` (or Dev's T-060 harness) — recorded as a harness limitation in
 * TEST-PLAN §WC-3 so a green page-only quota test is never mistaken for the SW proof.
 */
export async function installCacheQuotaMock(page: Page, limitBytes = 6.5 * 1024 * 1024): Promise<void> {
  await page.addInitScript((limit) => {
    const originalOpen = CacheStorage.prototype.open;
    let used = 0;
    CacheStorage.prototype.open = async function open(this: CacheStorage, ...args: [string]) {
      const cache = await originalOpen.apply(this, args);
      const originalPut = cache.put.bind(cache);
      cache.put = async (request: RequestInfo | URL, response: Response) => {
        const size = (await response.clone().arrayBuffer()).byteLength;
        if (used + size > limit) throw new DOMException("Quota exceeded", "QuotaExceededError");
        used += size;
        return originalPut(request, response);
      };
      return cache;
    };
  }, limitBytes);
}

/** Assert exactly one audio element exists and playing it advances the clock (single-source rule). */
export async function assertAudioPlays(page: Page): Promise<boolean> {
  const audio = page.locator("audio");
  if ((await audio.count()) !== 1) return false;
  await audio.evaluate(async (el) => {
    const a = el as HTMLAudioElement;
    a.muted = true;
    await a.play();
  });
  const first = await audio.evaluate((el) => (el as HTMLAudioElement).currentTime);
  await page.waitForTimeout(400);
  const second = await audio.evaluate((el) => (el as HTMLAudioElement).currentTime);
  return second > first;
}
