import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { seedPrefs, waitForHydrated, type Lang } from "./support/helpers";

/** D-010 guards for the audio-absent build. */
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

async function expectNoAudioNotice(page: Page): Promise<void> {
  await expect(page.getByTestId("audio-limitation")).toHaveCount(0);
  await expect(page.getByTestId("audio-gap")).toHaveCount(0);
}

test.describe("audio notice omission", () => {
  test("Guide, Du'a library, detail and Places show no audio notices or controls", async ({ page }) => {
    for (const path of ["/guide/?step=1", "/dua/", "/dua/dua-talbiyah/", "/places/place-safa/"]) {
      await open(page, path);
      await expectNoPlayControl(page);
      await expectNoAudioNotice(page);
    }
  });

  test("no obsolete notice copy appears in Thai, English, or Arabic", async ({ page }) => {
    const obsolete = [
      "เวอร์ชันนี้ยังไม่มีเสียงอ่านที่บันทึกไว้",
      "This version does not include recorded recitation",
      "لا يتضمّن هذا الإصدار تسجيلات صوتية",
    ];
    for (const lang of ["th", "en", "ar"] as const) {
      await open(page, "/guide/?step=1", lang);
      const body = await page.locator("body").innerText();
      for (const phrase of obsolete) expect(body).not.toContain(phrase);
    }
  });

  test("offline preparation screens do not claim audio is cached", async ({ page }) => {
    const audioPackCopy = ["ไฟล์เสียง", "Audio files", "الملفات الصوتية"];
    const paths = ["/", "/settings/", "/more/", "/guide/?step=1", "/dua/", "/places/place-safa/"];
    for (const path of paths) {
      await open(page, path);
      const body = await page.locator("body").innerText();
      for (const copy of audioPackCopy) expect(body, `${path} rendered ${copy}`).not.toContain(copy);
    }
    await open(page, "/");
    await expect(page.getByTestId("offline-strip")).toBeVisible();
    expect(await page.getByTestId("offline-strip").innerText()).not.toMatch(/เสียง|audio|صوت/i);
    await open(page, "/settings/");
    const offlineSection = page.locator('section[aria-labelledby="settings-offline"]');
    await expect(offlineSection).toBeVisible();
    expect(await offlineSection.innerText()).not.toMatch(/เสียง|audio|صوت/i);
  });

  test("every reachable /more/offline link resolves to a built page", async ({ page }) => {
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
    for (const href of hrefs) {
      const response = await page.request.get(href);
      expect(response.status(), `${href} is linked but unbuilt`).toBeLessThan(400);
    }
  });

  test("every du'a has no clip and no media file ships", () => {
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
    expect(duas.items.length).toBeGreaterThanOrEqual(10);
    expect(rows).toHaveLength(duas.items.length);
    for (const dua of duas.items) expect(dua.audioRef, `${dua.id} audioRef`).toBeNull();
    const audioDir = resolve(process.cwd(), "public", "audio");
    const media = readdirSync(audioDir).filter((name) => {
      const full = join(audioDir, name);
      return statSync(full).isFile() && /\.(mp3|wav|ogg|m4a|aac)$/i.test(name);
    });
    expect(media).toEqual([]);
    const outAudio = resolve(process.cwd(), "out", "audio");
    if (existsSync(outAudio)) {
      expect(readdirSync(outAudio).filter((name) => /\.(mp3|wav|ogg|m4a|aac)$/i.test(name))).toEqual([]);
    }
  });
});
