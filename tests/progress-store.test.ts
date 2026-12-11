/**
 * Progress store (T-006, WC-2 / R-C / DATA-MODEL §8):
 * - skipHydration: hydrate shows `hydrated=false` until rehydrate() resolves (UI renders "—").
 * - salvage-first: a damaged payload keeps every readable field and clamps to 0..7.
 * - a throwing localStorage keeps the in-memory state and marks storageFailed (S-22).
 * - prefs live in their own key: writing prefs never touches the progress bytes (P-1).
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useProgressStore } from "@/stores/progress";
import { usePrefsStore } from "@/stores/prefs";
import { STORAGE_KEYS, isStorageFailed, onStorageFailure } from "@/lib/storage";

const fresh = () => {
  useProgressStore.setState({ tawaf: 0, sai: 0, stepsDone: [], hydrated: false, hydratedAt: null });
};

describe("progress store", () => {
  beforeEach(() => {
    window.localStorage.clear();
    fresh();
  });

  it("does not hydrate by itself (skipHydration) — the UI renders — until rehydrate()", () => {
    window.localStorage.setItem(
      STORAGE_KEYS.progress,
      JSON.stringify({ state: { tawaf: 3, sai: 0, stepsDone: ["step-1"] }, version: 1 }),
    );
    expect(useProgressStore.getState().hydrated).toBe(false);
    expect(useProgressStore.getState().tawaf).toBe(0);
  });

  it("restores counts and step ids and flips hydrated", async () => {
    window.localStorage.setItem(
      STORAGE_KEYS.progress,
      JSON.stringify({ state: { tawaf: 3, sai: 4, stepsDone: ["step-2", "step-1"] }, version: 1 }),
    );
    await useProgressStore.persist.rehydrate();
    const s = useProgressStore.getState();
    expect(s.tawaf).toBe(3);
    expect(s.sai).toBe(4);
    expect(s.stepsDone).toEqual(["step-1", "step-2"]);
    expect(s.hydrated).toBe(true);
  });

  it("salvages a damaged payload instead of dropping the count", async () => {
    window.localStorage.setItem(
      STORAGE_KEYS.progress,
      JSON.stringify({ state: { tawaf: 99, sai: "x", stepsDone: ["step-3", "step-99", "nonsense"] }, version: 1 }),
    );
    await useProgressStore.persist.rehydrate();
    const s = useProgressStore.getState();
    expect(s.tawaf).toBe(7); // clamped, never zeroed
    expect(s.sai).toBe(0);
    expect(s.stepsDone).toEqual(["step-3"]);
  });

  it("salvages across a version bump too", async () => {
    // A device may hold version 0 while the code ships version 1 (DATA-MODEL §7.2).
    window.localStorage.setItem(STORAGE_KEYS.progress, JSON.stringify({ state: { tawaf: 4, sai: 1 }, version: 0 }));
    await useProgressStore.persist.rehydrate();
    expect(useProgressStore.getState().tawaf).toBe(4);
    expect(useProgressStore.getState().sai).toBe(1);
  });

  it("writes synchronously on increment", () => {
    useProgressStore.getState().increment("tawaf");
    const raw = window.localStorage.getItem(STORAGE_KEYS.progress);
    expect(raw).not.toBeNull();
    expect(JSON.parse(raw as string).state.tawaf).toBe(1);
  });

  it("clamps at 7; decrement and reset are the only decreasing paths", () => {
    for (let i = 0; i < 10; i += 1) useProgressStore.getState().increment("tawaf");
    expect(useProgressStore.getState().tawaf).toBe(7);
    useProgressStore.getState().decrement("tawaf");
    expect(useProgressStore.getState().tawaf).toBe(6);
    useProgressStore.getState().resetCounter("tawaf");
    expect(useProgressStore.getState().tawaf).toBe(0);
  });

  it("reset of one counter leaves the other counter and steps untouched", () => {
    useProgressStore.setState({ tawaf: 5, sai: 4, stepsDone: ["step-1"] });
    useProgressStore.getState().resetCounter("tawaf");
    expect(useProgressStore.getState()).toMatchObject({ tawaf: 0, sai: 4, stepsDone: ["step-1"] });
  });

  it("toggleStep adds, removes and keeps step ids sorted", () => {
    useProgressStore.getState().toggleStep(3);
    useProgressStore.getState().toggleStep(1);
    expect(useProgressStore.getState().stepsDone).toEqual(["step-1", "step-3"]);
    useProgressStore.getState().toggleStep(3);
    expect(useProgressStore.getState().stepsDone).toEqual(["step-1"]);
  });

  it("keeps in-memory state when setItem throws, and reports storage failure", () => {
    const onFailure = vi.fn();
    const off = onStorageFailure(onFailure);
    const throwing = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("QuotaExceededError");
    });
    useProgressStore.getState().increment("sai");
    expect(useProgressStore.getState().sai).toBe(1);
    expect(isStorageFailed()).toBe(true);
    expect(onFailure).toHaveBeenCalledWith(true);
    throwing.mockRestore();
    off();
  });

  it("a prefs write never changes the progress bytes (P-1)", async () => {
    useProgressStore.getState().increment("tawaf");
    const before = window.localStorage.getItem(STORAGE_KEYS.progress);
    usePrefsStore.setState({ lang: "ar", theme: "dark" });
    usePrefsStore.getState().setLang("en");
    usePrefsStore.getState().setTheme("light");
    expect(window.localStorage.getItem(STORAGE_KEYS.progress)).toBe(before);
  });

  it("a corrupt prefs key does not affect the progress payload", async () => {
    usePrefsStore.setState({ lang: "th", theme: "system" });
    window.localStorage.setItem(STORAGE_KEYS.progress, JSON.stringify({ state: { tawaf: 6, sai: 2, stepsDone: [] }, version: 1 }));
    window.localStorage.setItem(STORAGE_KEYS.prefs, "{not json");
    await usePrefsStore.persist.rehydrate();
    await useProgressStore.persist.rehydrate();
    expect(usePrefsStore.getState().lang).toBe("th");
    expect(useProgressStore.getState().tawaf).toBe(6);
    expect(useProgressStore.getState().sai).toBe(2);
  });
});
