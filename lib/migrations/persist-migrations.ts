/**
 * Persisted-state migration policy — DATA-MODEL.md §7.2.
 *
 * The payload shape is OWNED BY ZUSTAND `persist` (it wraps state as `{ state, version }`), so the
 * migration entry points are `persist`'s `migrate` and `merge` options; this module holds the pure
 * functions they call. The @ducanh2912 README's generic `ub.*` chain is superseded by the actual
 * zustand-v5 shape; see REVIEWS/dev-wave0.md.
 *
 * Policy (asymmetric by key):
 *   progress → salvage-first: never silently drop a count. Read tawaf/sai/stepsDone field by field,
 *              clamp 0..7, drop unknown step ids, keep known ones.
 *   prefs    → sacrificial: any parse/migration error drops the key and re-derives defaults.
 *   prep     → sacrificial per field: valid fields survive, corrupt ones fall back to defaults;
 *              a stored "ready" is still never trusted for display until S-16 re-probes the cache.
 */
import { STEP_ID } from "@/lib/schema-primitives";
import rawDuas from "@/data/duas.json";
import { manualPages } from "@/lib/doa-book-manual";
import { duas as mustajabLibraryDuas } from "@/lib/doa-mustajab-library";

const clampCounter = (value: unknown): number => {
  if (typeof value !== "number" || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(7, Math.trunc(value)));
};

const knownStepIds = new Set<string>(STEP_ID);

export type PersistedProgress = { tawaf: number; sai: number; stepsDone: string[]; hydratedAt: number | null };

/** Progress salvage — used by the progress store's `merge`. Never throws. */
export function salvageProgress(persisted: unknown): Partial<PersistedProgress> {
  if (!persisted || typeof persisted !== "object") return {};
  const raw = persisted as Record<string, unknown>;
  const saved = raw.stepsDone ?? raw.steps; // tolerate the legacy field name
  const stepsDone = Array.isArray(saved)
    ? saved
        .map((s) => (typeof s === "string" ? Number.parseInt(s.replace("step-", ""), 10) : Number(s)))
        .filter((n) => Number.isFinite(n) && knownStepIds.has(`step-${n}`) && n >= 1 && n <= 8)
        .filter((n, i, all) => all.indexOf(n) === i)
        .sort((a, b) => a - b)
        .map((n) => "step-" + n)
    : [];
  return {
    tawaf: clampCounter(raw.tawaf),
    sai: clampCounter(raw.sai),
    stepsDone,
    hydratedAt: typeof raw.hydratedAt === "number" ? raw.hydratedAt : null,
  };
}

/** Prefs are sacrificial: only accept values that are members of the enums, else defaults. */
export function salvagePrefs(persisted: unknown): Partial<{ lang: "th" | "en" | "ar"; theme: "system" | "light" | "dark" }> {
  if (!persisted || typeof persisted !== "object") return {};
  const raw = persisted as Record<string, unknown>;
  const out: Partial<{ lang: "th" | "en" | "ar"; theme: "system" | "light" | "dark" }> = {};
  if (raw.lang === "th" || raw.lang === "en" || raw.lang === "ar") out.lang = raw.lang;
  if (raw.theme === "system" || raw.theme === "light" || raw.theme === "dark") out.theme = raw.theme;
  return out;
}

/** Prep is sacrificial per field: invalid pieces fall back, valid ones survive (DATA-MODEL §8.4). */
export type PersistedPrep = {
  status?: "none" | "partial" | "ready";
  doneAt?: string | null;
  missing?: { dua: number; places: number; lessons: number; routes: number; audio: number };
};

const prepCount = (value: unknown): number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.trunc(value) : 0;

