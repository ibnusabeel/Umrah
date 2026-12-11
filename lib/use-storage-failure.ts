"use client";

import { useEffect, useState } from "react";
import { isStorageFailed, onStorageFailure } from "@/lib/storage";

/**
 * Live view of `lib/storage.ts` health. S-22 (global banner) and the counter's
 * `counter.storage.notSaved` chip both read this; counting never stops when it is true (WC-2).
 */
export function useStorageFailure(): boolean {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(isStorageFailed());
    return onStorageFailure(setFailed);
  }, []);

  return failed;
}
