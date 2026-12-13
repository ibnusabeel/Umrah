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
 *   - The reload follows ACTIVATION, not `controllerchange`. `clientsClaim()` is forbidden (B-018),
 *     so a newly activated SW never takes over an already-open page and `controllerchange` never
 *     fires on the page that asked for the update. Waiting for it left the banner in "updating"
 *     until it turned into "failed" although the update had in fact activated.
 */

import { Workbox } from "workbox-window";

export type SwEvent =
  | { type: "waiting"; hash: string }
  | { type: "controlling" }
  | { type: "error"; message: string };

export type ApplyOutcome = "posted" | "deferred" | "activated" | "unavailable";

const listeners = new Set<(event: SwEvent) => void>();
const SEEN_PREFIX = "ub.sw.seen.";
const APPLY_ON_HOME = "ub.sw.applyOnHome";
const RELOAD_ON_HOME = "ub.sw.reloadOnHome";

let workbox: Workbox | null = null;
let registration: ServiceWorkerRegistration | null = null;
let started = false;
let currentHash: string | null = null;
/** The waiting SW that received `SKIP_WAITING`; `whenActivated` watches it. */
let activating: ServiceWorker | null = null;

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

/** Ask `waiting` to activate and remember it for `whenActivated`. */
function postSkipWaiting(waiting: ServiceWorker): void {
  activating = waiting;
  waiting.postMessage({ type: "SKIP_WAITING" });
}

/**
 * Apply the waiting update. Home only: every other route defers and remembers the intent so the
 * update applies when the user returns Home.
 *
 * `"activated"` means nothing is waiting because the new SW already activated (an earlier tap,
 * or another tab asked first): on Home the caller should simply reload into the new build.
 */
export function applyUpdate(pathname: string): ApplyOutcome {
  if (!registration) return "unavailable";

  const waiting = registration.waiting;
  if (!waiting) {
    if (!registration.active) return "unavailable";
    if (shouldDefer(pathname)) {
      sessionSet(APPLY_ON_HOME, "1");
      return "deferred";
    }
    return "activated";
  }

  if (shouldDefer(pathname)) {
    sessionSet(APPLY_ON_HOME, "1");
    return "deferred";
  }

  postSkipWaiting(waiting);
  return "posted";
}

/**
 * Resolve once the SW that received `SKIP_WAITING` reaches `"activated"`; `false` when it does
 * not within `timeoutMs` or is discarded (`"redundant"`, e.g. an even newer SW replaced it).
 * `true` immediately when it has already activated before this was called.
 */
export function whenActivated(timeoutMs: number): Promise<boolean> {
  const sw = activating;
  if (!sw) return Promise.resolve(false);
  if (sw.state === "activated") return Promise.resolve(true);
  if (sw.state === "redundant") return Promise.resolve(false);

  return new Promise((resolve) => {
    let timer: number | undefined;
    const finish = (activated: boolean) => {
      window.clearTimeout(timer);
      sw.removeEventListener("statechange", onChange);
      resolve(activated);
    };
    const onChange = () => {
      if (sw.state === "activated") finish(true);
      else if (sw.state === "redundant") finish(false);
    };
    timer = window.setTimeout(() => finish(false), timeoutMs);
    sw.addEventListener("statechange", onChange);
  });
}

/**
 * Called on every route change. When a deferred update exists and the user has landed on Home,
 * post `SKIP_WAITING` there (never on the route where it was requested). Same outcomes as
 * `applyUpdate`; `null` when nothing is pending.
 */
export function maybeApplyOnHome(pathname: string): ApplyOutcome | null {
  if (!isHomeRoute(pathname)) return null;
  if (sessionGet(APPLY_ON_HOME) !== "1") return null;
  sessionRemove(APPLY_ON_HOME);
  return applyUpdate(pathname);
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
  activating = null;
}
