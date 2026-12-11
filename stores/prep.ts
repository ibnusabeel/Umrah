import { create } from "zustand";
import { persist } from "zustand/middleware";
import { persistStorage } from "./persist";
import { STORAGE_KEYS } from "@/lib/storage";
import { salvagePrep } from "@/lib/migrations/persist-migrations";

/**
 * `ub.prep.v1` — offline-preparation status (DATA-MODEL §8.4). Advisory only.
 * A stored `status: "ready"` is NEVER trusted on its own: S-16 re-probes the live Cache Storage per
 * id (debate-4 C-1) and only a proven absence downgrades to partial. Counts only, not id lists, so
 * storage stays tiny and a stale list can never be shown as current. Salvage is per FIELD (B-002):
 * a valid payload survives, corrupt pieces fall back to defaults.
 */
export const PREP_STATUS = ["none", "partial", "ready"] as const;
export type PrepStatus = (typeof PREP_STATUS)[number];

export const PREP_SECTIONS = ["home", "guide", "counter", "dua", "qa", "lessons", "places", "rules"] as const;
export type SectionKey = (typeof PREP_SECTIONS)[number];

export type PrepMissing = { dua: number; places: number; lessons: number; routes: number; audio: number };

export type PrepState = {
  status: PrepStatus;
  /** ISO 8601 string, or null. */
  doneAt: string | null;
  missing: PrepMissing;
};

type Actions = {
  setStatus: (status: PrepStatus) => void;
  setMissing: (missing: Partial<PrepMissing>) => void;
  finishRun: (ready: boolean) => void;
  reset: () => void;
};

const initial: PrepState = {
  status: "none",
  doneAt: null,
  missing: { dua: 0, places: 0, lessons: 0, routes: 0, audio: 0 },
};

export const usePrepStore = create<PrepState & Actions>()(
  persist(
    (set) => ({
      ...initial,
      setStatus: (status) => set({ status }),
      setMissing: (missing) => set((s) => ({ missing: { ...s.missing, ...missing } })),
      // `ready` is only recorded when the walk proved every id; the live probe still gates display.
      finishRun: (ready) => set({ status: ready ? "ready" : "partial", doneAt: ready ? new Date().toISOString() : null }),
      reset: () => set({ ...initial }),
    }),
    {
      name: STORAGE_KEYS.prep,
      version: 1,
      storage: persistStorage(),
      skipHydration: true,
      partialize: (s) => ({ status: s.status, doneAt: s.doneAt, missing: s.missing }),
      // Sacrificial per field (B-002): a valid payload survives hydration; corrupt pieces fall back.
      merge: (persisted, current) => ({ ...current, ...salvagePrep(persisted) }),
    },
  ),
);
