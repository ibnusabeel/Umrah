import type { ReactNode } from "react";

/**
 * Tabbed route group (ARCH §Route paths: `/`, `/guide/`, `/counter/`, `/more/`).
 * The shell (AppShell, nav, hydration, banners) lives in the ROOT layout so it survives route
 * changes; this layout exists so the four tab routes share a segment (and so a future per-tab
 * `loading.tsx` can be added without touching the root). It adds no markup on purpose.
 */
export default function TabsLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
