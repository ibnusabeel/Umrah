/**
 * B-003 regression: corrupt `ub.progress.v1` JSON must not leave the counter unhydrated forever,
 * and it must surface the storage failure that drives S-22 (WC-2 / US-3 edge case).
 */
import { beforeEach, describe, expect, it } from "vitest";
import { useProgressStore } from "@/stores/progress";
import { safePersistStorage } from "@/stores/persist";
import { STORAGE_KEYS, isStorageFailed, storageAvailable } from "@/lib/storage";

beforeEach(() => {
  window.localStorage.clear();
  // Explicit retry path also clears a sticky corrupt-payload warning between tests.
  storageAvailable();
  useProgressStore.setState({ tawaf: 0, sai: 0, stepsDone: [], hydrated: false, hydratedAt: null });
});

describe("B-003 corrupt progress payload", () => {
  it("settles hydration on defaults and reports the failure for S-22", async () => {
    expect(isStorageFailed()).toBe(false);
    window.localStorage.setItem("ub.progress.v1", "{not-json");
    await useProgressStore.persist.rehydrate();

    expect(useProgressStore.getState().hydrated).toBe(true);
    expect(useProgressStore.getState().tawaf).toBe(0);
    expect(isStorageFailed()).toBe(true);
  });
});

describe("B-013 progress absence after first use", () => {
  it("stays silent on a genuine first run", () => {
    window.localStorage.clear();
    storageAvailable(); // reset the sticky failure flags left by earlier tests
    expect(isStorageFailed()).toBe(false);

    const storage = safePersistStorage();
    expect(storage.getItem(STORAGE_KEYS.progress)).toBeNull();
    expect(window.localStorage.getItem("ub.progress.seen")).toBeNull();
    expect(isStorageFailed()).toBe(false);
  });

  it("reports when a previously written payload disappeared", () => {
    const storage = safePersistStorage();
    storage.setItem(STORAGE_KEYS.progress, JSON.stringify({ state: { tawaf: 4 }, version: 1 }));
    expect(window.localStorage.getItem("ub.progress.seen")).toBe("1");
    expect(isStorageFailed()).toBe(false);

    // Eviction or a partial site-data clear removes the payload but not the seen marker.
    window.localStorage.removeItem(STORAGE_KEYS.progress);
    expect(storage.getItem(STORAGE_KEYS.progress)).toBeNull();
    expect(isStorageFailed()).toBe(true);
  });

  it("surfaces through rehydrate so S-22 can render instead of a silent 0", async () => {
    window.localStorage.clear();
    await useProgressStore.persist.rehydrate(); // first use writes the seen marker
    expect(isStorageFailed()).toBe(false);

    // Simulate a fresh app process, then lose the payload (the seen marker survives).
    useProgressStore.setState({ tawaf: 0, sai: 0, stepsDone: [], hydrated: false, hydratedAt: null });
    window.localStorage.removeItem(STORAGE_KEYS.progress);
    await useProgressStore.persist.rehydrate();

    expect(useProgressStore.getState().hydrated).toBe(true);
    expect(useProgressStore.getState().tawaf).toBe(0);
    expect(isStorageFailed()).toBe(true);
  });

  it("an intentional removeItem clears the seen marker too", () => {
    const storage = safePersistStorage();
    storage.setItem(STORAGE_KEYS.progress, JSON.stringify({ state: { tawaf: 2 }, version: 1 }));
    storage.removeItem(STORAGE_KEYS.progress);
    expect(window.localStorage.getItem("ub.progress.seen")).toBeNull();
    expect(storage.getItem(STORAGE_KEYS.progress)).toBeNull();
    expect(isStorageFailed()).toBe(false);
  });
});
