import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, type BrowserContext, type Page } from "@playwright/test";

/**
 * Shared E2E helpers — QA-owned (T-025).
 *
 * Rules encoded here:
 *   - Every E2E starts from a known client state unless the scenario is persistence/offline.
 *   - The app language is a client store, so tests seed `ub.prefs.v1` before the first script runs
 *     and wait for `hydrated` (DESIGN rev4 note 1). A scan that runs before hydration sees Thai.
 *   - Route/id lists are read from the same `/data` the app bundles, so a new content id cannot be
 *     silently skipped by the offline suite (WC-3 "fails if any id is skipped", T-060).
 */

export type Lang = "th" | "en" | "ar";
export type Theme = "system" | "light" | "dark";

const readJson = (file: string): unknown =>
  JSON.parse(readFileSync(resolve(process.cwd(), "data", file), "utf8")) as unknown;

type ItemsFile = { items: { id: string }[] };
type IdsFile = { items: { id: string }[] };

const duaIds: string[] = (readJson("duas.json") as ItemsFile).items.map((d) => d.id);
const placeIds: string[] = (readJson("places.json") as ItemsFile).items.map((p) => p.id);
const lessonIds: string[] = (readJson("lessons.json") as IdsFile).items.map((l) => l.id);
const audioIds: string[] = (readJson("audio-manifest.json") as ItemsFile).items.map((a) => a.id);

/** The 8 prepare-walk sections (DESIGN S-2; routes.prepSections). */
export const INDEX_ROUTES = [
  "/",
  "/guide/",
  "/counter/",
  "/dua/",
  "/qa/",
  "/learn/",
  "/places/",
  "/rules/",
] as const;

/** Chrome routes that are not prepare sections but must exist in the export. */
export const CHROME_ROUTES = [
  "/more/",
  "/more/offline/",
  "/more/offline/prepare/",
  "/more/offline-firstrun/",
  "/more/about/disclaimer/",
  "/settings/",
  "/offline/",
] as const;

/** `/data/*.json` artifacts the prepare-walk probes (DATA-MODEL §8.4, AP-12). */
export const DATA_URLS = [
  "/data/steps.json",
  "/data/duas.json",
  "/data/places.json",
  "/data/lessons.json",
  "/data/qa.json",
  "/data/conditions.json",
  "/data/terms.json",
  "/data/audio-manifest.json",
] as const;

export const DETAIL_ROUTES: readonly string[] = [
  ...duaIds.map((id) => `/dua/${id}/`),
  ...placeIds.map((id) => `/places/${id}/`),
  ...lessonIds.flatMap((id) => [`/learn/${id}/`, `/learn/${id}/quiz/`, `/learn/${id}/result/`]),
  ...Array.from({ length: 8 }, (_, i) => `/guide/?step=${i + 1}`),
];

/** Every route the WC-3 cold-start test must open. A skipped id fails the suite. */
export const ALL_CONTENT_ROUTES: readonly string[] = [...INDEX_ROUTES, ...CHROME_ROUTES, ...DETAIL_ROUTES];

export const AUDIO_URLS: readonly string[] = audioIds.map((id) => `/audio/${id}.mp3`);

export const DUA_IDS: readonly string[] = duaIds;
export const PLACE_IDS: readonly string[] = placeIds;
export const LESSON_IDS: readonly string[] = lessonIds;

/** 10 primary screens for the axe sweep (T-051 / TEST-PLAN §A11y). */
export const PRIMARY_SCREENS = [
  { id: "S-1", name: "Home", path: "/" },
  { id: "S-3", name: "Step guide", path: "/guide/" },
  { id: "S-4", name: "Counter (tawaf)", path: "/counter/" },
  { id: "S-6", name: "Du'a library", path: "/dua/" },
  { id: "S-6b", name: "Du'a detail", path: `/dua/${duaIds[0] ?? "dua-talbiyah"}/` },
  { id: "S-7", name: "Q&A", path: "/qa/" },
  { id: "S-8", name: "Lessons list", path: "/learn/" },
  { id: "S-9", name: "Lesson reader", path: `/learn/${lessonIds[0] ?? "lesson-ihram"}/` },
  { id: "S-12", name: "Places list", path: "/places/" },
  { id: "S-14", name: "Conditions", path: "/rules/" },
] as const;

