import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { seedPrefs, waitForHydrated, type Lang } from "./support/helpers";

/**
 * D-010 — the no-audio v1 state, verified independently of Dev's wave specs.
 *
 * SPEC §C-5 / DESIGN rev9 C-30 + C-31, narrowed by **D-012** (v2.1): the per-record gap sentence
 * was removed from every screen at the owner's request, so only the screen-level limitation notice
 * renders. These specs now assert that the gap is ABSENT (a regression would bring back the
 * sentence on every card) and that the notice is still exactly one static statement per screen.
 *
 *   - no play/pause control renders on Guide S-3, Du'a S-6/S-6b or Places S-13;
 *   - the limitation notice renders in TH/EN/AR and is STATIC
 *     (not aria-live, not role=alert, not focusable, not dismissible, no warning icon,
 *     never error-styled);
 *   - the removed per-record gap (`guide.audio.gap` / `dua.audio.gap`) never renders;
 *   - the transient `guide.audio.unavailable` / `dua.audio.unavailable` /
 *     `dua.audio.notReady` copy never appears for the no-clip state;
 *   - `prep.missing.audio` / `prep.section.audio` never render and no screen claims audio
 *     is cached;
 *   - no reachable link points at an unbuilt `/more/offline*` route;
 *   - CREDITS has one not-sourced row per shipped record and no media file ships.
 *
 * The `audioRef === null` binding with a NON-NULL fixture is a component-level assertion in
 * `tests/qa-d010-audio.test.tsx` (an E2E page cannot inject a fixture without changing data).
 */

type Copy = {
  limitation: string;
  transient: string[];
};

const COPY: Record<Lang, Copy> = {
  th: {
    limitation: "เวอร์ชันนี้ยังไม่มีเสียงอ่านที่บันทึกไว้ — ข้อความอาหรับและคำแปลไทยครบถ้วน",
    transient: ["เสียงยังใช้ไม่ได้", "เสียงยังไม่พร้อม"],
  },
  en: {
    limitation:
      "This version does not include recorded recitation — the Arabic text and Thai meaning are complete.",
    transient: ["Audio isn't available", "Audio unavailable", "Audio not ready"],
  },
  ar: {
    limitation: "لا يتضمّن هذا الإصدار تسجيلات صوتية. النص العربي والمعنى التايلاندي مكتملة.",
    transient: ["الصوت غير متاح", "الصوت غير جاهز"],
  },
};

/** D-012: no screen repeats the removed per-record sentence, in any language. */
async function expectNoRecordGap(page: Page): Promise<void> {
  await expect(page.getByTestId("audio-gap")).toHaveCount(0);
  for (const fragment of ["สำหรับดุอาบทนี้", "for this du'a", "لهذا الدعاء"]) {
    await expect(page.getByText(fragment)).toHaveCount(0);
  }
}

async function open(page: Page, path: string, lang: Lang = "th"): Promise<void> {
  await seedPrefs(page, lang);
  await page.goto(path);
  await waitForHydrated(page);
}

async function expectNoPlayControl(page: Page): Promise<void> {
  await expect(page.getByTestId("audio-button")).toHaveCount(0);
  await expect(page.getByTestId("dua-quick-play")).toHaveCount(0);
  await expect(page.getByTestId("audio-unavailable")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /ฟังเสียง|หยุดเสียง|Play audio|Pause audio|تشغيل الصوت|إيقاف مؤقت/ }),
  ).toHaveCount(0);
  await expect(page.locator("audio[controls]")).toHaveCount(0);
}

