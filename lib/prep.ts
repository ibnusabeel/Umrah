/**
 * Prepare-for-offline walk (T-042; ARCH §Data flow 4; DATA-MODEL §8.4; DESIGN S-2/S-23/S-16).
 *
 * Truth rules this module implements:
 *   - "Ready" is proven per id with `caches.match`, never a visited flag (debate-4 C-1).
 *   - Workbox stores precache entries under a revisioned URL, so every probe uses
 *     `ignoreSearch: true`; `/qa/?cat=x` must also resolve to `/qa/`.
 *   - A section is ✓ only when EVERY counted id in it matched.
 *   - `prep.done` requires every counted id AND every `/data/*.json` artifact.
 *   - Network loss pauses the walk and keeps completed counts (resumable: a re-run probes first
 *     and skips ids already in the cache).
 *   - **No audio in v1 (D-010):** the manifest contains no `.mp3` and this module has no audio
 *     branch, count, or copy.
 *
 * The walk is pure against an injected `PrepEnv` so WC-3 truth is unit-testable without a browser.
 */
import {
  PREP_COUNTS,
  PREP_MANIFEST,
  PREP_SECTIONS,
  PREP_TOTAL,
  type PrepEntry,
  type PrepSection,
} from "./prep-manifest.generated";

export { PREP_COUNTS, PREP_MANIFEST, PREP_SECTIONS, PREP_TOTAL };
export type { PrepEntry, PrepSection };

export type PrepEnv = {
  /** `serviceWorker` + `caches` exist. */
  supported: boolean;
  /** Resolves when a SW is active. */
  ready: () => Promise<void>;
  /** Fetch a URL so the SW/precache path is exercised. */
  fetch: (url: string) => Promise<unknown>;
  /** True when the URL is present in Cache Storage (search ignored). */
  match: (url: string) => Promise<boolean>;
  online: () => boolean;
};

export type SectionResult = {
  section: PrepSection;
  total: number;
  matched: number;
  missing: number;
  status: "ready" | "partial" | "pending" | "error";
};

export type PrepProgress = {
  done: number;
  total: number;
  section: PrepSection;
  sectionDone: number;
  sectionTotal: number;
};

export type PrepMissingCounts = {
  dua: number;
  places: number;
  lessons: number;
  routes: number;
  audio: number;
};

export type PrepResult = {
  ok: boolean;
  reason?: "unsupported" | "network";
  done: number;
  total: number;
  sections: SectionResult[];
  missing: PrepMissingCounts;
  doneAt: string | null;
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** How long the walk waits for an activated worker before reporting `prep.error.sw`. */
const SERVICE_WORKER_READY_TIMEOUT_MS = 10_000;

/** Count a section's missing ids into the bounded storage shape (DATA-MODEL §8.4). */
function missingCounts(sections: SectionResult[]): PrepMissingCounts {
  const counts: PrepMissingCounts = { dua: 0, places: 0, lessons: 0, routes: 0, audio: 0 };
  for (const result of sections) {
    if (result.section === "dua") counts.dua += result.missing;
    else if (result.section === "places") counts.places += result.missing;
    else if (result.section === "lessons") counts.lessons += result.missing;
    else counts.routes += result.missing;
  }
  // D-010: v1 never caches audio, so the audio count is structurally always 0.
  counts.audio = 0;
  return counts;
}

async function verify(env: PrepEnv, url: string, attempts = 6, delayMs = 250): Promise<boolean> {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      if (await env.match(url)) return true;
    } catch {
      // A probe error is "pending", not "absent"; retry within the bounded budget.
    }
    if (attempt < attempts - 1) await sleep(delayMs);
  }
  return false;
}

export type RunPrepOptions = {
  env?: PrepEnv;
  onProgress?: (progress: PrepProgress) => void;
  onSection?: (result: SectionResult) => void;
  signal?: AbortSignal;
};

const sectionTotalOf = (section: PrepSection) =>
  PREP_MANIFEST.filter((entry) => entry.section === section && entry.counted).length;

