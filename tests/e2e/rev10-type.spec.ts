import { expect, test, type Page } from "@playwright/test";
import { seedPrefs, seedProgress, waitForHydrated, type Lang } from "./support/helpers";

/**
 * rev10 readability foundation gate (T-034; DESIGN rev10 §Typography / §10.5–§10.8; ARCH D10-8).
 *
 * A grep cannot see a requested 500 resolving to a 400 face, so these assertions read the
 * *computed* weight. The static backstop is tests/rev10-tokens.test.ts. Layout assertions are
 * root-16/root-32 pairs because 200% text is the a11y contract, not a separate feature.
 */

const TH = {
  next: "ถัดไป",
  previous: "ก่อนหน้า",
} as const;

async function gotoGuide(page: Page, lang: Lang = "th", step = 1): Promise<void> {
  await seedPrefs(page, lang);
  await seedProgress(page, { stepsDone: [] });
  await page.goto(`/guide/?step=${step}`);
  await waitForHydrated(page);
  await expect(page.getByTestId("step-card")).toBeVisible();
}

async function gotoCounter(page: Page): Promise<void> {
  await seedPrefs(page, "th");
  await seedProgress(page, { tawaf: 0, sai: 0, stepsDone: [] });
  await page.goto("/counter/");
  await waitForHydrated(page);
  await expect(page.locator("p.text-counter")).toBeVisible();
}

async function setRootFontSize(page: Page, px: number): Promise<void> {
  await page.evaluate((size) => {
    document.documentElement.style.fontSize = `${size}px`;
  }, px);
}

async function weightOf(locator: ReturnType<Page["locator"]>): Promise<number> {
  return locator.evaluate((node) => Number(getComputedStyle(node).fontWeight));
}

async function hasHorizontalScroll(page: Page): Promise<boolean> {
  return page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
}

test.describe("rev10 computed weights", () => {
  test("label, heading and +1 glyph request only hosted faces", async ({ page }) => {
    await gotoGuide(page, "th");
    const stepHeading = page.getByTestId("step-card").getByRole("heading", { level: 2 });
    expect(await weightOf(stepHeading)).toBe(600);

    const doneToggle = page.getByTestId("step-done");
    expect(await weightOf(doneToggle)).toBe(600);

    await gotoCounter(page);
    const plusOne = page.getByTestId("counter-plus-one");
    await expect(plusOne).toHaveText("+1");
    expect(await weightOf(plusOne)).toBe(700);
  });

  test("Arabic UI headings carry the hosted bold and Arabic never fakes weight", async ({ page }) => {
    await gotoGuide(page, "ar");
    const stepHeading = page.getByTestId("step-card").getByRole("heading", { level: 2 });
    // D-012: Scheherazade New ships 400 + 700, so `html[lang="ar"]` sets --fw-strong:600 and the
    // heading must resolve to a hosted cut — never a synthesized weight (font-synthesis: none).
    expect(await weightOf(stepHeading)).toBe(600);

    const arabicText = page.getByTestId("arabic-text").first();
    expect(await weightOf(arabicText)).toBe(400);

    const synthesis = await page.evaluate(() => getComputedStyle(document.documentElement).fontSynthesis);
    expect(synthesis).toBe("none");
  });
});

test.describe("rev10 measure", () => {
  test("max-w-prose follows the scale at root 16 and root 32", async ({ page }) => {
    await seedPrefs(page, "th");
    await page.goto("/learn/lesson-ihram/");
    await waitForHydrated(page);
    const body = page.getByTestId("lesson-body");
    await expect(body).toHaveClass(/max-w-prose/);

    const measure = async (): Promise<number> =>
      body.evaluate((node) => {
        const value = getComputedStyle(node).maxWidth;
        return Number.parseFloat(value);
      });

    const at16 = await measure();
    expect(at16).toBeGreaterThan(600);
    expect(at16).toBeLessThan(680);

    await setRootFontSize(page, 32);
    const at32 = await measure();
    expect(at32).toBeGreaterThan(at16 * 1.9);
    expect(at32).toBeLessThan(at16 * 2.1);
  });
});

test.describe("rev10 200% root", () => {
  test("no horizontal scroll and every primary control is still hittable", async ({ page }) => {
    await gotoGuide(page, "th", 2);
    await setRootFontSize(page, 32);
    expect(await hasHorizontalScroll(page)).toBe(false);

    // A trial click runs Playwright's actionability checks (visible, stable, receives events),
    // which `toBeVisible` cannot prove when a sticky bar overlaps a control.
    await page.getByTestId("step-done").click({ trial: true });
    await page.getByRole("button", { name: TH.next }).click({ trial: true });

    const cells = page.locator("nav:visible a");
    const count = await cells.count();
    expect(count).toBeGreaterThanOrEqual(4);
    for (let index = 0; index < count; index += 1) {
      await cells.nth(index).click({ trial: true });
    }

    expect(await hasHorizontalScroll(page)).toBe(false);
  });
});

test.describe("rev10 guide geometry", () => {
  test("landscape pager and done toggle do not intersect", async ({ page }) => {
    await page.setViewportSize({ width: 667, height: 375 });
    await gotoGuide(page, "th", 1);
    const done = page.getByTestId("step-done");
    const pager = page.getByTestId("step-pager");
    const doneBox = await done.boundingBox();
    const pagerBox = await pager.boundingBox();
    expect(doneBox).not.toBeNull();
    expect(pagerBox).not.toBeNull();
    const intersects =
      doneBox!.x < pagerBox!.x + pagerBox!.width &&
      pagerBox!.x < doneBox!.x + doneBox!.width &&
      doneBox!.y < pagerBox!.y + pagerBox!.height &&
      pagerBox!.y < doneBox!.y + doneBox!.height;
    expect(intersects, "the sticky pager covers the done toggle").toBe(false);
  });

  for (const height of [667, 812]) {
    test(`step 5 scrolls the document, not a fixed card, at 375x${height}`, async ({ page }, testInfo) => {
      if (testInfo.project.name === "desktop-chromium-1280") test.skip();
      await page.setViewportSize({ width: 375, height });
      await gotoGuide(page, "th", 5);
      const metrics = await page.evaluate(() => ({
        doc: document.documentElement.scrollHeight,
        client: document.documentElement.clientHeight,
        nested: document.querySelector('[data-testid="step-card"] .overflow-y-auto') !== null,
      }));
      expect(metrics.nested, "the step card is not a nested scroller").toBe(false);
      expect(metrics.doc, `step 5 fits ${height}px without scrolling`).toBeGreaterThan(metrics.client + 100);

      // The end of a long step is reachable in the page flow.
      await page.getByTestId("step-done").scrollIntoViewIfNeeded();
      await expect(page.getByTestId("step-done")).toBeInViewport();

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, "the guide must not scroll sideways").toBeLessThanOrEqual(1);
    });
  }
});