/** Additional screens covered by the state/i18n scan (not Lighthouse-gated). */
export const EXTENDED_SCREENS = [
  { id: "S-5", name: "Counter (sa'i)", path: "/counter/?mode=sai" },
  { id: "S-10", name: "Quiz", path: `/learn/${lessonIds[0] ?? "lesson-ihram"}/quiz/` },
  { id: "S-11", name: "Quiz result", path: `/learn/${lessonIds[0] ?? "lesson-ihram"}/result/` },
  { id: "S-13", name: "Place detail (Safa)", path: "/places/place-safa/" },
  { id: "S-15", name: "Disclaimer", path: "/more/about/disclaimer/" },
  { id: "S-16", name: "Offline status", path: "/more/offline/" },
  { id: "S-17", name: "First-run offline", path: "/offline/" },
  { id: "S-19", name: "More / Settings", path: "/more/" },
] as const;

/**
 * Seed prefs before the first script so the app paints in the requested language.
 * First-document-only: `addInitScript` runs on every navigation, and re-seeding on reload would
 * overwrite exactly the persistence the test is trying to prove. `sessionStorage` survives a
 * reload in the same tab but is absent in a new tab, which is the correct behaviour for a seed.
 */
export async function seedPrefs(page: Page, lang: Lang = "th", theme: Theme = "system"): Promise<void> {
  await page.addInitScript(
    ({ lang: l, theme: t }) => {
      if (window.sessionStorage.getItem("__ub_seeded_prefs__") === "1") return;
      window.sessionStorage.setItem("__ub_seeded_prefs__", "1");
      window.localStorage.setItem("ub.prefs.v1", JSON.stringify({ state: { lang: l, theme: t }, version: 1 }));
      // Prevent the first-run install popup from overlaying interactive E2E assertions after 1.8s.
      window.localStorage.setItem("umrah-install-popup-dismissed-v1", "1");
    },
    { lang, theme },
  );
}

/** Seed the persisted progress envelope (WC-2 fixtures). First-document-only, as `seedPrefs`. */
export async function seedProgress(
  page: Page,
  value: { tawaf?: number; sai?: number; stepsDone?: string[]; hydratedAt?: number },
): Promise<void> {
  await page.addInitScript((state) => {
    if (window.sessionStorage.getItem("__ub_seeded_progress__") === "1") return;
    window.sessionStorage.setItem("__ub_seeded_progress__", "1");
    window.localStorage.setItem(
      "ub.progress.v1",
      JSON.stringify({
        state: {
          tawaf: state.tawaf ?? 0,
          sai: state.sai ?? 0,
          stepsDone: state.stepsDone ?? [],
          hydratedAt: state.hydratedAt ?? null,
        },
        version: 1,
      }),
    );
  }, value);
}

/** Clear localStorage/sessionStorage and every Cache Storage bucket for this origin. */
export async function resetClientState(page: Page): Promise<void> {
  await page.goto("/");
  await page.evaluate(async () => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    const keys = await caches.keys();
    await Promise.all(keys.map((key) => caches.delete(key)));
  });
}

/**
 * Wait until the shell has hydrated: the prefs store applied `data-theme` and the main landmark is
 * no longer `aria-busy="true"` (DESIGN rev4 note 1; S-24). Scans must not run before this.
 */
export async function waitForHydrated(page: Page): Promise<void> {
  // `page.waitForFunction` is serialized and evaluated as a string; WebKit enforces the app's CSP
  // (`script-src 'self' 'unsafe-inline'`, no `unsafe-eval`) and refuses it. Polling `page.evaluate`
  // (a DevTools-context evaluation) is CSP-safe and works on all three projects.
  await expect
    .poll(
      async () => {
        try {
          return await page.evaluate(() => {
            const root = document.documentElement;
            const main = document.querySelector("main");
            return root.dataset.theme !== undefined && (!main || main.getAttribute("aria-busy") !== "true");
          });
        } catch {
          return false;
        }
      },
      { timeout: 15_000, intervals: [50, 100, 250, 500] },
    )
    .toBe(true);
}

/** Install the CSP probe before any page script runs. */
export async function installCspProbe(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const store: string[] = [];
    Object.defineProperty(window, "__cspViolations", { value: store, writable: false });
    document.addEventListener("securitypolicyviolation", (event) => {
      const e = event as SecurityPolicyViolationEvent;
      store.push(`${e.violatedDirective} :: ${e.blockedURI} :: ${e.sourceFile}:${e.lineNumber}`);
    });
  });
}

export async function readCspViolations(page: Page): Promise<string[]> {
  return page.evaluate(() => (window as unknown as { __cspViolations?: string[] }).__cspViolations ?? []);
}

