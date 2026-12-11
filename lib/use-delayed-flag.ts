"use client";

import { useEffect, useState } from "react";

/**
 * Delays a visual flag (DESIGN S-1 loading state: a skeleton appears only after 300 ms, so a
 * sub-100 ms store hydration never flashes one). `active=false` clears immediately.
 */
export function useDelayedFlag(active: boolean, delayMs = 300): boolean {
  const [elapsed, setElapsed] = useState(false);

  useEffect(() => {
    if (!active) {
      setElapsed(false);
      return;
    }
    const timer = window.setTimeout(() => setElapsed(true), delayMs);
    return () => window.clearTimeout(timer);
  }, [active, delayMs]);

  return active && elapsed;
}
