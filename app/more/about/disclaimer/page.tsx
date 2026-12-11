"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import { routes } from "@/lib/routes";

/** S-15 placeholder (T-013): the verbatim C-3.5 disclaimer in the current UI language. */
export default function DisclaimerPage() {
  const { t, dir } = useI18n();
  return (
    <div className="flex flex-col gap-4 pt-2">
      <Link
        href={routes.more}
        className="inline-flex min-h-touch w-fit items-center gap-1 text-label text-primary underline underline-offset-2"
      >
        <ChevronLeft aria-hidden className="size-4 rtl:-scale-x-100" />
        {t("action.back")}
      </Link>
      <h1 className="text-h2 text-text">{t("disclaimer.title")}</h1>
      <p className="max-w-prose text-body text-text" dir={dir}>
        {t("disclaimer.full")}
      </p>
    </div>
  );
}
