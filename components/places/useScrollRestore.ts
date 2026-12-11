"use client";

import { useCallback, useEffect, useRef } from "react";

/** S-12/S-13 list offset key (shared by the list and the detail's back control). */
export const PLACES_SCROLL_KEY = "ub.places.scroll";

const intentKey = (key: string): string => `${key}.restore`;

/**
 * Arm restoration for the next entry to the list. Called by S-13's back control only, so a
 * later entry from Home (or any other route) starts at the top instead of jumping mid-list
 * (B-025). The intent is consumed by the next list mount.
 */
export function markScrollRestore(key: string): void {
  try {
    window.sessionStorage.setItem(intentKey(key), "1");
  } catch {
    // A storage failure just means no restoration; the list still works.
  }
}

/**
 * S-12 scroll restoration (T-033; SPEC US-7 edge "back returns to the same scroll position";
 * DESIGN S-13 "store offset in session memory; restore, no animation").
 *
 * The offset lives in `sessionStorage`, so it survives a route transition (and a reload in the same
 * tab) but not a new session. Restoration is deferred two frames so the card grid has laid out
 * before `scrollTo`.
 *
 * B-025: restoration is scoped to a navigation-intent signal (`<key>.restore`, set by the detail
 * back control). Any other entry — Home, a fresh load, the bottom nav — clears the stored offset
 * and starts at the top. Saving is suppressed once a card link is activated: Next resets the
 * window scroll during the route commit while the list is still mounted, and that reset must not
 * overwrite the offset the pilgrim actually left.
 */
export function useScrollRestore(key: string): { onNavigate: () => void } {
  const navigating = useRef(false);

  useEffect(() => {
    navigating.current = false;
    let frame = 0;
    let restore = false;
    let stored: string | null = null;
    try {
      restore = window.sessionStorage.getItem(intentKey(key)) === "1";
      stored = window.sessionStorage.getItem(key);
      window.sessionStorage.removeItem(intentKey(key));
      // A non-detail entry must not inherit an old offset (B-025).
      if (!restore) window.sessionStorage.removeItem(key);
    } catch {
      restore = false;
      stored = null;
    }

    if (restore && stored !== null) {
      const offset = Number(stored);
      if (Number.isFinite(offset) && offset > 0) {
        frame = window.requestAnimationFrame(() => {
          frame = window.requestAnimationFrame(() => {
            window.scrollTo({ top: offset, behavior: "auto" });
          });
        });
      }
    }
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [key]);

  useEffect(() => {
    const save = () => {
      if (navigating.current) return;
      try {
        window.sessionStorage.setItem(key, String(window.scrollY));
      } catch {
        // A storage failure is not worth interrupting the list.
      }
    };
    window.addEventListener("scroll", save, { passive: true });
    return () => window.removeEventListener("scroll", save);
  }, [key]);

  const onNavigate = useCallback(() => {
    try {
      window.sessionStorage.setItem(key, String(window.scrollY));
    } catch {
      // Ignore: the list still works without restoration.
    }
    navigating.current = true;
  }, [key]);

  return { onNavigate };
}
