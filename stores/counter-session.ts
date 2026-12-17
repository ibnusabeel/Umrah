import { create } from "zustand";
import { persist } from "zustand/middleware";
import { persistStorage } from "./persist";
import { computeElapsedMs, type CounterMode } from "@/lib/counter-assist";
import { salvageCounterSession, type PersistedModeSession } from "@/lib/migrations/persist-migrations";

export const COUNTER_SESSION_STORAGE_KEY = "ub.counterSession.v1";

export type ModeSession = PersistedModeSession;

export const emptyModeSession = (): ModeSession => ({
  startedAt: null,
  accumulatedMs: 0,
  running: false,
  lapDurationsMs: [],
  currentLapStartMs: 0,
  steps: 0,
  gpsDistanceM: 0,
  lastIncrementAt: null,
});

export type CounterSessionState = {
  tawaf: ModeSession;
  sai: ModeSession;
  wakeLockEnabled: boolean;
  motionEnabled: boolean;
  gpsEnabled: boolean;
  gpsAutoCount: boolean;
  tapGuardEnabled: boolean;
  hydrated: boolean;

  startTimer: (mode: CounterMode, now?: number) => void;
  pauseTimer: (mode: CounterMode, now?: number) => void;
  resetSession: (mode: CounterMode) => void;
  recordLapOnIncrement: (mode: CounterMode, now?: number) => void;
  popLastLapOnDecrement: (mode: CounterMode) => void;
  addSteps: (mode: CounterMode, count: number) => void;
  addGpsDistance: (mode: CounterMode, meters: number) => void;
  setWakeLockEnabled: (enabled: boolean) => void;
  setMotionEnabled: (enabled: boolean) => void;
  setGpsEnabled: (enabled: boolean) => void;
  setGpsAutoCount: (enabled: boolean) => void;
  setTapGuardEnabled: (enabled: boolean) => void;
};

const updateMode = (
  state: CounterSessionState,
  mode: CounterMode,
  fn: (current: ModeSession) => ModeSession,
): Partial<CounterSessionState> => (mode === "tawaf" ? { tawaf: fn(state.tawaf) } : { sai: fn(state.sai) });

/**
 * `ub.counterSession.v1` — timer, lap times, step counts, and sensor assist preferences.
 *
 * Kept strictly separate from `ub.progress.v1` (`stores/progress.ts`) so the 5 progress mutators
 * and counter write-surface invariants remain completely isolated.
 */
export const useCounterSessionStore = create<CounterSessionState>()(
  persist(
    (set) => ({
      tawaf: emptyModeSession(),
      sai: emptyModeSession(),
      wakeLockEnabled: false,
      motionEnabled: false,
      gpsEnabled: false,
      gpsAutoCount: false,
      tapGuardEnabled: false,
      hydrated: false,

      startTimer: (mode, now = Date.now()) =>
        set((state) =>
          updateMode(state, mode, (cur) => {
            if (cur.running) return cur;
            return { ...cur, running: true, startedAt: now };
          }),
        ),

      pauseTimer: (mode, now = Date.now()) =>
        set((state) =>
          updateMode(state, mode, (cur) => {
            if (!cur.running) return cur;
            return {
              ...cur,
              accumulatedMs: computeElapsedMs(cur, now),
              startedAt: null,
              running: false,
            };
          }),
        ),

      resetSession: (mode) => set((state) => updateMode(state, mode, () => emptyModeSession())),

      recordLapOnIncrement: (mode, now = Date.now()) =>
        set((state) =>
          updateMode(state, mode, (cur) => {
            const elapsed = computeElapsedMs(cur, now);
            if (!cur.running && elapsed === 0) {
              return { ...cur, running: true, startedAt: now, currentLapStartMs: 0, lastIncrementAt: now };
            }
            const lapMs = Math.max(0, elapsed - cur.currentLapStartMs);
            const nextLaps = [...cur.lapDurationsMs, lapMs].slice(0, 7);
            return {
              ...cur,
              lapDurationsMs: nextLaps,
              currentLapStartMs: elapsed,
              lastIncrementAt: now,
            };
          }),
        ),

      popLastLapOnDecrement: (mode) =>
        set((state) =>
          updateMode(state, mode, (cur) => {
            if (cur.lapDurationsMs.length === 0) return { ...cur, lastIncrementAt: null };
            return { ...cur, lapDurationsMs: cur.lapDurationsMs.slice(0, -1), lastIncrementAt: null };
          }),
        ),

      addSteps: (mode, count) =>
        set((state) => {
          if (!Number.isFinite(count) || count <= 0) return {};
          return updateMode(state, mode, (cur) => ({ ...cur, steps: cur.steps + Math.trunc(count) }));
        }),

      addGpsDistance: (mode, meters) =>
        set((state) => {
          if (!Number.isFinite(meters) || meters <= 0) return {};
          return updateMode(state, mode, (cur) => ({ ...cur, gpsDistanceM: cur.gpsDistanceM + Math.trunc(meters) }));
        }),

      setWakeLockEnabled: (wakeLockEnabled) => set({ wakeLockEnabled }),
      setMotionEnabled: (motionEnabled) => set({ motionEnabled }),
      setGpsEnabled: (gpsEnabled) => set({ gpsEnabled }),
      setGpsAutoCount: (gpsAutoCount) => set({ gpsAutoCount }),
      setTapGuardEnabled: (tapGuardEnabled) => set({ tapGuardEnabled }),
    }),
    {
      name: COUNTER_SESSION_STORAGE_KEY,
      version: 1,
      storage: persistStorage(),
      skipHydration: true,
      partialize: (s) => ({
        tawaf: s.tawaf,
        sai: s.sai,
        wakeLockEnabled: s.wakeLockEnabled,
        motionEnabled: s.motionEnabled,
        gpsEnabled: s.gpsEnabled,
        gpsAutoCount: s.gpsAutoCount,
        tapGuardEnabled: s.tapGuardEnabled,
      }),
      migrate: (persisted) => salvageCounterSession(persisted) as CounterSessionState,
      merge: (persisted, current) => ({ ...current, ...salvageCounterSession(persisted) }),
      onRehydrateStorage: () => () => {
        useCounterSessionStore.setState({ hydrated: true });
      },
    },
  ),
);
