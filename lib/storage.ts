/**
 * Safe localStorage wrapper (ARCH §Persistence, T-006).
 * Browsers throw on read/write/remove in private mode, with a full quota, or when the storage
 * is disabled by policy — and they can throw on `window.localStorage` *access* itself. Every
 * call is guarded; a failure surfaces through `onStorageFailure` (→ `storageFailed` → S-22
 * banner) and the in-memory Zustand state is kept, so counting never stops (WC-2).
 */
export const STORAGE_KEYS = {
  progress: "ub.progress.v1",
  prefs: "ub.prefs.v1",
  prep: "ub.prep.v1",
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

export type StorageName = "local" | "session";

type ChangeListener = (failed: boolean) => void;

let failures = 0;
/** Sticky corruption flag (B-003): a parse failure is only cleared by an explicit retry. */
let integrityFailed = false;
const listeners = new Set<ChangeListener>();

/** Subscribes to storage health changes. Returns an unsubscribe function. */
export function onStorageFailure(listener: ChangeListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function isStorageFailed(): boolean {
  return failures > 0 || integrityFailed;
}

/**
 * Reports an integrity failure detected ABOVE this wrapper (B-003): the persist layer parses the
 * stored JSON itself, so a corrupt payload must still reach the S-22 banner listeners. Sticky —
 * a later successful write must not hide the fact that the stored progress was lost.
 */
export function reportStorageFailure(): void {
  const was = isStorageFailed();
  integrityFailed = true;
  if (!was) listeners.forEach((fn) => fn(true));
}

function reportFailure(failed: boolean): void {
  const was = isStorageFailed();
  failures = failed ? failures + 1 : 0;
  const now = isStorageFailed();
  if (was !== now) listeners.forEach((fn) => fn(now));
}

function backing(name: StorageName): Storage | null {
  try {
    if (typeof window === "undefined") return null;
    return name === "session" ? window.sessionStorage : window.localStorage;
  } catch {
    return null;
  }
}

/** Raw read. Returns null when absent or unreadable. */
export function safeGetItem(key: string, name: StorageName = "local"): string | null {
  const store = backing(name);
  if (!store) {
    reportFailure(true);
    return null;
  }
  try {
    return store.getItem(key);
  } catch {
    reportFailure(true);
    return null;
  }
}

/** Raw write. Returns false (and reports) when the browser refused the write. */
export function safeSetItem(key: string, value: string, name: StorageName = "local"): boolean {
  const store = backing(name);
  if (!store) {
    reportFailure(true);
    return false;
  }
  try {
    store.setItem(key, value);
    reportFailure(false);
    return true;
  } catch {
    reportFailure(true);
    return false;
  }
}

export function safeRemoveItem(key: string, name: StorageName = "local"): boolean {
  const store = backing(name);
  if (!store) {
    reportFailure(true);
    return false;
  }
  try {
    store.removeItem(key);
    reportFailure(false);
    return true;
  } catch {
    reportFailure(true);
    return false;
  }
}

/**
 * Re-detect storage after the user dismissed S-22 and taps `sys.storage.retry`.
 * Returns true when a probe write+remove now succeeds.
 */
export function storageAvailable(): boolean {
  const probeKey = "__ub_probe__";
  if (!safeSetItem(probeKey, "1")) return false;
  const ok = safeGetItem(probeKey) === "1";
  safeRemoveItem(probeKey);
  if (ok && integrityFailed) {
    // Explicit retry clears a corrupt-payload warning; tell subscribers (counter chip, S-22).
    integrityFailed = false;
    const now = isStorageFailed();
    listeners.forEach((fn) => fn(now));
  }
  return ok;
}
