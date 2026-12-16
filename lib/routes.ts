/**
 * Central route helper (ARCH §Build & deploy plan 4, TASKS cross-cutting 5).
 * `trailingSlash: true` + static export means every internal link must end in "/".
 * Never write a literal path in a component — add it here so the trailing slash and the
 * route inventory stay in one place (the prepare-walk and the SW manifest read the same list).
 */
const withSlash = (path: string): string => (path.endsWith("/") ? path : `${path}/`);

export const routes = {
  home: "/",
  guide: (step?: number | "next") => (step === undefined ? "/guide/" : `/guide/?step=${step}`),
  counter: (mode?: "sai") => (mode === "sai" ? "/counter/?mode=sai" : "/counter/"),
  more: "/more/",
  offline: "/more/offline/",
  prepare: "/more/offline/prepare/",
  offlineFirstRun: "/more/offline-firstrun/",
  disclaimer: "/more/about/disclaimer/",
  settings: "/settings/",
  /** Personal notes — the pilgrim's own reminders; survives "reset all progress". */
  notes: "/notes/",
  qa: (params?: { cat?: string; q?: string }) => {
    const search = new URLSearchParams();
    if (params?.cat) search.set("cat", params.cat);
    if (params?.q) search.set("q", params.q);
    const qs = search.toString();
    return qs ? `/qa/?${qs}` : "/qa/";
  },
  learn: "/learn/",
  lesson: (id: string) => withSlash(`/learn/${encodeURIComponent(id)}`),
  quiz: (id: string) => `/learn/${encodeURIComponent(id)}/quiz/`,
  result: (id: string) => `/learn/${encodeURIComponent(id)}/result/`,
  /** Long-form reflective article — a static page, not part of the quiz flow. */
  article: (id: string) => withSlash(`/learn/article/${encodeURIComponent(id)}`),
  places: "/places/",
  place: (id: string) => withSlash(`/places/${encodeURIComponent(id)}`),
  rules: "/rules/",
  janazah: "/janazah/",
  /** Morning/evening adhkar — a daily practice, not a journey step. */
  adhkar: "/adhkar/",
  dua: "/dua/",
  /** Read-only OCR transcription of the printed Du'a Mustajab book (S-6 companion). */
  mustajab: "/dua/mustajab/",
  duaLibrary: (id: string, from?: number) =>
    from === undefined ? withSlash(`/dua/${encodeURIComponent(id)}`) : `/dua/${encodeURIComponent(id)}/?from=step:${from}`,
  // Service-worker-navigation fallback (S-17); also forced into the precache manifest by T-041.
  serviceWorkerOfflineFallback: "/offline/",
  /** The 8 content sections of the prepare-walk (DESIGN S-2 / A-14). Settings is chrome, not content. */
  prepSections: ["home", "guide", "counter", "dua", "qa", "lessons", "places", "rules"] as const,
} as const;

/** `/offline/` is the S-17 fallback route: it is precached, not one of the 8 prepare sections. */
export const OFFLINE_FALLBACK_ROUTE = "/offline/";
