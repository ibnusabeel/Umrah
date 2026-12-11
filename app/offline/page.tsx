import type { Metadata } from "next";
import { FirstRunOffline } from "@/components/offline/FirstRunOffline";

export const metadata: Metadata = {
  title: "Umrah Buddy",
};

/**
 * S-17 navigation-fallback route (ARCH §Data flow 5; debate-4 C-2).
 * Prerendered at build time (`out/offline/index.html`) and forced into the SW precache by
 * next-pwa's `fallbacks.document` (next.config.mjs) — T-041's audit asserts both.
 * No back link: there is nothing to go back to when the network is gone.
 */
export default function OfflinePage() {
  return <FirstRunOffline />;
}
