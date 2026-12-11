"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

/**
 * T-012 offline/online provider. One source of truth for `navigator.onLine` so Home (quiet chip),
 * Counter (S-16 chip) and the boot loader (S-24 note) can never disagree.
 *
 * SSR renders `online` (true): the server cannot know, and claiming offline before hydration
 * would flash a warning on every cold load. The first effect corrects it before any interaction.
 */
const OnlineContext = createContext(true);

export type OfflineProviderProps = {
  children: ReactNode;
  /** Test seam: when provided, the mount-time `navigator.onLine` read is skipped. */
  initialOnline?: boolean;
};

export function OfflineProvider({ children, initialOnline }: OfflineProviderProps) {
  const [online, setOnline] = useState(initialOnline ?? true);

  useEffect(() => {
    const update = () => setOnline(typeof navigator === "undefined" ? true : navigator.onLine !== false);
    // A provided `initialOnline` is authoritative for the mount render; window events still win.
    if (initialOnline === undefined) update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, [initialOnline]);

  return <OnlineContext.Provider value={online}>{children}</OnlineContext.Provider>;
}

export function useOnline(): boolean {
  return useContext(OnlineContext);
}