/** Echo the document language/direction for RTL assertions. */
export async function documentLocale(page: Page): Promise<{ lang: string; dir: string }> {
  return page.evaluate(() => ({
    lang: document.documentElement.lang,
    dir: document.documentElement.dir,
  }));
}

/**
 * Scan rendered text + accessible attributes for shipping-blocking leftovers (WC-5).
 * Deliberately scoped to the i18n namespaces so a du'a transliteration cannot false-positive.
 */
const RAW_KEY =
  /\b(?:action|app|badge|confirm|counter|disclaimer|dua|guide|home|lang|lesson|lessons|nav|place|places|prep|qa|quiz|settings|sys|term|theme)\.[a-zA-Z0-9]+(?:\.[a-zA-Z0-9]+)+\b/g;
const DRAFT = /__[A-Z][A-Z0-9_]*__/g;
const BRACE = /\{[a-zA-Z_][a-zA-Z0-9_]*\}/g;
const BANNED_ERRORS = ["Something went wrong", "เกิดข้อผิดพลาด", "حدث خطأ"];

export function findChromeDefects(text: string, lang: Lang): string[] {
  const hits: string[] = [];
  for (const match of text.matchAll(RAW_KEY)) hits.push(`raw key: ${match[0]}`);
  for (const match of text.matchAll(DRAFT)) hits.push(`draft sentinel: ${match[0]}`);
  for (const match of text.matchAll(BRACE)) hits.push(`unfilled placeholder: ${match[0]}`);
  for (const banned of BANNED_ERRORS) if (text.includes(banned)) hits.push(`banned error copy: ${banned}`);
  for (const token of ["undefined", "NaN", "null"]) {
    // Word-boundary only; transliterations and Arabic text do not contain these Latin tokens.
    if (new RegExp(`\\b${token}\\b`).test(text)) hits.push(`raw ${token}`);
  }
  if (lang === "ar") {
    for (const glyph of ["›", "‹", "←", "→"]) {
      if (text.includes(glyph)) hits.push(`banned AR arrow glyph: ${glyph}`);
    }
  }
  return hits;
}

/** A small set of English chrome strings that must never appear in a TH/AR UI. */
export const EN_CHROME_PROBES = [
  "Not started yet",
  "Start Umrah",
  "Your pocket Umrah guide",
  "Try again",
  "Not saved",
  "No questions match",
  "Offline ready",
  "Mark as done",
  "Back to step",
  "General guidance",
] as const;

export function findUntranslatedEnglish(text: string, lang: Lang): string[] {
  if (lang === "en") return [];
  return EN_CHROME_PROBES.filter((probe) => text.includes(probe)).map((probe) => `English chrome in ${lang}: ${probe}`);
}

/** Collect visible text plus the accessible strings that innerText does not include. */
export async function renderedStrings(page: Page): Promise<string> {
  return page.evaluate(() => {
    const parts: string[] = [document.body?.innerText ?? ""];
    for (const el of Array.from(document.querySelectorAll("[aria-label], [placeholder], [title], [alt]"))) {
      for (const attr of ["aria-label", "placeholder", "title", "alt"]) {
        const value = el.getAttribute(attr);
        if (value) parts.push(value);
      }
    }
    return parts.join("\n");
  });
}

/** Assert no `aria-live="assertive"` anywhere (DESIGN a11y rule). `role=alert` is checked separately. */
export async function assertiveLiveRegionCount(page: Page): Promise<number> {
  return page.locator('[aria-live="assertive"]').count();
}

/** Read the persisted progress envelope as the UI sees it. */
export async function readProgress(page: Page): Promise<{ tawaf: number; sai: number; stepsDone: string[] }> {
  return page.evaluate(() => {
    const raw = window.localStorage.getItem("ub.progress.v1");
    if (!raw) return { tawaf: 0, sai: 0, stepsDone: [] };
    const parsed = JSON.parse(raw) as { state?: { tawaf?: number; sai?: number; stepsDone?: string[] } };
    return {
      tawaf: parsed.state?.tawaf ?? 0,
      sai: parsed.state?.sai ?? 0,
      stepsDone: parsed.state?.stepsDone ?? [],
    };
  });
}

/** Launch options shared by the WC-3 fresh-browser-process tests. */
export type PersistentRun = { userDataDir: string };

export type OfflineHarness = {
  context: BrowserContext;
  page: Page;
};
