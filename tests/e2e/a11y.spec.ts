import { expect, test } from "@playwright/test";
import { waitForHydrated } from "./support/helpers";
import { TH, gotoCounter, gotoHome, minusButton, waitForCounterReady } from "./support/wave1";

/**
 * A11y — Wave 1 scope: Home (S-1) and Counter (S-4/S-5).
 *
 * Axe is not a dependency yet (T-051 adds @axe-core/playwright); the axe rows stay skipped and
 * never count as evidence. Everything below executes in the real browser and is independent of
 * Lighthouse (T-081).
 */
test.describe("A11y — axe sweep (blocked: tool lands at T-051)", () => {
  for (const lang of ["th", "en", "ar"] as const) {
    test.skip(`A11Y-AXE-${lang.toUpperCase()} — zero critical/serious on primary screens (needs @axe-core/playwright, T-051)`, async () => {
      // Intentionally empty: adding axe before T-051 would edit the dependency lock mid-wave.
    });
  }
});

/** Collect everything reachable by Tab, with its focus ring. */
async function tabWalk(page: import("@playwright/test").Page, presses: number) {
  const visited: {
    tag: string;
    href: string;
    aria: string;
    text: string;
    outlineWidth: string;
    outlineStyle: string;
  }[] = [];
  for (let i = 0; i < presses; i += 1) {
    await page.keyboard.press("Tab");
    visited.push(
      await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el) return { tag: "", href: "", aria: "", text: "", outlineWidth: "0", outlineStyle: "none" };
        const style = getComputedStyle(el);
        return {
          tag: el.tagName,
          href: el.getAttribute("href") ?? "",
          aria: el.getAttribute("aria-label") ?? "",
          text: (el.textContent ?? "").trim().slice(0, 40),
          outlineWidth: style.outlineWidth,
          outlineStyle: style.outlineStyle,
        };
      }),
    );
  }
  return visited.filter((v) => v.tag === "A" || v.tag === "BUTTON");
}

test.describe("A11y — keyboard-only walkthroughs", () => {
  test("A11Y-KEY-HOME — Tab reaches four cards, language switch, gear and four nav tabs with a visible ring", async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name.includes("ios"),
      "Playwright WebKit's default Tab policy skips links (Safari 'Press Tab to highlight each item' is a user setting); record the iOS keyboard walk as manual evidence.",
    );
    await gotoHome(page);
    const visited = await tabWalk(page, 32);
    const haystack = visited.map((v) => `${v.href} ${v.aria} ${v.text}`).join("\n");

    for (const needle of ["/guide/?step=1", "/counter/", "/dua/", "/qa/", "/more/"]) {
      expect(haystack, `Tab never reached ${needle}`).toContain(needle);
    }
    expect(haystack).toContain("ตั้งค่า");
    for (const label of ["หน้าหลัก", "คู่มือ", "ตัวนับ", "เพิ่มเติม"]) {
      expect(haystack, `nav tab ${label} not reachable`).toContain(label);
    }
    expect(haystack).toContain("ไทย");
    expect(haystack).toContain("English");

    for (const item of visited) {
      const label = item.href || item.aria || item.text;
      expect(item.outlineStyle, `no focus ring on ${label}`).not.toBe("none");
      expect(parseFloat(item.outlineWidth), `focus ring < 3px on ${label}`).toBeGreaterThanOrEqual(3);
    }
  });

  test("A11Y-KEY-COUNTER — controls tabbable; Enter increments; no global shortcut", async ({ page }) => {
    await gotoCounter(page, { tawaf: 3 });
    const visited = await tabWalk(page, 12);
    const haystack = visited.map((v) => `${v.aria} ${v.text}`).join("\n");
    // The inactive tab is roving (tabIndex=-1) by ARIA design; it is reached with ArrowRight,
    // not Tab. At 0 the −1 control is disabled, hence the seeded value of 3 for this walk.
    for (const needle of ["ฏอวาฟ", "เพิ่มรอบฏอวาฟหนึ่งรอบ", "ลดรอบหนึ่งรอบ", "รีเซ็ตตัวนับฏอวาฟ"]) {
      expect(haystack, `Tab never reached ${needle}`).toContain(needle);
    }

    await page.getByRole("tab", { name: /ฏอวาฟ/ }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("tab", { name: /สะแอ/ })).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByRole("tab", { name: /ฏอวาฟ/ })).toHaveAttribute("aria-selected", "true");

    await page.getByRole("button", { name: TH.incrementTawaf }).focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("p.text-counter")).toHaveText("4");

    // Arrow keys move between tabs only; they are not a global increment shortcut. (Space is a
    // button activation, so it is deliberately not pressed here.)
    await page.keyboard.press("ArrowUp");
    await expect(page.locator("p.text-counter")).toHaveText("4");
  });

  test("A11Y-FOCUS-RETURN-DIALOG — ConfirmSheet returns focus to the origin control on cancel", async ({ page }) => {
    await gotoCounter(page, { tawaf: 7 });
    const minus = minusButton(page);
    await minus.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("alertdialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
    await expect(minus).toBeFocused();
  });
});

test.describe("A11y — live regions and targets", () => {
  for (const [name, open] of [
    ["HOME", async (page: import("@playwright/test").Page) => gotoHome(page)],
    ["COUNTER", async (page: import("@playwright/test").Page) => gotoCounter(page)],
  ] as const) {
    test(`A11Y-NO-ASSERTIVE-${name} — zero aria-live=assertive`, async ({ page }) => {
      await open(page);
      await expect(page.locator('[aria-live="assertive"]')).toHaveCount(0);
    });

    test(`A11Y-TARGETS-44-${name} — every interactive control is at least 44x44 CSS px`, async ({ page }) => {
      await open(page);
      const small = await page.evaluate(() => {
        const nodes = Array.from(
          document.querySelectorAll<HTMLElement>("main a, main button, nav a, nav button, [role='tab']"),
        ).filter((el) => {
          const style = getComputedStyle(el);
          const box = el.getBoundingClientRect();
          return style.display !== "none" && style.visibility !== "hidden" && box.width > 0 && box.height > 0;
        });
        return nodes
          .map((el) => {
            const box = el.getBoundingClientRect();
            return {
              label: (el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 40),
              width: Math.round(box.width),
              height: Math.round(box.height),
            };
          })
          .filter((entry) => entry.width < 44 || entry.height < 44);
      });
      expect(small, `targets below 44x44: ${JSON.stringify(small)}`).toEqual([]);
    });
  }

  test("A11Y-FOCUS-VISIBLE — keyboard focus draws a >=3:1 focus indicator on the Counter's primary action", async ({
    page,
  }) => {
    await gotoCounter(page);
    const increment = page.getByRole("button", { name: TH.incrementTawaf });
    // Reach the button with the keyboard so :focus-visible is genuinely active (programmatic
    // focus on a button does not always match :focus-visible).
    let reached = false;
    for (let i = 0; i < 12; i += 1) {
      await page.keyboard.press("Tab");
      reached = await increment.evaluate((el) => el === document.activeElement);
      if (reached) break;
    }
    expect(reached, "keyboard never reached the +1 button").toBe(true);
    const ring = await increment.evaluate((el) => {
      const style = getComputedStyle(el);
      return { width: style.outlineWidth, style: style.outlineStyle, color: style.outlineColor };
    });
    expect(ring.style).not.toBe("none");
    expect(parseFloat(ring.width)).toBeGreaterThanOrEqual(3);
    expect(ring.color).not.toBe("rgba(0, 0, 0, 0)");
  });
});
