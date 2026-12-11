/**
 * Safe storage wrapper (T-006). Every method must survive a browser that throws on any access,
 * because that is exactly what private mode does — and the counter still has to work (WC-2).
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  STORAGE_KEYS,
  isStorageFailed,
  onStorageFailure,
  safeGetItem,
  safeRemoveItem,
  safeSetItem,
  storageAvailable,
} from "@/lib/storage";

describe("storage keys", () => {
  it("are the three versioned keys from ARCH", () => {
    expect(STORAGE_KEYS).toEqual({ progress: "ub.progress.v1", prefs: "ub.prefs.v1", prep: "ub.prep.v1" });
  });
});

describe("safe storage", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("round-trips a value", () => {
    expect(safeSetItem("k", "v")).toBe(true);
    expect(safeGetItem("k")).toBe("v");
    expect(safeRemoveItem("k")).toBe(true);
    expect(safeGetItem("k")).toBeNull();
  });

  it("returns false and reports when setItem throws", () => {
    const listener = vi.fn();
    const off = onStorageFailure(listener);
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("QuotaExceededError");
    });
    expect(safeSetItem("k", "v")).toBe(false);
    expect(listener).toHaveBeenLastCalledWith(true);
    spy.mockRestore();
    off();
  });

  it("returns null and reports when getItem throws", () => {
    const spy = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("SecurityError");
    });
    expect(safeGetItem("k")).toBeNull();
    expect(isStorageFailed()).toBe(true);
    spy.mockRestore();
  });

  it("storageAvailable() recovers once writes succeed again", () => {
    expect(storageAvailable()).toBe(true);
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("QuotaExceededError");
    });
    expect(storageAvailable()).toBe(false);
    spy.mockRestore();
    expect(storageAvailable()).toBe(true);
  });
});
