"use client";

import { JanazahScreen } from "@/components/janazah/JanazahScreen";

/**
 * `/janazah/` — S-25 funeral prayer guide (SPEC addendum; DESIGN S-25).
 *
 * No mounted-gate skeleton here: the screen renders straight from bundled JSON and its only dynamic
 * input is the UI language, which is the same default on the server and on the first client render.
 * `AppShell` already hides `<main>` until the prefs store hydrates, so there is nothing to mismatch.
 */
export default function JanazahPage() {
  return <JanazahScreen />;
}