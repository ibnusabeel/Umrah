import { test } from "@playwright/test";

/**
 * WC-3 — fully usable offline, proven under real conditions.
 *
 * Executable proof (ARCH NFR-1 table, TEST-PLAN §WC-3):
 *   1. Fresh persistent profile, online: run prepare-for-offline; assert every manifest URL
 *      (8 index routes + every du'a/place/lesson/quiz/result id + /data + audio) matches in
 *      Cache Storage. "Visited" is never accepted as "ready".
 *   2. Close the ENTIRE browser process (persistent context), relaunch from the same user-data dir,
 *      block ALL network, then open every route above and play one audio clip. A skipped id fails.
 *   3. Repeat with Cache Storage quota mocked to ~6.5 MB: the app must degrade to `prep.partial`
 *      and `audio.notReady`, never crash.
 *   4. Run with a real iOS Safari 16.4+ cold start after >= 24 h idle as manual ship evidence.
 *
 * Harness helpers: tests/e2e/support/offline.ts. This spec is the QA-owned proof; T-060 owns the
 * same scenario as a Dev task and must not diverge from these assertions.
 */
test.describe("WC-3 offline truth", () => {
  test.skip("WC3-PREPARE-ALL-IDS — after prepare, every manifest URL is present in Cache Storage", async () => {
    // T-042: open /more/offline/prepare/, run prep.start; wait for prep.done; for every URL in
    // ALL_CONTENT_ROUTES + DATA_URLS + AUDIO_URLS assert caches.match(url) is truthy. Report the
    // exact missing list on failure; a single missing id fails the test.
  });

  test.skip("WC3-COLD-PROCESS — fresh browser process + all network blocked: every route opens and audio plays", async () => {
    // T-060: launchPersistent(userDataDir); prepare; context.close(); launchPersistent(same dir);
    // blockAllNetwork(context); for each ALL_CONTENT_ROUTES navigate with waitUntil domcontentloaded,
    // assert the route's expected heading/state is rendered and no raw browser error; then
    // assertAudioPlays() on a du'a detail and on guide step 5. Any skipped id fails the suite.
  });

  test.skip("WC3-QUOTA-6.5MB — quota mock degrades to prep.partial/audio.notReady, never a crash", async () => {
    // T-060/T-061: installCacheQuotaMock(page, 6.5 MB) (plus Chromium CDP
    // Storage.overrideQuotaForOrigin for SW writes); run prepare; assert S-2/S-16 show
    // prep.partial naming the missing counts, audio shows dua.audio.notReady, no uncaught error,
    // and the app remains navigable. Record the page-side vs SW-side limitation in the review.
  });

  test.skip("WC3-NO-EXTERNAL — zero non-same-origin requests during prepare and cold start (R-A)", async () => {
    // T-041/T-060: collect page.on('request') and context.on('request'); assert every URL's origin
    // equals the app origin. A CDN fallback would fail WC-3 even if the cache is warm.
  });

  test.skip("WC3-UNSUPPORTED-SW — navigator.serviceWorker undefined: prep.error.sw, app usable online", async () => {
    // T-062: delete navigator.serviceWorker before load; assert the primary prepare action is hidden,
    // prep.error.sw is shown in the current language, and no raw error appears.
  });

  test.skip("WC3-FIRST-RUN-OFFLINE — /offline/ renders S-17 with retry, never a raw browser error", async () => {
    // T-062: navigate to an uncached route with the network off; SW fallback serves /offline/;
    // assert sys.offline.firstrun.title/body/hint + retry; failed retry -> sys.offline.firstrun.failed.
  });

  test.fixme(true, "WC3-IOS-24H — manual: real iPhone iOS 16.4+, prepare, idle >= 24 h, cold start offline");
});