const unsupportedResult = (total: number): PrepResult => ({
  ok: false,
  reason: "unsupported",
  done: 0,
  total,
  sections: PREP_SECTIONS.map((section) => ({
    section,
    total: sectionTotalOf(section),
    matched: 0,
    missing: sectionTotalOf(section),
    status: "error" as const,
  })),
  missing: { dua: 0, places: 0, lessons: 0, routes: 0, audio: 0 },
  doneAt: null,
});

/**
 * Walk the manifest in section order. Returns a result the caller persists; it never throws for
 * network/unsupported/quota conditions (those are states, not crashes).
 */
export async function runPrepWalk(options: RunPrepOptions = {}): Promise<PrepResult> {
  const env = options.env ?? createBrowserPrepEnv();
  const counted = PREP_MANIFEST.filter((entry) => entry.counted);
  const total = counted.length;

  if (!env.supported) return unsupportedResult(total);

  try {
    await env.ready();
  } catch {
    return unsupportedResult(total);
  }

  const sections: SectionResult[] = [];
  let done = 0;
  let networkLost = false;
  let aborted = false;

  for (const section of PREP_SECTIONS) {
    if (networkLost || aborted) break;
    const entries = PREP_MANIFEST.filter((entry) => entry.section === section);
    const sectionTotal = entries.filter((entry) => entry.counted).length;
    let sectionMatched = 0;

    for (const entry of entries) {
      if (options.signal?.aborted) {
        aborted = true;
        break;
      }
      // Resume: an id already in the cache is proven without a fetch.
      let matched = await verify(env, entry.url, 1);
      if (!matched) {
        if (!env.online()) {
          networkLost = true;
          break;
        }
        try {
          await env.fetch(entry.url);
        } catch {
          networkLost = true;
          break;
        }
        matched = await verify(env, entry.url);
      }
      if (matched && entry.counted) {
        done += 1;
        sectionMatched += 1;
      }
      if (entry.counted) {
        options.onProgress?.({ done, total, section, sectionDone: sectionMatched, sectionTotal });
      }
    }

    const sectionMissing = sectionTotal - sectionMatched;
    const result: SectionResult = {
      section,
      total: sectionTotal,
      matched: sectionMatched,
      missing: sectionMissing,
      status: sectionMissing === 0 ? "ready" : "partial",
    };
    sections.push(result);
    options.onSection?.(result);
    if (networkLost) break;
  }

  // Sections not reached are reported as partial so S-2 never claims them ready.
  for (const section of PREP_SECTIONS) {
    if (sections.some((result) => result.section === section)) continue;
    const sectionTotal = sectionTotalOf(section);
    sections.push({ section, total: sectionTotal, matched: 0, missing: sectionTotal, status: "partial" });
  }

  // `/data` artifacts are verified but not part of the S-23 denominator (DESIGN S-23).
  let assetsOk = true;
  if (!networkLost && !aborted) {
    for (const entry of PREP_MANIFEST.filter((item) => item.kind === "data")) {
      if (await verify(env, entry.url, 2)) continue;
      if (!env.online()) {
        networkLost = true;
        break;
      }
      try {
        await env.fetch(entry.url);
        if (await verify(env, entry.url)) continue;
      } catch {
        networkLost = true;
        break;
      }
      assetsOk = false;
    }
  }

  const allSectionsReady = sections.every((result) => result.status === "ready");
  const ok = !networkLost && !aborted && allSectionsReady && assetsOk;
  const reason = networkLost ? ("network" as const) : undefined;

  return {
    ok,
    ...(reason ? { reason } : {}),
    done,
    total,
    sections,
    missing: missingCounts(sections),
    doneAt: ok ? new Date().toISOString() : null,
  };
}