async function expectStaticText(node: Locator, expected: string): Promise<void> {
  await expect(node).toBeVisible();
  await expect(node).toContainText(expected);
  expect(await node.getAttribute("role")).toBeNull();
  expect(await node.getAttribute("aria-live")).toBeNull();
  expect(await node.getAttribute("tabindex")).toBeNull();
  // No ancestor may turn the static note into a live region or an alert either.
  expect(await node.evaluate((element) => element.closest("[aria-live], [role='alert']") !== null)).toBe(false);
  expect(await node.locator("button").count()).toBe(0);
  expect(await node.locator("svg").count()).toBe(0);
  await expect(node).not.toHaveClass(/danger|destructive|error/);

  // Not dismissible: activating the text does not remove it. `dispatchEvent` avoids actionability
  // waits when a sticky bar overlaps the element; the contract is that no handler exists at all.
  await node.dispatchEvent("click");
  await expect(node).toBeVisible();
}

test.describe("D-010 no-audio v1 state", () => {
  test("D010-NO-PLAY — Guide S-3, Du'a S-6/S-6b and Places S-13 render no play/pause control", async ({ page }) => {
    for (const path of ["/guide/?step=1", "/dua/", "/dua/dua-talbiyah/", "/places/place-safa/"]) {
      await open(page, path);
      await expectNoPlayControl(page);
    }
  });

  test("D010-COPY-TH — one static limitation notice per screen, no per-record gap, in Thai", async ({ page }) => {
    await open(page, "/guide/?step=1");
    await expectStaticText(page.getByTestId("audio-limitation"), COPY.th.limitation);
    await expect(page.getByTestId("audio-limitation")).toHaveCount(1);
    await expectNoRecordGap(page);
    for (const transient of COPY.th.transient) await expect(page.getByText(transient)).toHaveCount(0);

    await open(page, "/dua/");
    await expectStaticText(page.getByTestId("audio-limitation"), COPY.th.limitation);
    await expect(page.getByTestId("audio-limitation")).toHaveCount(1);
    await expectNoRecordGap(page);
    for (const transient of COPY.th.transient) await expect(page.getByText(transient)).toHaveCount(0);

    for (const path of ["/dua/dua-talbiyah/", "/places/place-safa/"]) {
      await open(page, path);
      await expectNoRecordGap(page);
      for (const transient of COPY.th.transient) await expect(page.getByText(transient)).toHaveCount(0);
    }
  });

  test("D010-COPY-EN — the same states render the normative English copy and no transient copy", async ({ page }) => {
    await open(page, "/guide/?step=1", "en");
    await expectStaticText(page.getByTestId("audio-limitation"), COPY.en.limitation);
    await expectNoRecordGap(page);
    for (const transient of COPY.en.transient) await expect(page.getByText(transient)).toHaveCount(0);

    await open(page, "/dua/", "en");
    await expectStaticText(page.getByTestId("audio-limitation"), COPY.en.limitation);
    await expectNoRecordGap(page);

    for (const path of ["/dua/dua-talbiyah/", "/places/place-safa/"]) {
      await open(page, path, "en");
      await expectNoRecordGap(page);
      for (const transient of COPY.en.transient) await expect(page.getByText(transient)).toHaveCount(0);
    }
  });

  test("D010-COPY-AR — the same states render the normative Arabic copy and no transient copy", async ({ page }) => {
    await open(page, "/guide/?step=1", "ar");
    await expectStaticText(page.getByTestId("audio-limitation"), COPY.ar.limitation);
    await expectNoRecordGap(page);
    for (const transient of COPY.ar.transient) await expect(page.getByText(transient)).toHaveCount(0);

    await open(page, "/dua/", "ar");
    await expectStaticText(page.getByTestId("audio-limitation"), COPY.ar.limitation);
    await expectNoRecordGap(page);

    for (const path of ["/dua/dua-talbiyah/", "/places/place-safa/"]) {
      await open(page, path, "ar");
      await expectNoRecordGap(page);
      for (const transient of COPY.ar.transient) await expect(page.getByText(transient)).toHaveCount(0);
    }
  });

  test("D010-PREP-TRUTH — no screen renders prep.missing.audio / prep.section.audio or claims audio is cached", async ({
    page,
  }) => {
    const AUDIO_PACK_COPY = ["ไฟล์เสียง", "Audio files", "الملفات الصوتية"];
    const paths = ["/", "/settings/", "/more/", "/guide/?step=1", "/dua/", "/places/place-safa/"];

    for (const path of paths) {
      await open(page, path);
      const body = await page.locator("body").innerText();
      for (const copy of AUDIO_PACK_COPY) expect(body, `${path} rendered ${copy}`).not.toContain(copy);
    }

    await open(page, "/");
    const strip = page.getByTestId("offline-strip");
    await expect(strip).toBeVisible();
    expect(await strip.innerText()).not.toMatch(/เสียง|audio|صوت/i);

    await open(page, "/settings/");
    const offlineSection = page.locator('section[aria-labelledby="settings-offline"]');
    await expect(offlineSection).toBeVisible();
    expect(await offlineSection.innerText()).not.toMatch(/เสียง|audio|صوت/i);
  });

  test("D010-OFFLINE-LINKS — every reachable /more/offline* link resolves to a built page", async ({ page }) => {
    const screens = ["/", "/settings/", "/more/", "/guide/", "/dua/", "/places/", "/qa/", "/learn/", "/rules/"];
    const hrefs = new Set<string>();

    for (const path of screens) {
      await open(page, path);
      const anchors = await page.locator("a[href]").evaluateAll((elements) =>
        elements.map((element) => (element as HTMLAnchorElement).href),
      );
      for (const href of anchors) {
        const url = new URL(href);
        if (url.origin === new URL(page.url()).origin && url.pathname.startsWith("/more/offline")) {
          hrefs.add(`${url.pathname}${url.search}`);
        }
      }
    }

    // Every reachable offline link must resolve to a built page (static server: 404 for a miss).
    for (const href of hrefs) {
      const response = await page.request.get(href);
      expect(response.status(), `${href} is linked but unbuilt`).toBeLessThan(400);
    }

    // T-040/T-042 BUILT both routes, so a link to them is correct now (Home strip, Settings row,
    // S-16 CTA, S-2 rows). The route-level guard above is the live contract: an offline link must
    // resolve, and the unit suite (tests/home.test.tsx, tests/settings.test.tsx) pins the exact
    // destinations. This row keeps only the page-level assertions it can still prove.
  });

  test("D010-DATA — every record has a not-sourced row, no clip row and no media file ships", () => {
    const credits = readFileSync(resolve(process.cwd(), "public", "audio", "CREDITS.md"), "utf8");
    const section = credits.split("## Not sourced")[1]?.split("## Licensing note")[0] ?? "";
    const rows = section.split("\n").filter((line) => line.startsWith("| `dua-"));
    expect(credits).not.toMatch(/\.mp3/i);

    const manifest = JSON.parse(readFileSync(resolve(process.cwd(), "data", "audio-manifest.json"), "utf8")) as {
      items: unknown[];
    };
    expect(manifest.items).toEqual([]);

    const duas = JSON.parse(readFileSync(resolve(process.cwd(), "data", "duas.json"), "utf8")) as {
      items: { id: string; audioRef: string | null }[];
    };
    // T-037 expanded the library beyond the 10 records the D-010 census covered: the invariant that
    // survives is "every shipped record is accounted for in CREDITS", not a fixed count.
    expect(duas.items.length).toBeGreaterThanOrEqual(10);
    expect(rows).toHaveLength(duas.items.length);
    for (const dua of duas.items) expect(dua.audioRef, `${dua.id} audioRef`).toBeNull();

    const media = readdirSync(resolve(process.cwd(), "public", "audio")).filter((name) => {
      const full = join(resolve(process.cwd(), "public", "audio"), name);
      return statSync(full).isFile() && /\.(mp3|wav|ogg|m4a|aac)$/i.test(name);
    });
    expect(media).toEqual([]);

    // The built export is the test subject: no media file may reach `out/audio/` either.
    const outAudio = resolve(process.cwd(), "out", "audio");
    if (existsSync(outAudio)) {
      expect(readdirSync(outAudio).filter((name) => /\.(mp3|wav|ogg|m4a|aac)$/i.test(name))).toEqual([]);
    }
  });
});
