"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/system/I18nProvider";
import { Banner } from "@/components/system/Banner";
import { isStorageFailed, onStorageFailure, storageAvailable } from "@/lib/storage";

/**
 * S-22 Storage-unavailable banner (global, rendered by AppShell).
 * Once per session unless a retry fails again (`sys.storage.retry` → re-detect).
 * The counter keeps working in memory; this banner only explains why the number may not survive.
 */
export function StorageBanner() {
  const { t } = useI18n();
  const [failed, setFailed] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    setFailed(isStorageFailed());
    return onStorageFailure((nowFailed) => {
      setFailed(nowFailed);
      if (nowFailed) setDismissed(false);
    });
  }, []);

  if (!failed || dismissed) return null;
  return (
    <div className="pt-2">
      <Banner
        kind="storage"
        message={t("sys.storage.unavailable")}
        action={{
          label: t("sys.storage.retry"),
          onClick: () => {
            const ok = storageAvailable();
            setFailed(!ok);
            if (ok) setDismissed(true);
          },
        }}
        onDismiss={() => setDismissed(true)}
      />
    </div>
  );
}