/** Browser implementation. Kept separate so the walk itself is pure and testable. */
export function createBrowserPrepEnv(): PrepEnv {
  const supported =
    typeof navigator !== "undefined" &&
    "serviceWorker" in navigator &&
    typeof caches !== "undefined" &&
    typeof fetch === "function";
  return {
    supported,
    ready: async () => {
      if (!supported) throw new Error("service worker unsupported");
      // `navigator.serviceWorker.ready` never settles when no worker ever activates (a blocked or
      // failing registration), which would leave S-23's non-dismissible modal open forever. Bound
      // it: a worker that has not activated in 10 s is reported as unsupported, and S-2 shows
      // `prep.error.sw` with the online app still usable (D-010 keeps that copy honest).
      await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("service worker did not activate")), SERVICE_WORKER_READY_TIMEOUT_MS),
        ),
      ]);
    },
    fetch: (url) => fetch(url, { cache: "reload" }),
    match: async (url) => Boolean(await caches.match(url, { ignoreSearch: true })),
    online: () => (typeof navigator === "undefined" ? true : navigator.onLine !== false),
  };
}

// ---------------------------------------------------------------------------------------------
// S-16 live probe (bounded; never a false negative — DATA-MODEL §8.4 / debate-5 C-3)
// ---------------------------------------------------------------------------------------------
export type ProbeOutcome = "matched" | "absent" | "pending";

export type ManifestProbe = {
  outcome: "ready" | "partial" | "checking";
  matched: number;
  absent: number;
  pending: number;
  missing: PrepMissingCounts;
  /** Section-level counts derived from proven absences only. */
  sections: SectionResult[];
};

/**
 * Probe the whole manifest on mount. Each URL is raced against a per-URL timeout and the number of
 * concurrent probes is capped; a timeout/error is `pending` (advisory), never `absent`. Only a
 * probe that completed and found nothing may downgrade the screen to partial.
 */
export async function probeManifest(
  options: { env?: PrepEnv; perUrlTimeoutMs?: number; concurrency?: number } = {},
): Promise<ManifestProbe> {
  const env = options.env ?? createBrowserPrepEnv();
  const perUrlTimeoutMs = options.perUrlTimeoutMs ?? 1200;
  const concurrency = Math.max(1, options.concurrency ?? 4);

  if (!env.supported) {
    return {
      outcome: "partial",
      matched: 0,
      absent: PREP_MANIFEST.length,
      pending: 0,
      missing: { dua: 0, places: 0, lessons: 0, routes: 0, audio: 0 },
      sections: [],
    };
  }

  const outcomes = new Map<string, ProbeOutcome>();
  let cursor = 0;

  const probeOne = async (url: string): Promise<ProbeOutcome> => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        env.match(url).then((found): ProbeOutcome => (found ? "matched" : "absent")),
        new Promise<ProbeOutcome>((resolve) => {
          timer = setTimeout(() => resolve("pending"), perUrlTimeoutMs);
        }),
      ]);
    } catch {
      return "pending";
    } finally {
      if (timer) clearTimeout(timer);
    }
  };

  const worker = async () => {
    for (;;) {
      const index = cursor;
      cursor += 1;
      if (index >= PREP_MANIFEST.length) return;
      const entry = PREP_MANIFEST[index];
      outcomes.set(entry.url, await probeOne(entry.url));
    }
  };

  await Promise.all(Array.from({ length: concurrency }, () => worker()));

  let matched = 0;
  let absent = 0;
  let pending = 0;
  const sections: SectionResult[] = PREP_SECTIONS.map((section) => {
    const counted = PREP_MANIFEST.filter((entry) => entry.section === section && entry.counted);
    const sectionAbsent = counted.filter((entry) => outcomes.get(entry.url) === "absent").length;
    const sectionMatched = counted.filter((entry) => outcomes.get(entry.url) === "matched").length;
    return {
      section,
      total: counted.length,
      matched: sectionMatched,
      missing: sectionAbsent,
      status: sectionAbsent === 0 ? "ready" : "partial",
    };
  });

  for (const entry of PREP_MANIFEST) {
    const outcome = outcomes.get(entry.url);
    if (outcome === "matched") matched += 1;
    else if (outcome === "absent") absent += 1;
    else pending += 1;
  }

  const missing = missingCounts(sections);
  const outcome = absent > 0 ? "partial" : pending > 0 ? "checking" : "ready";
  return { outcome, matched, absent, pending, missing, sections };
}
