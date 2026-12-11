"use client";

import { useLanguage } from "@/components/system/use-language";
import { ErrorState } from "@/components/system/ErrorState";
import { routes } from "@/lib/routes";

/** S-13 route error (T-033; DESIGN S-13: place.error + retry). */
export default function PlaceDetailError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useLanguage();
  return (
    <ErrorState
      title={t("place.error")}
      body={t("sys.error.body")}
      retry={{ label: t("action.retry"), onClick: reset }}
      home={{ label: t("sys.error.home"), href: routes.places }}
    />
  );
}
