import { expect, test } from "@playwright/test";
import { waitForHydrated } from "./support/helpers";
import { gotoHome } from "./support/wave1";

/**
 * B-021 — the Next 14 App Router announcer lives in an open shadow root with `role="alert"` +
 * `aria-live="assertive"`. RouteAnnouncer must strip both, and must stay armed across CLIENT-SIDE
 * navigations (not just first load). This spec pierces the shadow root; a light-DOM attribute
 * assertion cannot see the framework node.
 *
 * The reader returns `null` until Next creates the host. If a future Next version stops creating
 * it, the first assertion fails loudly rather than silently passing on an empty node.
 */
type ShadowAnnouncer = { role: string | null; ariaLive: string | null; hidden: boolean };

async function readShadowAnnouncer(page: import("@playwright/test").Page): Promise<ShadowAnnouncer | null> {
  return page.evaluate(() => {
    const host = document.querySelector("next-route-announcer") as HTMLElement | null;
    const node = host?.shadowRoot?.getElementById("__next-route-announcer__") as HTMLElement | null;
    if (!node) return null;
    return {
      role: node.getAttribute("role"),
      ariaLive: node.getAttribute("aria-live"),
      hidden: node.hidden,
    };
  });
}

test.describe("B-021 — framework route announcer stays silenced across client navigation", () => {
  test("home → guide → counter: the shadow node has neither role nor aria-live every time", async ({ page }) => {
    await gotoHome(page);
    await expect.poll(() => readShadowAnnouncer(page), { timeout: 10_000 }).not.toBeNull();

    for (const [label, url] of [
      ["คู่มือ", "**/guide/"],
      ["ตัวนับ", "**/counter/"],
    ] as const) {
      await page.getByRole("link", { name: label }).first().click();
      await page.waitForURL(url);
      await waitForHydrated(page);

      await expect.poll(() => readShadowAnnouncer(page), { timeout: 10_000 }).not.toBeNull();
      const announcer = await readShadowAnnouncer(page);
      expect(announcer?.role, `role survived client navigation to ${url}`).toBeNull();
      expect(announcer?.ariaLive, `aria-live survived client navigation to ${url}`).toBeNull();
      expect(announcer?.hidden, `announcer not hidden after navigation to ${url}`).toBe(true);

      await expect(page.locator('[aria-live="assertive"]')).toHaveCount(0);
      await expect(page.locator('[role="alert"]')).toHaveCount(0);
    }
  });
});
