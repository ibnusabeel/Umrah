import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import {
  STORAGE_KEYS,
  reportStorageFailure,
  safeGetItem,
  safeRemoveItem,
  safeSetItem,
  type StorageName,
} from "@/lib/storage";

/**
 * B-013: presence marker for the progress payload. Unversioned on purpose so it survives a
 * `ub.progress.v1 → .v2` upgrade. Only the progress key gets one — it is the count-loss path the
 * S-22 banner describes; prefs/prep stay at the three keys DATA-MODEL §8 declares.
 */
const PROGRESS_SEEN_KEY = "ub.progress.seen";
const seenKeyFor = (key: string): string | null => (key === STORAGE_KEYS.progress ? PROGRESS_SEEN_KEY : null);

/**
 * Zustand `persist` storage backed by the guarded wrapper (lib/storage.ts).
 * A throwing localStorage never reaches Zustand: the write is dropped, `storageFailed` is set
 * by the wrapper, and the in-memory state stays authoritative (WC-2, S-22).
 * A corrupt JSON payload also reports failure (B-003) and hydrates as absent instead of wedging.
 * A payload that disappears after it was first written (eviction, partial site-data clear) is
 * reported too (B-013): the seen-sentinel tells "gone" apart from "genuine first run".
 */
export function safePersistStorage(name: StorageName = "local"): StateStorage {
  return {
    getItem: (key) => {
      const raw = safeGetItem(key, name);
      if (raw === null) {
        // Absence is only innocent before the first successful write. Once the sentinel exists,
        // a missing payload means the count was lost — surface S-22 instead of showing a fresh 0.
        const seenKey = seenKeyFor(key);
        if (seenKey && safeGetItem(seenKey, name) !== null) reportStorageFailure();
        return null;
      }
      try {
        JSON.parse(raw);
      } catch {
        // Drop the corrupt payload so the next load is clean, then make the loss visible (S-22).
        safeRemoveItem(key, name);
        reportStorageFailure();
        return null;
      }
      return raw;
    },
    setItem: (key, value) => {
      const written = safeSetItem(key, value, name);
      const seenKey = seenKeyFor(key);
      if (written && seenKey) safeSetItem(seenKey, "1", name);
    },
    removeItem: (key) => {
      const seenKey = seenKeyFor(key);
      safeRemoveItem(key, name);
      // An intentional wipe (persist.clearStorage) is not data loss; start clean next time.
      if (seenKey) safeRemoveItem(seenKey, name);
    },
  };
}

export const persistStorage = (name: StorageName = "local") =>
  createJSONStorage(() => safePersistStorage(name));

export { create, persist };
