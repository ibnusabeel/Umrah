import { test, expect, type Page } from "@playwright/test";

/**
 * Live update check against a deployed site. Skipped unless PW_BASE_URL is set.
 *   PW_BASE_URL=https://example.com npx playwright test live-update --project=android-chrome-375
 * While the test runs, a differently built service worker must appear on the server.
 */
async function swState(page: Page) {
  return page.evaluate(async () => {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return { registration: false, active: null, waiting: false, controller: false };
    return {
      registration: true,
      active: reg.active ? reg.active.state : null,
      waiting: !!reg.waiting,
      installing: !!reg.installing,
      controller: !!navigator.serviceWorker.controller,
    };
  });
}

async function requestUpdate(page: Page) {
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.getRegistration();
    if (reg) await reg.update();
  });
}

test("update button applies the waiting worker on the live site", async ({ page }) => {
  test.skip(!process.env.PW_BASE_URL, "set PW_BASE_URL to a deployed site");
  test.setTimeout(240000);
  const errors: string[] = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 160)); });
  page.on("pageerror", (e) => errors.push("pageerror " + String(e).slice(0, 160)));
  let loads = 0;
  page.on("load", () => { loads += 1; });

  // 1) first visit installs the current worker; one reload later the worker controls the page
  await page.goto("/", { waitUntil: "load" });
  await expect
    .poll(
      async () =>
        page.evaluate(async () => {
          const reg = await navigator.serviceWorker.getRegistration();
          return !!reg && !!reg.active && reg.active.state === "activated";
        }),
      { timeout: 60000 },
    )
    .toBe(true);
  await page.reload({ waitUntil: "load" });
  await expect
    .poll(
      async () =>
        page.evaluate(async () => {
          const reg = await navigator.serviceWorker.getRegistration();
          return !!reg && !!reg.active && !!navigator.serviceWorker.controller;
        }),
      { timeout: 30000 },
    )
    .toBe(true);
  const before = await swState(page);
  console.log("before the deploy:", JSON.stringify(before));

  // 2) keep checking until a differently built worker is waiting
  let sawWaiting = false;
  for (let i = 0; i < 32; i++) {
    await requestUpdate(page);
    if ((await swState(page)).waiting) { sawWaiting = true; break; }
    await page.waitForTimeout(4000);
  }
  console.log("waiting worker present:", sawWaiting, JSON.stringify(await swState(page)));

  const banner = page.getByTestId("update-banner");
  await banner.waitFor({ state: "visible", timeout: 20000 }).catch(() => {});
  const button = page.getByRole("button", { name: "อัปเดตตอนนี้" });
  const bannerVisible = await banner.isVisible().catch(() => false);
  const buttonVisible = await button.isVisible().catch(() => false);
  console.log("banner visible:", bannerVisible, "update button visible:", buttonVisible);

  // 3) press it and wait for the reload that applies the new worker
  const loadsBefore = loads;
  await button.click({ timeout: 10000 });
  await expect.poll(async () => loads, { timeout: 40000 }).toBeGreaterThan(loadsBefore);
  console.log("reloaded by the update:", loads > loadsBefore);
  await page.waitForTimeout(3000);
  const after = await swState(page);
  console.log("after pressing update:", JSON.stringify(after));

  // 4) the banner stays away and the app still renders
  await requestUpdate(page);
  await page.waitForTimeout(3000);
  const bannerAfter = await banner.isVisible().catch(() => false);
  const dockLinks = await page.locator("nav a").count();
  console.log("banner after update:", bannerAfter, "dock links:", dockLinks, "errors:", JSON.stringify(errors.slice(0, 4)));

  expect(before.controller).toBe(true);
  expect(sawWaiting).toBe(true);
  expect(buttonVisible).toBe(true);
  expect(after.waiting).toBe(false);
  expect(after.controller).toBe(true);
  expect(bannerAfter).toBe(false);
  expect(dockLinks).toBeGreaterThan(0);
});
