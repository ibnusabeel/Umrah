#!/usr/bin/env node
/**
 * Prepare-for-offline manifest generator (T-042; ARCH §Data flow 4; DATA-MODEL AP-12).
 *
 * Emits:
 *   lib/prep-manifest.generated.ts       — the typed walk the app imports
 *   lib/prep-manifest.generated.urls.json — the same URLs for the SW-manifest generator
 *   public/data/*.json                    — the downloadable artifacts the walk probes
 *
 * The walk covers the 8 index routes, every du'a / place / lesson / quiz / result page, and the
 * eight `/data/*.json` artifacts. **No audio in v1 (D-010):** no audio pack, no audio row, no
 * audio count, and no `.mp3` URL is enumerated here.
 *
 * The generated module never hard-codes a route string: it calls `lib/routes.ts` (DATA-MODEL
 * "one URL producer"). The sidecar carries concrete URLs for the build scripts; a unit test
 * asserts those URLs equal the ones `lib/routes.ts` produces.
 */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(process.cwd());
const read = (name) => JSON.parse(readFileSync(join(root, "data", name), "utf8"));

function extractMustajabLibraryIds(pages) {
  const ARABIC_CONTINUATION_PAGES = new Set([25, 26, 39, 43, 55, 57, 61, 74, 81, 100, 104, 109, 111, 113]);
  const bodyPages = pages
    .filter((item) => item.page >= 20 && item.page <= 117)
    .sort((a, b) => a.page - b.page);

  let arabicCount = 0;
  for (const page of bodyPages) {
    const paragraphs = String(page.arabic ?? "")
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean);
    paragraphs.forEach((_, index) => {
      if (index === 0 && ARABIC_CONTINUATION_PAGES.has(page.page) && arabicCount > 0) return;
      arabicCount += 1;
    });
  }

  return Array.from({ length: arabicCount }, (_, index) => `dua-mustajab-${index + 1}`);
}

const duas = [
  ...read("duas.json").items.map((item) => item.id),
  ...extractMustajabLibraryIds(read("doa-mustajab-manual.json")),
];
const places = read("places.json").items.map((item) => item.id);
const lessons = read("lessons.json").items.map((item) => item.id);
const articles = read("articles.json").items.map((item) => item.id);

// Mirrors lib/routes.ts. `tests/prep-manifest.test.ts` asserts equality with the real helper.
const withSlash = (path) => (path.endsWith("/") ? path : `${path}/`);
const R = {
  home: "/",
  guide: "/guide/",
  counter: "/counter/",
  dua: "/dua/",
  qa: "/qa/",
  lessons: "/learn/",
  places: "/places/",
  rules: "/rules/",
  janazah: "/janazah/",
  adhkar: "/adhkar/",
  mustajab: "/dua/mustajab/",
  duaLibrary: (id) => withSlash(`/dua/${encodeURIComponent(id)}`),
  place: (id) => withSlash(`/places/${encodeURIComponent(id)}`),
  lesson: (id) => withSlash(`/learn/${encodeURIComponent(id)}`),
  quiz: (id) => `/learn/${encodeURIComponent(id)}/quiz/`,
  result: (id) => `/learn/${encodeURIComponent(id)}/result/`,
  article: (id) => withSlash(`/learn/article/${encodeURIComponent(id)}`),
  more: "/more/",
  settings: "/settings/",
  notes: "/notes/",
  offline: "/more/offline/",
  prepare: "/more/offline/prepare/",
  offlineFirstRun: "/more/offline-firstrun/",
  disclaimer: "/more/about/disclaimer/",
  serviceWorkerOfflineFallback: "/offline/",
};

const DATA_FILES = [
  "steps.json",
  "duas.json",
  "places.json",
  "lessons.json",
  "qa.json",
  "conditions.json",
  "terms.json",
  "audio-manifest.json",
  "janazah.json",
  "adhkar.json",
  "articles.json",
];

// lib/routes.ts exposes some sections as functions (guide/counter/qa) and some as strings.
const SECTION_EXPR = {
  home: "routes.home",
  guide: "routes.guide()",
  counter: "routes.counter()",
  dua: "routes.dua",
  qa: "routes.qa()",
  lessons: "routes.learn",
  places: "routes.places",
  rules: "routes.rules",
};

const SECTION_INDEX = [
  ["home", R.home],
  ["guide", R.guide],
  ["counter", R.counter],
  ["dua", R.dua],
  ["qa", R.qa],
  ["lessons", R.lessons],
  ["places", R.places],
  ["rules", R.rules],
];

const contentEntries = [
  ...duas.map((id) => ["dua", R.duaLibrary(id)]),
  ...places.map((id) => ["places", R.place(id)]),
  ...lessons.flatMap((id) => [
    ["lessons", R.lesson(id)],
    ["lessons", R.quiz(id)],
    ["lessons", R.result(id)],
  ]),
  ...articles.map((id) => ["lessons", R.article(id)]),
];

const dataEntries = DATA_FILES.map((file) => ["assets", `/data/${file}`]);

