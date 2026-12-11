import { create } from "zustand";
import { persist } from "zustand/middleware";
import { persistStorage } from "./persist";
import { salvageBookmarks } from "@/lib/migrations/persist-migrations";

export const BOOKMARKS_STORAGE_KEY = "ub.bookmarks.v1";

export type BookmarksState = {
  duaIds: string[];
  mustajabPages: number[];
  hydrated: boolean;
  toggleDua: (id: string) => void;
  toggleMustajabPage: (page: number) => void;
  clearDuaBookmarks: () => void;
  clearMustajabBookmarks: () => void;
  clearAllBookmarks: () => void;
};

/**
 * `ub.bookmarks.v1` — saved Du'as and Du'a Mustajab pages.
 * Isolated from `ub.progress.v1` so counter/step write-surface guards stay untouched and
 * bookmarks survive progress resets at the end of an Umrah trip.
 */
export const useBookmarksStore = create<BookmarksState>()(
  persist(
    (set) => ({
      duaIds: [],
      mustajabPages: [],
      hydrated: false,

      toggleDua: (id) =>
        set((state) => ({
          duaIds: state.duaIds.includes(id)
            ? state.duaIds.filter((item) => item !== id)
            : [...state.duaIds, id],
        })),

      toggleMustajabPage: (page) =>
        set((state) => {
          const next = state.mustajabPages.includes(page)
            ? state.mustajabPages.filter((item) => item !== page)
            : [...state.mustajabPages, page];
          return { mustajabPages: next.sort((a, b) => a - b) };
        }),

      clearDuaBookmarks: () => set({ duaIds: [] }),
      clearMustajabBookmarks: () => set({ mustajabPages: [] }),
      clearAllBookmarks: () => set({ duaIds: [], mustajabPages: [] }),
    }),
    {
      name: BOOKMARKS_STORAGE_KEY,
      version: 1,
      storage: persistStorage(),
      skipHydration: true,
      partialize: (state) => ({
        duaIds: state.duaIds,
        mustajabPages: state.mustajabPages,
      }),
      migrate: (persisted) => salvageBookmarks(persisted) as BookmarksState,
      merge: (persisted, current) => ({ ...current, ...salvageBookmarks(persisted) }),
      onRehydrateStorage: () => () => {
        useBookmarksStore.setState({ hydrated: true });
      },
    },
  ),
);

/** Narrow selector so toggling one du'a only re-renders its own bookmark controls. */
export const selectIsDuaBookmarked = (id: string) => (state: BookmarksState): boolean =>
  state.duaIds.includes(id);

export const selectIsMustajabPageBookmarked = (page: number) => (state: BookmarksState): boolean =>
  state.mustajabPages.includes(page);
