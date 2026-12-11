"use client";

import { useLanguage } from "@/components/system/use-language";
import { ErrorState } from "@/components/system/ErrorState";
import { routes } from "@/lib/routes";

/** S-14 route error (T-034; DESIGN S-14: conditions.error + retry). */
export default function RulesError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useLanguage();
  return (
    <ErrorState
      title={t("conditions.error")}
      body={t("sys.error.body")}
      retry={{ label: t("action.retry"), onClick: reset }}
      home={{ label: t("sys.error.home"), href: routes.home }}
    />
  );
}
