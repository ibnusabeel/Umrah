import { create } from "zustand";
import { persist } from "zustand/middleware";
import { persistStorage } from "./persist";
import { STORAGE_KEYS } from "@/lib/storage";
import { counterCap, decrement as dec, increment as inc, reset as toZero } from "@/lib/counter";
import { salvageProgress } from "@/lib/migrations/persist-migrations";

export type CounterId = "tawaf" | "sai";

/**
 * `ub.progress.v1` — counters + step checklist (DATA-MODEL §8.2, WC-2).
 * Step ids are `step-N` strings (DATA-MODEL §2.1), persisted sorted by stepNo.
 * `hydrated=false` until rehydrate() resolves: the UI shows "—", never `0` (DESIGN A-06).
 * Only increment/decrement/resetCounter/toggleStep/resetAllProgress write this store.
 */
export type ProgressState = {
  tawaf: number;
  sai: number;
  stepsDone: string[];
  hydrated: boolean;
  hydratedAt: number | null;
};

type Actions = {
  increment: (id: CounterId) => void;
  decrement: (id: CounterId) => void;
  resetCounter: (id: CounterId) => void;
  toggleStep: (stepNo: number) => void;
  resetAllProgress: () => void;
};

const counterPatch = (id: CounterId, value: number): Partial<ProgressState> =>
  id === "tawaf" ? { tawaf: value } : { sai: value };

const stepId = (stepNo: number) => `step-${stepNo}`;

export const useProgressStore = create<ProgressState & Actions>()(
  persist(
    (set) => ({
      tawaf: 0,
      sai: 0,
      stepsDone: [],
      hydrated: false,
      hydratedAt: null,

      increment: (id) => set((s) => counterPatch(id, inc(s[id], counterCap).value)),
      decrement: (id) => set((s) => counterPatch(id, dec(s[id], counterCap).value)),
      resetCounter: (id) => set(counterPatch(id, toZero())),

      toggleStep: (stepNo) =>
        set((s) => {
          const id = stepId(stepNo);
          const next = s.stepsDone.includes(id) ? s.stepsDone.filter((x) => x !== id) : [...s.stepsDone, id];
          return {
            stepsDone: next.sort((a, b) => Number(a.replace("step-", "")) - Number(b.replace("step-", ""))),
          };
        }),

      resetAllProgress: () => set({ tawaf: 0, sai: 0, stepsDone: [] }),
    }),
    {
      name: STORAGE_KEYS.progress,
      version: 1,
      storage: persistStorage(),
      skipHydration: true,
      // Per-field salvage (DATA-MODEL §7.2): a count is never silently dropped. Applied on BOTH
      // paths — a version mismatch AND a same-version but damaged payload. The explicit `migrate`
      // matters: without it zustand DISCARDS a version mismatch and the count would be lost.
      migrate: (persisted) => salvageProgress(persisted) as ProgressState,
      merge: (persisted, current) => ({ ...current, ...salvageProgress(persisted) }),
      partialize: (s) => ({ tawaf: s.tawaf, sai: s.sai, stepsDone: s.stepsDone, hydratedAt: s.hydratedAt }),
      onRehydrateStorage: () => (_state, error) => {
        // `—` is shown only until this callback runs (DESIGN S-4). On a read/migration error the
        // in-memory defaults become authoritative so counting still works (US-3 edge, WC-2);
        // the storage banner explains that the count will not survive a close.
        useProgressStore.setState((s) => ({
          hydrated: true,
          hydratedAt: s.hydratedAt ?? (error === undefined ? Date.now() : null),
        }));
      },
    },
  ),
);

/** Derived selectors (narrow, so a sa'i tap never re-renders the tawaf line — DATA-MODEL §9.2). */
export const selectStepsDone = (state: ProgressState & Actions): number =>
  (state.stepsDone ?? []).length;
