"use client";

/**
 * Service-worker client (T-043; ARCH §Data flow 6; debate-4 C-3; DESIGN S-18).
 *
 * The only module allowed to register the SW or post `SKIP_WAITING`.
 *
 * Safety rules:
 *   - `SKIP_WAITING` is posted ONLY when the current route is Home (`/`). Every other route
 *     returns `"deferred"`: the banner stays, `sys.update.deferred` explains, and the update is
 *     applied when the user returns Home. This is stricter than DESIGN S-18's "/counter or quiz"
 *     wording and is the ARCH rev2 ruling.
 *   - Reload happens only on Home, where no counter tap can be queued in memory (the queue lives
 *     in the Counter screen) and no quiz answer is mid-flight.
 *   - The banner is announced at most once per waiting SW per session: the waiting script is
 *     hashed and remembered in `sessionStorage`.
 */
import { Workbox } from "workbox-window";

export type SwEvent =
  | { type: "waiting"; hash: string }
  | { type: "controlling" }
  | { type: "error"; message: string };

const listeners = new Set<(event: SwEvent) => void>();
const SEEN_PREFIX = "ub.sw.seen.";
const APPLY_ON_HOME = "ub.sw.applyOnHome";
const RELOAD_ON_HOME = "ub.sw.reloadOnHome";

let workbox: Workbox | null = null;
let registration: ServiceWorkerRegistration | null = null;
let started = false;
let currentHash: string | null = null;

export function isHomeRoute(pathname: string): boolean {
  return pathname === "/" || pathname === "";
}

/** True on every route where applying an update must wait (everything except Home). */
export function shouldDefer(pathname: string): boolean {
  return !isHomeRoute(pathname);
}

function emit(event: SwEvent): void {
  listeners.forEach((listener) => listener(event));
}

export function subscribeSw(listener: (event: SwEvent) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function sessionGet(key: string): string | null {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function sessionSet(key: string, value: string): void {
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    // A refused session write only means the "once per session" guard is weaker; never fatal.
  }
}

function sessionRemove(key: string): void {
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    // ignore
  }
}

/** A stable per-build identity for the waiting script (FNV-1a over the served bytes). */
async function hashServedSw(): Promise<string> {
  try {
    const response = await fetch("/sw.js", { cache: "no-store" });
    const text = await response.text();
    let hash = 0x811c9dc5;
    for (let index = 0; index < text.length; index += 1) {
      hash ^= text.charCodeAt(index);
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
    return hash.toString(36);
  } catch {
    return "unknown";
  }
}

async function announceWaiting(): Promise<void> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
  const current = await navigator.serviceWorker.getRegistration();
  if (!current?.waiting) return;
  registration = current;

  const hash = await hashServedSw();
  currentHash = hash;
  if (sessionGet(`${SEEN_PREFIX}${hash}`) === "1") return;
  sessionSet(`${SEEN_PREFIX}${hash}`, "1");
  emit({ type: "waiting", hash });
}

/** Register the SW and wire the update events. Idempotent; safe to call from every mount. */
export function initServiceWorker(): void {
  if (started) return;
  if (typeof window === "undefined" || !("serviceWorker" in window.navigator)) return;
  started = true;

  try {
    workbox = new Workbox("/sw.js", { scope: "/" });
    workbox.addEventListener("waiting", () => {
      void announceWaiting();
    });
    workbox.addEventListener("controlling", () => {
      emit({ type: "controlling" });
    });
    void workbox
      .register()
      .then((registered) => {
        if (!registered) return;
        registration = registered;
        // A waiting SW may already exist when this page loads (e.g. a background update).
        if (registered.waiting) void announceWaiting();
      })
      .catch((error: unknown) => {
        emit({ type: "error", message: error instanceof Error ? error.message : String(error) });
      });
  } catch (error) {
    emit({ type: "error", message: error instanceof Error ? error.message : String(error) });
  }
}

export type ApplyOutcome = "posted" | "deferred" | "unavailable";

/**
 * Apply the waiting update. Home only: every other route defers and remembers the intent so the
 * update applies when the user returns Home.
 */
export function applyUpdate(pathname: string): ApplyOutcome {
  const waiting = registration?.waiting;
  if (!waiting) return "unavailable";

  if (shouldDefer(pathname)) {
    sessionSet(APPLY_ON_HOME, "1");
    return "deferred";
  }

  waiting.postMessage({ type: "SKIP_WAITING" });
  return "posted";
}

/**
 * Called on every route change. When a deferred update exists and the user has landed on Home,
 * post `SKIP_WAITING` there (never on the route where it was requested).
 */
export function maybeApplyOnHome(pathname: string): boolean {
  if (!isHomeRoute(pathname)) return false;
  if (sessionGet(APPLY_ON_HOME) !== "1") return false;
  const waiting = registration?.waiting;
  if (!waiting) {
    sessionRemove(APPLY_ON_HOME);
    return false;
  }
  sessionRemove(APPLY_ON_HOME);
  waiting.postMessage({ type: "SKIP_WAITING" });
  return true;
}

/** The new SW activated while the user was away from Home: reload when they return. */
export function markReloadOnHome(): void {
  sessionSet(RELOAD_ON_HOME, "1");
}

/** Consume the pending reload flag; true only on Home. */
export function consumeReloadOnHome(pathname: string): boolean {
  if (!isHomeRoute(pathname)) return false;
  if (sessionGet(RELOAD_ON_HOME) !== "1") return false;
  sessionRemove(RELOAD_ON_HOME);
  return true;
}

/** "Later": hide the banner for this waiting SW for the rest of the session. */
export function dismissWaiting(): void {
  if (currentHash) sessionSet(`${SEEN_PREFIX}${currentHash}`, "1");
  sessionRemove(APPLY_ON_HOME);
}

/** Test hook: reset module state between unit tests. */
export function __resetServiceWorkerForTests(): void {
  listeners.clear();
  workbox = null;
  registration = null;
  started = false;
  currentHash = null;
}
