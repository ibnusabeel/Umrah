"use client";

import { useLanguage } from "@/components/system/use-language";
import { ErrorState } from "@/components/system/ErrorState";
import { routes } from "@/lib/routes";

/** S-8 route error (T-031; DESIGN S-8: lessons.error + retry, never a raw error). */
export default function LearnError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useLanguage();
  return (
    <ErrorState
      title={t("lessons.error")}
      body={t("sys.error.body")}
      retry={{ label: t("action.retry"), onClick: reset }}
      home={{ label: t("sys.error.home"), href: routes.home }}
    />
  );
}