export function salvagePrep(persisted: unknown): PersistedPrep {
  if (!persisted || typeof persisted !== "object") return {};
  const raw = persisted as Record<string, unknown>;
  const out: PersistedPrep = {};
  if (raw.status === "none" || raw.status === "partial" || raw.status === "ready") out.status = raw.status;
  // B-014: a doneAt that Date.parse cannot read would render Invalid Date in S-16. Accept only
  // null (never finished) or a parseable string; anything else falls back to the default.
  if (raw.doneAt === null) out.doneAt = null;
  else if (typeof raw.doneAt === "string" && Number.isFinite(Date.parse(raw.doneAt))) out.doneAt = raw.doneAt;
  if (raw.missing && typeof raw.missing === "object") {
    const missing = raw.missing as Record<string, unknown>;
    out.missing = {
      dua: prepCount(missing.dua),
      places: prepCount(missing.places),
      lessons: prepCount(missing.lessons),
      routes: prepCount(missing.routes),
      audio: prepCount(missing.audio),
    };
  }
  return out;
}

export type PersistedNotes = { notes: { id: string; createdAt: string; updatedAt: string; text: string }[] };

const NOTE_ID = /^note-[a-z0-9]+(-[a-z0-9]+)*$/;

/**
 * Notes salvage — a note is the user's own words, so keep every entry whose text survives and
 * repair the rest: a missing/bad id gets a fresh one, an unreadable timestamp falls back to the
 * other one (or now), the text is clamped to NOTE_MAX_LENGTH. Never throws.
 */
