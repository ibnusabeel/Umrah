"use client";

import { useEffect } from "react";
import { useProgressStore } from "@/stores/progress";
import { usePrefsStore } from "@/stores/prefs";
import { usePrepStore } from "@/stores/prep";
import { useBookmarksStore } from "@/stores/bookmarks";
import { useAdhkarStore } from "@/stores/adhkar";
import { useNotesStore } from "@/stores/notes";
import { useCounterSessionStore } from "@/stores/counter-session";

/**
 * With `skipHydration: true`, nothing restores until a client component asks for it (ARCH §Data flow 1).
 * This hook is mounted once by AppShell: it rehydrates all slices, first-paint order matters —
 * prefs before progress so the shell never paints in the wrong language (DESIGN rev4 note 1).
 */
export function useHydrateStores(): void {
  useEffect(() => {
    if (!usePrefsStore.getState().hydrated) void usePrefsStore.persist.rehydrate();
    if (!useProgressStore.getState().hydrated) void useProgressStore.persist.rehydrate();
    if (!useCounterSessionStore.getState().hydrated) void useCounterSessionStore.persist.rehydrate();
    if (!useBookmarksStore.getState().hydrated) void useBookmarksStore.persist.rehydrate();
    if (!useAdhkarStore.getState().hydrated) void useAdhkarStore.persist.rehydrate();
    if (!useNotesStore.getState().hydrated) void useNotesStore.persist.rehydrate();
    void usePrepStore.persist.rehydrate();
  }, []);
}

export function useHydrated(): { prefs: boolean; progress: boolean } {
  const prefs = usePrefsStore((s) => s.hydrated);
  const progress = useProgressStore((s) => s.hydrated);
  return { prefs, progress };
}
