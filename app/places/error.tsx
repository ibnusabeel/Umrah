"use client";

import { useLanguage } from "@/components/system/use-language";
import { ErrorState } from "@/components/system/ErrorState";
import { routes } from "@/lib/routes";

/** S-12 route error (T-033; DESIGN S-12: sys.error.* + retry). */
export default function PlacesError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useLanguage();
  return (
    <ErrorState
      title={t("sys.error.title")}
      body={t("sys.error.body")}
      retry={{ label: t("action.retry"), onClick: reset }}
      home={{ label: t("sys.error.home"), href: routes.home }}
    />
  );
}
