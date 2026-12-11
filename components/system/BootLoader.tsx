"use client";

import { useEffect } from "react";
import { BrandMark } from "@/components/system/BrandMark";
import { Skeleton } from "@/components/system/Skeleton";
import { useOnline } from "@/components/system/OfflineProvider";
import { useI18n } from "@/components/system/I18nProvider";
import { LANGS, dictionaries } from "@/lib/i18n";
import { useDelayedFlag } from "@/lib/use-delayed-flag";

export function BootLoader() {
  const { t } = useI18n();
  const online = useOnline();
  const slow = useDelayedFlag(true, 5000);

  return (
    <div className="flex flex-col gap-5 px-gutter pt-8">
      <div role="status" aria-live="polite" className="flex flex-col items-center gap-3">
        <BrandMark size="lg" className="text-primary" />
        <p className="boot-label text-body text-text-muted">
          {LANGS.map((lang) => (
            <span key={lang} data-boot-lang={lang} lang={lang}>{dictionaries[lang]["app.loading"]}</span>
          ))}
        </p>
        {slow ? <span className="mt-1 text-caption text-text-muted">{t("app.loading.slow")}</span> : null}
      </div>
      {!online ? <p className="text-center text-caption text-text-muted">{t("sys.offline.notice")}</p> : null}
      <Skeleton variant="card" className="min-h-[20rem] rounded-xl" />
      <div className="grid grid-cols-2 gap-3">
        <Skeleton variant="card" className="min-h-[9rem]" />
        <Skeleton variant="card" className="min-h-[9rem]" />
      </div>
    </div>
  );
}