export function salvageNotes(persisted: unknown): Partial<PersistedNotes> {
  if (!persisted || typeof persisted !== "object") return {};
  const raw = persisted as Record<string, unknown>;
  if (!Array.isArray(raw.notes)) return {};
  const nowIso = new Date().toISOString();
  const seen = new Set<string>();
  const notes: PersistedNotes["notes"] = [];
  for (const entry of raw.notes) {
    if (!entry || typeof entry !== "object") continue;
    const n = entry as Record<string, unknown>;
    const text = typeof n.text === "string" ? n.text.trim().slice(0, 2000) : "";
    if (!text) continue;
    const stamp = (v: unknown): string | null => (typeof v === "string" && Number.isFinite(Date.parse(v)) ? v : null);
    let id = typeof n.id === "string" && NOTE_ID.test(n.id) ? n.id : "";
    if (!id || seen.has(id)) id = `note-salvaged-${notes.length}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    seen.add(id);
    notes.push({ id, createdAt: stamp(n.createdAt) ?? stamp(n.updatedAt) ?? nowIso, updatedAt: stamp(n.updatedAt) ?? stamp(n.createdAt) ?? nowIso, text });
  }
  return { notes };
}

const knownDuaIds = new Set<string>([
  ...rawDuas.items.map((item) => item.id),
  ...mustajabLibraryDuas.map((item) => item.id),
]);
const knownMustajabPages = new Set<number>(manualPages.map((item) => item.page));

export type PersistedBookmarks = {
  duaIds: string[];
  mustajabPages: number[];
};

/** Bookmarks salvage — preserves valid known du'a IDs and Mustajab page numbers, deduplicated. */
export function salvageBookmarks(persisted: unknown): Partial<PersistedBookmarks> {
  if (!persisted || typeof persisted !== "object") return {};
  const raw = persisted as Record<string, unknown>;
  const out: Partial<PersistedBookmarks> = {};

  if (Array.isArray(raw.duaIds)) {
    const seen = new Set<string>();
    const duaIds: string[] = [];
    for (const entry of raw.duaIds) {
      if (typeof entry === "string" && knownDuaIds.has(entry) && !seen.has(entry)) {
        seen.add(entry);
        duaIds.push(entry);
      }
    }
    out.duaIds = duaIds;
  }

  if (Array.isArray(raw.mustajabPages)) {
    const seen = new Set<number>();
    const pages: number[] = [];
    for (const entry of raw.mustajabPages) {
      const n = typeof entry === "number" ? entry : Number(entry);
      if (Number.isInteger(n) && knownMustajabPages.has(n) && !seen.has(n)) {
        seen.add(n);
        pages.push(n);
      }
    }
    out.mustajabPages = pages.sort((a, b) => a - b);
  }

  return out;
}

export type PersistedAdhkar = { date: string; done: { morning: string[]; evening: string[] } };

const ADHKAR_ID = /^adhkar-[a-z0-9-]+$/;
const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

/** Adhkar progress salvage — keeps only well-formed ids and a parseable local day, deduplicated. */
export function salvageAdhkar(persisted: unknown): Partial<PersistedAdhkar> {
  if (!persisted || typeof persisted !== "object") return {};
  const raw = persisted as Record<string, unknown>;
  const out: Partial<PersistedAdhkar> = {};
  if (typeof raw.date === "string" && DAY_KEY.test(raw.date) && Number.isFinite(Date.parse(raw.date))) {
    out.date = raw.date;
  }
  const done = raw.done && typeof raw.done === "object" ? (raw.done as Record<string, unknown>) : null;
  if (done) {
    const list = (value: unknown): string[] => {
      if (!Array.isArray(value)) return [];
      const seen = new Set<string>();
      for (const entry of value) {
        if (typeof entry === "string" && ADHKAR_ID.test(entry)) seen.add(entry);
      }
      return [...seen];
    };
    out.done = { morning: list(done.morning), evening: list(done.evening) };
  }
  return out;
}

export type PersistedModeSession = {
  startedAt: number | null;
  accumulatedMs: number;
  running: boolean;
  lapDurationsMs: number[];
  currentLapStartMs: number;
  steps: number;
  gpsDistanceM: number;
  lastIncrementAt: number | null;
};

export type PersistedCounterSession = {
  tawaf: PersistedModeSession;
  sai: PersistedModeSession;
  wakeLockEnabled: boolean;
  motionEnabled: boolean;
  gpsEnabled: boolean;
  gpsAutoCount: boolean;
  tapGuardEnabled: boolean;
};

const nonNegInt = (value: unknown): number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.trunc(value) : 0;

function salvageModeSession(raw: unknown): PersistedModeSession {
  const empty: PersistedModeSession = {
    startedAt: null,
    accumulatedMs: 0,
    running: false,
    lapDurationsMs: [],
    currentLapStartMs: 0,
    steps: 0,
    gpsDistanceM: 0,
    lastIncrementAt: null,
  };
  if (!raw || typeof raw !== "object") return empty;
  const s = raw as Record<string, unknown>;
  const startedAt = typeof s.startedAt === "number" && Number.isFinite(s.startedAt) && s.startedAt > 0 ? s.startedAt : null;
  const running = Boolean(s.running) && startedAt !== null;
  const lapDurationsMs = Array.isArray(s.lapDurationsMs)
    ? s.lapDurationsMs.filter((n): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0).slice(0, 7)
    : [];
  const lastIncrementAt =
    typeof s.lastIncrementAt === "number" && Number.isFinite(s.lastIncrementAt) && s.lastIncrementAt > 0
      ? s.lastIncrementAt
      : null;
  return {
    startedAt,
    accumulatedMs: nonNegInt(s.accumulatedMs),
    running,
    lapDurationsMs,
    currentLapStartMs: nonNegInt(s.currentLapStartMs),
    steps: nonNegInt(s.steps),
    gpsDistanceM: nonNegInt(s.gpsDistanceM),
    lastIncrementAt,
  };
}

/** Counter-session salvage — preserves timers, laps, steps, and assist toggles safely. */
export function salvageCounterSession(persisted: unknown): Partial<PersistedCounterSession> {
  if (!persisted || typeof persisted !== "object") return {};
  const raw = persisted as Record<string, unknown>;
  return {
    tawaf: salvageModeSession(raw.tawaf),
    sai: salvageModeSession(raw.sai),
    wakeLockEnabled: Boolean(raw.wakeLockEnabled),
    // Sensor listeners cannot survive a hard page reload without re-attaching; keep user preference
    // for Wake Lock, while requiring explicit sensor toggles if permissions were not granted yet.
    motionEnabled: Boolean(raw.motionEnabled),
    gpsEnabled: Boolean(raw.gpsEnabled),
    gpsAutoCount: Boolean(raw.gpsAutoCount),
    tapGuardEnabled: Boolean(raw.tapGuardEnabled),
  };
}


