import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { expect, test } from "@playwright/test";
import { installCspProbe, readCspViolations, waitForHydrated } from "./support/helpers";
import { gotoHome } from "./support/wave1";

/**
 * CSP & hydration — the CTO's Wave 0 condition (REVIEWS/cto-1.md, ARCH §Security model).
 * Wave 1 scope: every primary Wave 1 route hydrates with zero violations and makes zero
 * third-party requests. `script-src 'unsafe-inline'` is the CTO-accepted deviation; this spec
 * asserts the rest of the policy and that no inline HANDLER attribute exists.
 */
test.describe("CSP & hydration", () => {
  test("CSP-HYDRATION-SMOKE — Home hydrates with zero securitypolicyviolation events", async ({ page }) => {
    await installCspProbe(page);
    await gotoHome(page);
    await expect(page.locator("main")).toBeVisible();
    await expect(page.getByRole("link", { name: /ตัวนับรอบ/ })).toBeVisible();
    expect(await readCspViolations(page)).toEqual([]);
  });

  test("CSP-META-POLICY — default-src 'self', no unsafe-eval, no remote/wildcard origin", async ({ page }) => {
    await page.goto("/");
    await waitForHydrated(page);
    const policy = await page
      .locator('meta[http-equiv="Content-Security-Policy"]')
      .getAttribute("content");
    expect(policy, "CSP meta tag missing").not.toBeNull();
    const csp = policy!.replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"');

    expect(csp).toContain("default-src 'self'");
    expect(csp).not.toContain("unsafe-eval");
    expect(csp).not.toMatch(/https?:\/\//);
    expect(csp).not.toMatch(/(^|[\s;])\*(\s|;|$)/);
    for (const directive of [
      "img-src 'self' data:",
      "media-src 'self'",
      "font-src 'self'",
      "connect-src 'self'",
      "worker-src 'self'",
      "object-src 'none'",
      "frame-ancestors 'none'",
    ]) {
      expect(csp, `missing ${directive}`).toContain(directive);
    }
  });

  test("CSP-NO-EXTERNAL-REQUESTS — every request during load and navigation is same-origin (NFR-10)", async ({
    page,
  }) => {
    const origin = new URL(process.env.PW_BASE_URL ?? "http://127.0.0.1:4173").origin;
    const requests: string[] = [];
    page.on("request", (request) => requests.push(request.url()));
    await page.addInitScript(() => {
      window.localStorage.setItem("umrah-install-popup-dismissed-v1", "1");
    });

    await page.goto("/");
    await waitForHydrated(page);
    await page.getByRole("link", { name: /ตัวนับรอบ/ }).click();
    await page.waitForURL("**/counter/");
    await page.goto("/more/");
    await waitForHydrated(page);
    await page.goto("/settings/");
    await waitForHydrated(page);
    await page.goto("/more/about/disclaimer/");
    await waitForHydrated(page);

    const external = requests.filter((url) => {
      if (url.startsWith("data:") || url.startsWith("blob:")) return false;
      return new URL(url).origin !== origin;
    });
    expect(external, `third-party requests: ${external.join(", ")}`).toEqual([]);
  });

  test("CSP-NO-INLINE-HANDLER — the exported HTML contains no inline event attributes", async () => {
    const out = resolve(process.cwd(), "out");
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const path = join(dir, entry.name);
        return entry.isDirectory() ? walk(path) : path.endsWith(".html") ? [path] : [];
      });
    const files = walk(out);
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      expect(statSync(file).size).toBeGreaterThan(0);
      const html = readFileSync(file, "utf8");
      expect(html, `${file} has an inline event handler`).not.toMatch(/\son[a-z]+=(["'])/i);
    }
  });
});
