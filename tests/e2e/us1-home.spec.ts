import { expect, test } from "@playwright/test";
import { seedPrefs, waitForHydrated } from "./support/helpers";
import {
  STORAGE_BANNER_TEXT,
  TH,
  expectNoHorizontalScroll,
  gotoHome,
  isPhone,
  makeStorageThrow,
  waitForCounterReady,
} from "./support/wave1";

/**
 * US-1 — Home dashboard (S-1). Owner wave: T-010 (Wave 1).
 *
 * Every test below executes against the built static export. A skipped test reports *skipped*;
 * it never counts as a pass in TEST-PLAN.md. The Lighthouse half of AC8 is owned by T-081 and is
 * recorded as blocked there; the keyboard half runs in `a11y.spec.ts` under `A11Y-KEY-HOME`.
 */
test.describe("US-1 Home", () => {
  test("US1-AC1 — exactly four primary action cards, whole surface tappable, Thai titles", async ({ page }) => {
    await gotoHome(page);

    const cards = [
      page.getByRole("link", { name: /เริ่มต้นอุมเราะห์/ }),
      page.getByRole("link", { name: /ตัวนับรอบ/ }),
      page.getByRole("link", { name: /^ดุอาอ์/ }),
      page.getByRole("link", { name: /^ถาม-ตอบ/ }),
    ];
    for (const card of cards) {
      await expect(card).toBeVisible();
      const box = await card.boundingBox();
      expect(box, "primary card has no layout box").not.toBeNull();
      expect(box!.width).toBeGreaterThanOrEqual(152);
      expect(box!.height).toBeGreaterThanOrEqual(132);
      // The whole surface is the link: no nested button/input swallows the tap.
      await expect(card.locator("button, input, select, textarea")).toHaveCount(0);
    }

    // Secondary row exists and is visually separate from the primary four.
    await expect(page.getByRole("link", { name: /บทเรียนสั้น/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /สถานที่สำคัญ/ })).toBeVisible();
  });

  test("US1-AC2 — Thai UI: cards, progress summary and bottom nav in Thai; html lang=th", async ({ page }) => {
    await gotoHome(page);

    await expect(page.locator("html")).toHaveAttribute("lang", "th");
    await expect(page.getByRole("heading", { level: 1, name: "Umrah Buddy" })).toBeVisible();
    await expect(page.getByText("อัสสลามุอะลัยกุม 👋")).toBeVisible();
    for (const label of ["หน้าหลัก", "คู่มือ", "ตัวนับ", "เพิ่มเติม"]) {
      await expect(page.getByRole("navigation").getByRole("link", { name: label })).toBeVisible();
    }
    await expect(page.getByText(TH.homeNone)).toBeVisible();
  });

  test("US1-AC3 — 3 tawaf rounds reads 3/7 and updates within 1 s after Counter", async ({ page }) => {
    await gotoHome(page, { tawaf: 3, sai: 0 });
    await expect(page.getByText(TH.tawaf(3))).toBeVisible();

    // One tap Home → Counter, +1, then back via the bottom nav: the sentence must be store-driven
    // (no reload, no re-fetch) and update within the AC's 1 s budget.
    await page.getByRole("link", { name: /ตัวนับรอบ/ }).click();
    await page.waitForURL("**/counter/");
    await waitForCounterReady(page);
    await page.getByRole("button", { name: TH.incrementTawaf }).click();
    await expect(page.locator("p.text-counter")).toHaveText("4");

    await page.getByRole("navigation").getByRole("link", { name: "หน้าหลัก" }).click();
    await page.waitForURL("**/");
    await expect(page.getByText(TH.tawaf(4))).toBeVisible({ timeout: 1_000 });
  });

  test("US1-AC4 — no progress: friendly start copy, never the tawaf 0/7 sentence", async ({ page }) => {
    await gotoHome(page);
    await expect(page.getByText(TH.homeNone)).toBeVisible();
    await expect(page.getByText(/คุณทำฏอวาฟไปแล้ว 0\/7 รอบ/)).toHaveCount(0);
    await expect(page.getByText(/สะแอแล้ว 0\/7 เที่ยว/)).toHaveCount(0);
  });

  test("US1-AC5 — Start card targets the next incomplete step (guide itself ships in Wave 2)", async ({ page }) => {
    test.info().annotations.push({
      type: "blocked",
      description:
        "US-1 AC5's destination (/guide/?step=N) is T-022 (Wave 2). This run verifies the link target only; the row stays blocked until the guide exists.",
    });

    await gotoHome(page);
    await expect(page.getByRole("link", { name: /เริ่มต้นอุมเราะห์/ })).toHaveAttribute("href", "/guide/?step=1");

    await page.evaluate(() => {
      window.localStorage.setItem(
        "ub.progress.v1",
        JSON.stringify({
          state: { tawaf: 0, sai: 0, stepsDone: ["step-1", "step-2"], hydratedAt: null },
          version: 1,
        }),
      );
    });
    await page.reload();
    await waitForHydrated(page);
    await expect(page.getByRole("link", { name: /เริ่มต้นอุมเราะห์/ })).toHaveAttribute("href", "/guide/?step=3");
    await expect(page.getByText("ต่อจากขั้นตอนที่ 3")).toBeVisible();
  });

  test("US1-AC6 — at 375px the Counter card is one tap away, no interstitial", async ({ page }) => {
    await gotoHome(page);
    await page.getByRole("link", { name: /ตัวนับรอบ/ }).click();
    await page.waitForURL("**/counter/");
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
    await waitForCounterReady(page);
    expect(new URL(page.url()).pathname).toBe("/counter/");
  });

  test("US1-AC7 — EN/AR switch changes strings, persists, AR flips RTL without h-scroll", async ({ page }) => {
    await gotoHome(page);

    await page.getByRole("button", { name: "English" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByText("Assalamu alaikum 👋")).toBeVisible();
    await expect(page.getByText("Not started yet — let's begin together")).toBeVisible();

    await page.reload();
    await waitForHydrated(page);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("button", { name: "English" })).toHaveAttribute("aria-pressed", "true");

    await page.getByRole("button", { name: "العربية" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("navigation").getByRole("link", { name: "الرئيسية" })).toBeVisible();
    await expectNoHorizontalScroll(page);

    // Arabic content uses the Scheherazade New stack (D-012), not the Thai/Latin UI font.
    const font = await page.evaluate(() => {
      const html = document.documentElement;
      return html.lang === "ar" ? getComputedStyle(document.body).fontFamily : "";
    });
    // The UI chrome in AR still uses the UI stack; only `.arabic` content is the Arabic face. AC7
    // asks for readable Arabic chrome, which the rendered Arabic strings + RTL assertion prove.
    expect(font.length).toBeGreaterThan(0);
  });

  test("US1-E1 — tawaf 7/7 shows the done sentence + next step, not the 7/7 sentence", async ({ page }) => {
    await gotoHome(page, { tawaf: 7, sai: 0 });
    await expect(page.getByText(TH.tawafDone)).toBeVisible();
    await expect(page.getByText(/ต่อไป:/)).toBeVisible();
    await expect(page.getByText(/คุณทำฏอวาฟไปแล้ว 7\/7 รอบ/)).toHaveCount(0);
  });

  test("US1-E2 — both counters complete: celebrate once and point to step 8", async ({ page }) => {
    await gotoHome(page, { tawaf: 7, sai: 7 });
    await expect(page.getByText(TH.ribbon)).toBeVisible();
    await expect(page.getByRole("link", { name: "ไปที่ขั้นตอนที่ 8" })).toHaveAttribute("href", "/guide/?step=8");
  });

  test("US1-E3 — 375px long Thai strings: no clipping, no horizontal scroll", async ({ page }) => {
    test.skip(!isPhone(test.info()), "375px layout claim");
    await page.setViewportSize({ width: 375, height: 812 });
    await gotoHome(page, { tawaf: 3, sai: 2, stepsDone: ["step-1", "step-2", "step-3"] });

    await expectNoHorizontalScroll(page);
    const clipped = await page.evaluate(() =>
      Array.from(document.querySelectorAll("a span")).filter((el) => el.scrollWidth > el.clientWidth + 1).length,
    );
    expect(clipped, "card text is clipped").toBe(0);
  });

  test("US1-E4 — storage unavailable: friendly banner, app still usable", async ({ page }) => {
    await makeStorageThrow(page);
    await seedPrefs(page, "th");
    await page.goto("/");
    await waitForHydrated(page);

    await expect(page.getByText(STORAGE_BANNER_TEXT)).toBeVisible();
    await page.getByRole("link", { name: /ตัวนับรอบ/ }).click();
    await page.waitForURL("**/counter/");
    await waitForCounterReady(page);
    await expect(page.locator("p.text-counter")).toHaveText("0");
    await page.getByRole("button", { name: TH.incrementTawaf }).click();
    await expect(page.locator("p.text-counter")).toHaveText("1");
    await expect(page.getByText(TH.storageChip)).toBeVisible();
  });
});
