"use client";

import { BootLoader } from "@/components/system/BootLoader";

/**
 * App Router loading boundary (S-24) for CLIENT navigations between routes.
 *
 * It does NOT reach the static export's `out/index.html` — verified in Wave 0 (B-001,
 * REVIEWS/cto-1.md). The cold-start guarantee is rendered by AppShell's BootLoader and asserted
 * by scripts/audit-build.mjs. This file exists so an in-app navigation also shows the branded
 * loader instead of a blank screen. Keep both rendering the same component.
 */
export default function Loading() {
  return <BootLoader />;
}
