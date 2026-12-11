"use client";

import { useLanguage } from "@/components/system/use-language";
import { ErrorState } from "@/components/system/ErrorState";

/**
 * Route error boundary (DESIGN §Error boundary; NFR-8).
 * `error.tsx` receives no context provider (AppShell may itself have crashed), so copy is read
 * from the dictionary via the persisted language (no telemetry — NFR-10). Banned generic strings
 * are never used; progress survives because it lives in localStorage, independent of this boundary.
 */
export default function RouteError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useLanguage();
  return (
    <ErrorState
      title={t("sys.error.title")}
      body={t("sys.error.body")}
      retry={{ label: t("action.retry"), onClick: reset }}
      home={{ label: t("sys.error.home") }}
    />
  );
}
