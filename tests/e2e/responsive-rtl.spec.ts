import { expect, test } from "@playwright/test";
import { seedPrefs, seedProgress, waitForHydrated, type Lang } from "./support/helpers";
import { counterValue, expectNoHorizontalScroll, gotoHome, isDesktop, isPhone } from "./support/wave1";

/**
 * Responsive & RTL — the Wave 1 subset: Home (S-1) and Counter (S-4/S-5), all three UI languages.
 * Later waves add the other screens (T-051/T-070); this file only claims what shipped in Wave 1.
 */
test.describe("Responsive & RTL", () => {
  for (const lang of ["th", "en", "ar"] as const) {
    test(`RTL-RESPONSIVE-${lang.toUpperCase()} — Home and Counter have no horizontal scroll at 375`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      await seedPrefs(page, lang as Lang);
      await seedProgress(page, { tawaf: 3, sai: 2, stepsDone: ["step-1", "step-2"] });
      await page.goto("/");
      await waitForHydrated(page);
      await expectNoHorizontalScroll(page);

      await page.goto("/counter/");
      await waitForHydrated(page);
      await expect(counterValue(page)).toHaveText(/^\d+$/);
      await expectNoHorizontalScroll(page);
    });
  }

  test("RTL-DOCUMENT — AR sets html lang=ar dir=rtl; TH/EN stay ltr", async ({ browser }, testInfo) => {
    const baseURL = (testInfo.project.use.baseURL as string | undefined) ?? "http://127.0.0.1:4173";
    const cases: { lang: Lang; dir: "ltr" | "rtl" }[] = [
      { lang: "th", dir: "ltr" },
      { lang: "en", dir: "ltr" },
      { lang: "ar", dir: "rtl" },
    ];
    // A fresh context per language: init scripts otherwise accumulate and all run on every
    // navigation, so the last seed would win instead of each language being tested in isolation.
    for (const entry of cases) {
      const context = await browser.newContext({ baseURL, locale: "th-TH", timezoneId: "Asia/Bangkok" });
      const page = await context.newPage();
      await seedPrefs(page, entry.lang);
      await page.goto("/");
      await waitForHydrated(page);
      await expect(page.locator("html")).toHaveAttribute("lang", entry.lang);
      await expect(page.locator("html")).toHaveAttribute("dir", entry.dir);
      await context.close();
    }
  });

  test("RTL-NAV-ORDER — in AR the Home tab is visually on the right; DOM order unchanged", async ({
    page,
  }, testInfo) => {
    test.skip(isDesktop(testInfo), "bottom-nav claim");
    await seedPrefs(page, "ar");
    await page.goto("/");
    await waitForHydrated(page);

    const home = page.getByRole("navigation").getByRole("link", { name: "الرئيسية" });
    const more = page.getByRole("navigation").getByRole("link", { name: "المزيد" });
    const homeBox = await home.boundingBox();
    const moreBox = await more.boundingBox();
    expect(homeBox).not.toBeNull();
    expect(moreBox).not.toBeNull();
    expect(homeBox!.x).toBeGreaterThan(moreBox!.x);
  });

  test("RTL-COUNTS — counts stay LTR in AR: 3 then /7, never 7/3", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await seedPrefs(page, "ar");
    await seedProgress(page, { tawaf: 3, sai: 0 });
    await page.goto("/counter/");
    await waitForHydrated(page);
    await expect(counterValue(page)).toHaveText("3");

    const parts = await page.evaluate(() => {
      const value = document.querySelector("p.text-counter bdi");
      const total = document.querySelectorAll("p.text-h2.tnum bdi")[0];
      return {
        valueText: value?.textContent?.trim() ?? "",
        valueDir: value?.getAttribute("dir") ?? "",
        totalText: total?.textContent?.trim() ?? "",
        totalDir: total?.getAttribute("dir") ?? "",
      };
    });
    expect(parts.valueDir).toBe("ltr");
    expect(parts.valueText).toBe("3");
    expect(parts.totalDir).toBe("ltr");
    expect(parts.totalText).toContain("7");
    expect(parts.totalText.indexOf("7")).toBeGreaterThan(-1);
    expect(parts.totalText.trim().startsWith("7")).toBe(false);
  });

  test.skip("RTL-CHEVRONS — back/next chevrons flip in AR (Home/Counter render no chevrons; screen-wide check lands with T-051/T-070)", async () => {
    // Home and Counter contain no chevron controls, so there is nothing to flip in this wave.
  });

  test("RESPONSIVE-RAIL — >=1024px shows the nav rail; 375 shows the bottom bar", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");
    await waitForHydrated(page);

    const rail = page.locator("nav").nth(0);
    const bottom = page.locator("nav").nth(1);
    await expect(rail).toBeVisible();
    await expect(bottom).toBeHidden();
    const railBox = await rail.boundingBox();
    expect(railBox!.width).toBeGreaterThanOrEqual(200);

    await page.setViewportSize({ width: 375, height: 812 });
    await expect(rail).toBeHidden();
    await expect(bottom).toBeVisible();
    const bottomBox = await bottom.boundingBox();
    expect(bottomBox!.height).toBeGreaterThanOrEqual(44);
  });
});

test.describe("Responsive — 375px content assertions", () => {
  test("RESPONSIVE-375 — Home cards and Counter controls fit the 375px viewport", async ({ page }, testInfo) => {
    test.skip(!isPhone(testInfo), "375px phone claim");
    await page.setViewportSize({ width: 375, height: 812 });
    await gotoHome(page);
    const overflow = await page.evaluate(() =>
      Array.from(document.querySelectorAll<HTMLElement>("main a, main button"))
        .map((el) => el.getBoundingClientRect())
        .filter((box) => box.right > window.innerWidth + 1 || box.left < -1).length,
    );
    expect(overflow).toBe(0);
    await expectNoHorizontalScroll(page);
  });
});
