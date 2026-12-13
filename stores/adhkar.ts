import { create } from "zustand";
import { persist } from "zustand/middleware";
import { persistStorage } from "./persist";
import { salvageAdhkar } from "@/lib/migrations/persist-migrations";

export const ADHKAR_STORAGE_KEY = "ub.adhkar.v1";

export type AdhkarPeriodKey = "morning" | "evening";
export type AdhkarDone = Record<AdhkarPeriodKey, string[]>;

const emptyDone = (): AdhkarDone => ({ morning: [], evening: [] });

/**
 * The reader's own calendar day — the reset must happen at their midnight, not at UTC midnight.
 * (Bangkok is UTC+7, so a UTC key would roll the list over at 07:00 local.)
 */
const todayKey = (): string => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
};

export type AdhkarState = {
  /** Local day the `done` lists belong to. A different day means "start a fresh checklist". */
  date: string;
  done: AdhkarDone;
  hydrated: boolean;
  /** Rolls the checklist over at local midnight; safe to call on every mount. */
  ensureToday: () => void;
  toggle: (period: AdhkarPeriodKey, id: string) => void;
  resetPeriod: (period: AdhkarPeriodKey) => void;
};

/**
 * `ub.adhkar.v1` — today's read-checklist for the morning/evening adhkar.
 * Kept apart from `ub.progress.v1` (journey counters) and `ub.bookmarks.v1` (saved du'as): this is
 * a daily habit, resets itself, and must never touch the trip's progress record.
 */
export const useAdhkarStore = create<AdhkarState>()(
  persist(
    (set, get) => ({
      date: "",
      done: emptyDone(),
      hydrated: false,

      ensureToday: () => {
        const today = todayKey();
        if (get().date === today) return;
        set({ date: today, done: emptyDone() });
      },

      toggle: (period, id) =>
        set((state) => {
          const today = todayKey();
          const done = state.date === today ? state.done : emptyDone();
          const list = done[period];
          const next = list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
          return { date: today, done: { ...done, [period]: next } };
        }),

      resetPeriod: (period) =>
        set((state) => ({ date: todayKey(), done: { ...state.done, [period]: [] } })),
    }),
    {
      name: ADHKAR_STORAGE_KEY,
      version: 1,
      storage: persistStorage(),
      skipHydration: true,
      partialize: (state) => ({ date: state.date, done: state.done }),
      migrate: (persisted) => salvageAdhkar(persisted) as AdhkarState,
      merge: (persisted, current) => ({ ...current, ...salvageAdhkar(persisted) }),
      onRehydrateStorage: () => () => {
        useAdhkarStore.setState({ hydrated: true });
      },
    },
  ),
);

/** Narrow selector so ticking one card only re-renders that card. */
export const selectIsRead = (period: AdhkarPeriodKey, id: string) => (state: AdhkarState): boolean =>
  state.done[period].includes(id);
