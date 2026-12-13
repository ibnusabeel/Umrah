"use client";

import { AdhkarScreen } from "@/components/adhkar/AdhkarScreen";

/**
 * `/adhkar/` — S-adhkar morning/evening dhikr.
 *
 * No mounted-gate skeleton: the list is bundled JSON and the only dynamic input is the UI language,
 * which is the same on the server and on the first client render. The read-checklist store hydrates
 * behind `AppShell`, which already hides `<main>` until prefs are ready.
 */
export default function AdhkarPage() {
  return <AdhkarScreen />;
}
