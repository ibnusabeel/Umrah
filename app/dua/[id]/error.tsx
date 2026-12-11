"use client";

import { useLanguage } from "@/components/system/use-language";
import { ErrorState } from "@/components/system/ErrorState";
import { routes } from "@/lib/routes";

/** S-6b route load error (DESIGN S-6b: sys.error.* + retry). */
export default function DuaDetailError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useLanguage();
  return (
    <ErrorState
      title={t("sys.error.title")}
      body={t("sys.error.body")}
      retry={{ label: t("action.retry"), onClick: reset }}
      home={{ label: t("sys.error.home"), href: routes.dua }}
    />
  );
}
