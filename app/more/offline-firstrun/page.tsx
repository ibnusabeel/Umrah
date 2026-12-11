import type { Metadata } from "next";
import { FirstRunOffline } from "@/components/offline/FirstRunOffline";

/**
 * `/more/offline-firstrun/` — S-17 shell (T-012, wired by T-062).
 * Reuses the same component as the SW navigation fallback `/offline/`; no raw error is shown.
 */
export const metadata: Metadata = { title: "Offline" };

export default function FirstRunOfflinePage() {
  return <FirstRunOffline />;
}