const allRoutes = [
  ...SECTION_INDEX.map(([, url]) => url),
  ...contentEntries.map(([, url]) => url),
  R.more,
  R.settings,
  // Personal notes: precached chrome route; its payload lives in localStorage (ub.notes.v1),
  // so it has no /data artifact and is not a prepare-walk section.
  R.notes,
  R.offline,
  R.prepare,
  R.offlineFirstRun,
  R.disclaimer,
  // S-25 lives under More, so it is chrome-adjacent: precached, but it is NOT a prepare-walk section
  // (the walk stays at the DESIGN's 8 content sections; its payload is the janazah.json artifact).
  R.janazah,
  // Morning/evening adhkar: a standalone practice screen, precached like janazah but not a
  // prepare-walk section (its payload is the adhkar.json artifact).
  R.adhkar,
  // S-6 companion (read-only transcription of the printed book): precached chrome route.
  R.mustajab,
  R.serviceWorkerOfflineFallback,
];

if (new Set(allRoutes).size !== allRoutes.length) throw new Error("gen-prep-manifest: duplicate route");
for (const url of allRoutes) {
  if (!url.startsWith("/") || url.startsWith("//") || /^https?:/i.test(url)) {
    throw new Error(`gen-prep-manifest: non-same-origin route ${url}`);
  }
}

// --- generated TypeScript -------------------------------------------------------------------
const list = (ids) => `[${ids.map((id) => JSON.stringify(id)).join(", ")}]`;

const ts = `// AUTO-GENERATED by scripts/gen-prep-manifest.mjs — do not edit by hand.
// Source: data/{duas,places,lessons}.json + lib/routes.ts. No audio in v1 (D-010).
import { routes } from "./routes";

export const PREP_DUA_IDS = ${list(duas)} as const;
export const PREP_PLACE_IDS = ${list(places)} as const;
export const PREP_LESSON_IDS = ${list(lessons)} as const;
export const PREP_ARTICLE_IDS = ${list(articles)} as const;

export type PrepSection = "home" | "guide" | "counter" | "dua" | "qa" | "lessons" | "places" | "rules" | "assets";
export type PrepEntry = {
  section: PrepSection;
  url: string;
  /** Counted in the S-23 denominator (DESIGN S-23: ids + 8 index routes; no audio). */
  counted: boolean;
  kind: "route" | "data";
};

/** The 8 prepare-walk sections in DESIGN S-2 order. */
export const PREP_SECTIONS: readonly PrepSection[] = ["home", "guide", "counter", "dua", "qa", "lessons", "places", "rules"];

export const PREP_MANIFEST: readonly PrepEntry[] = [
${SECTION_INDEX.map(([section]) => `  { section: "${section}", url: ${SECTION_EXPR[section]}, counted: true, kind: "route" },`).join("\n")}
${duas.map((id) => `  { section: "dua", url: routes.duaLibrary(${JSON.stringify(id)}), counted: true, kind: "route" },`).join("\n")}
${places.map((id) => `  { section: "places", url: routes.place(${JSON.stringify(id)}), counted: true, kind: "route" },`).join("\n")}
${lessons.map((id) => `  { section: "lessons", url: routes.lesson(${JSON.stringify(id)}), counted: true, kind: "route" },`).join("\n")}
${lessons.map((id) => `  { section: "lessons", url: routes.quiz(${JSON.stringify(id)}), counted: true, kind: "route" },`).join("\n")}
${lessons.map((id) => `  { section: "lessons", url: routes.result(${JSON.stringify(id)}), counted: true, kind: "route" },`).join("\n")}
${articles.map((id) => `  { section: "lessons", url: routes.article(${JSON.stringify(id)}), counted: true, kind: "route" },`).join("\n")}
${DATA_FILES.map((file) => `  { section: "assets", url: ${JSON.stringify("/data/" + file)}, counted: false, kind: "data" },`).join("\n")}
];

/** S-23 denominator: every content id + the 8 index routes. The /data artifacts are verified but not counted. */
export const PREP_TOTAL = PREP_MANIFEST.filter((entry) => entry.counted).length;

export const PREP_COUNTS = {
  duas: PREP_DUA_IDS.length,
  places: PREP_PLACE_IDS.length,
  lessons: PREP_LESSON_IDS.length,
  articles: PREP_ARTICLE_IDS.length,
} as const;

/** Every HTML route the service worker must precache (content + chrome + the S-17 fallback). */
export const SW_ROUTE_PATHS: readonly string[] = [
${allRoutes.map((url) => `  ${JSON.stringify(url)},`).join("\n")}
];
`;

writeFileSync(join(root, "lib", "prep-manifest.generated.ts"), ts);

const sidecar = {
  routes: allRoutes,
  data: dataEntries.map(([, url]) => url),
  counts: { duas: duas.length, places: places.length, lessons: lessons.length, articles: articles.length },
};
writeFileSync(join(root, "lib", "prep-manifest.generated.urls.json"), `${JSON.stringify(sidecar, null, 2)}\n`);

// `/data/*.json` must be served as real artifacts: the prepare walk fetches them to prove the SW
// stored the payload (ARCH §Data & persistence: import for correctness, fetch for proof).
mkdirSync(join(root, "public", "data"), { recursive: true });
for (const file of DATA_FILES) copyFileSync(join(root, "data", file), join(root, "public", "data", file));

console.log(
  `[prep] ${SECTION_INDEX.length} index routes + ${contentEntries.length} content pages + ${DATA_FILES.length} data artifacts ` +
    `(total ${sidecar.routes.length + dataEntries.length}); no audio (D-010)`,
);
