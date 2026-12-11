import { expect, test } from "@playwright/test";
import { seedProgress, waitForHydrated } from "./support/helpers";
import { readPersistedProgress } from "./support/wave1";

/**
 * S-19 More / Settings — T-013 (Wave 1). There is no standalone US id for the settings screen;
 * these ids are the Wave 1 DoD evidence referenced by TEST-PLAN §7 T-013.
 *
 * The offline row became a real destination once S-16 (T-040) and S-2 (T-042) shipped: it now
 * links to /more/offline/ (and the prepare CTA to /more/offline/prepare/), which B-026 previously
 * forbade while those routes did not exist.
 */
test.describe("S-19 More / Settings (T-013)", () => {
  for (const route of ["/more/", "/settings/"]) {
    test(`SETTINGS-ROUTES — ${route} renders S-19 with all six sections`, async ({ page }) => {
      await page.goto(route);
      await waitForHydrated(page);

      await expect(page.getByRole("heading", { level: 1, name: "เพิ่มเติม" })).toBeVisible();
      await expect(page.getByRole("heading", { name: "ภาษา" })).toBeVisible();
      await expect(page.getByRole("heading", { name: "ธีม" })).toBeVisible();
      await expect(page.getByRole("heading", { name: "ออฟไลน์" })).toBeVisible();
      await expect(page.getByRole("heading", { name: "คำแนะนำและข้อมูล" })).toBeVisible();
      await expect(page.getByRole("group", { name: "เปลี่ยนภาษา" })).toBeVisible();
      await expect(page.getByRole("group", { name: "ธีม" })).toBeVisible();
      await expect(page.getByRole("link", { name: /คำแนะนำทั่วไป/ })).toHaveAttribute(
        "href",
        "/more/about/disclaimer/",
      );
      await expect(page.getByText("เวอร์ชัน 0.1.0")).toBeVisible();
      await expect(page.getByRole("button", { name: "รีเซ็ตความคืบหน้าทั้งหมด" })).toBeVisible();
    });
  }

  test("SETTINGS-LANG-PERSIST — language switch persists across reload", async ({ page }) => {
    await page.goto("/more/");
    await waitForHydrated(page);
    await page.getByRole("button", { name: "English" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1, name: "More" })).toBeVisible();

    await page.reload();
    await waitForHydrated(page);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("button", { name: "English" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("heading", { level: 1, name: "More" })).toBeVisible();
  });

  test("SETTINGS-THEME-PERSIST — dark theme applies and survives reload", async ({ page }) => {
    await page.goto("/settings/");
    await waitForHydrated(page);
    await page.getByRole("button", { name: "มืด" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.locator("html")).toHaveClass(/dark/);

    await page.reload();
    await waitForHydrated(page);
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.getByRole("button", { name: "มืด" })).toHaveAttribute("aria-pressed", "true");
  });

  test("SETTINGS-DISCLAIMER — verbatim C-3.5 Thai disclaimer is reachable in one tap", async ({ page }) => {
    await page.goto("/more/");
    await waitForHydrated(page);
    await page.getByRole("link", { name: /คำแนะนำทั่วไป/ }).click();
    await page.waitForURL("**/more/about/disclaimer/");

    await expect(page.getByRole("heading", { level: 1, name: "คำแนะนำทั่วไป" })).toBeVisible();
    await expect(
      page.getByText(
        "เนื้อหานี้เป็นคำแนะนำทั่วไปตามฟัตวาทั่วไป ไม่ใช่คำวินิจฉัยเฉพาะบุคคล หากมีกรณีเฉพาะโปรดปรึกษาผู้ทรงความรู้ (อุละมาอ์)",
      ),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: /ย้อนกลับ/ })).toHaveAttribute("href", "/more/");
  });

  test("SETTINGS-OFFLINE-ROW — status row and prepare CTA link to the shipped offline routes", async ({ page }) => {
    await page.goto("/more/");
    await waitForHydrated(page);
    const status = page.getByTestId("settings-offline-status");
    await expect(status).toBeVisible();
    await expect(status).toHaveAttribute("href", "/more/offline/");
    await expect(status).toContainText("ยังไม่พร้อม");
    await expect(page.getByTestId("settings-offline-prepare")).toHaveAttribute(
      "href",
      "/more/offline/prepare/",
    );

    await status.click();
    await page.waitForURL("**/more/offline/");
  });

  test("SETTINGS-RESET-ALL — clears counters/steps only, keeps prefs", async ({ page }) => {
    await seedProgress(page, { tawaf: 3, sai: 2, stepsDone: ["step-1", "step-2"] });
    await page.goto("/more/");
    await waitForHydrated(page);
    expect(await readPersistedProgress(page)).toMatchObject({ tawaf: 3, sai: 2 });

    await page.getByRole("button", { name: "รีเซ็ตความคืบหน้าทั้งหมด" }).click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("จะล้างตัวนับฏอวาฟ สะแอ และขั้นตอนที่ทำแล้วทั้งหมด");
    await dialog.getByRole("button", { name: "ยืนยัน" }).click();

    await expect(page.getByText("รีเซ็ตความคืบหน้าทั้งหมด").last()).toBeVisible();
    expect(await readPersistedProgress(page)).toEqual({ tawaf: 0, sai: 0, stepsDone: [] });
    // Prefs (language/theme) survive a progress reset.
    const prefs = await page.evaluate(() => window.localStorage.getItem("ub.prefs.v1"));
    expect(prefs === null || JSON.parse(prefs).state.lang === "th").toBe(true);
    await expect(page.locator("html")).toHaveAttribute("lang", "th");
  });
});
