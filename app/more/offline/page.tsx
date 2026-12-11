"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import { AppBar } from "@/components/system/AppBar";
import { Skeleton } from "@/components/system/Skeleton";
import { InstallHint } from "@/components/offline/InstallHint";
import { usePrepStore } from "@/stores/prep";
import { PREP_COUNTS, createBrowserPrepEnv, probeManifest, type ManifestProbe } from "@/lib/prep";
import { routes } from "@/lib/routes";

/**
 * S-16 Offline status (T-042; DESIGN S-16; SPEC US-9; debate-4 C-1).
 *
 * A stored `ready` is never trusted on its own: on mount this screen probes every manifest URL
 * with `caches.match` under a bounded budget. Only a probe that completed and found nothing may
 * downgrade to `prep.partial`; a timeout is "checking" and never tells a prepared pilgrim they are
 * not ready (DATA-MODEL §8.4 probe contract).
 *
 * **No audio in v1 (D-010):** the readiness summary and the missing list cover screens and text
 * only. The audio section/missing keys never render (D-010).
 */
export default function OfflineStatusPage() {
  const { t } = useI18n();
  const storeStatus = usePrepStore((s) => s.status);
  const storeMissing = usePrepStore((s) => s.missing);
  const doneAt = usePrepStore((s) => s.doneAt);
  const env = useMemo(() => createBrowserPrepEnv(), []);
  const [probe, setProbe] = useState<ManifestProbe | null>(null);

  useEffect(() => {
    let cancelled = false;
    void probeManifest({ env, perUrlTimeoutMs: 1000, concurrency: 6 }).then((result) => {
      if (!cancelled) setProbe(result);
    });
    return () => {
      cancelled = true;
    };
  }, [env]);

  const effective =
    probe?.outcome === "partial" ? "partial" : probe?.outcome === "ready" ? "ready" : storeStatus;
  const missing = probe?.outcome === "partial" ? probe.missing : storeMissing;
  const checking = probe === null;

  return (
    <div className="flex flex-col gap-4 pt-2">
      <AppBar titleKey="sys.offlineStatus.title" back backHref={routes.more} />

      <section
        data-reveal
        data-testid="offline-status"
        data-state={checking ? "checking" : effective}
        aria-busy={checking}
        className="rounded-md border border-line bg-surface p-4 shadow-card"
      >
        {checking ? (
          <Skeleton lines={2} />
        ) : (
          <>
            <p className="text-body text-text">
              {effective === "ready"
                ? t("sys.offlineStatus.body.ready")
                : effective === "partial"
                  ? t("sys.offlineStatus.body.partial")
                  : t("sys.offlineStatus.body.none")}
            </p>
            <p className="mt-2 text-label text-text">
              {t("prep.coverage", { duas: PREP_COUNTS.duas, places: PREP_COUNTS.places, lessons: PREP_COUNTS.lessons })}
            </p>
            {effective === "ready" && doneAt ? (
              <p data-testid="offline-done-at" className="mt-1 text-caption text-text-muted">
                {t("prep.doneAt", { date: formatDate(doneAt) })}
              </p>
            ) : null}
            {effective === "ready" ? (
              <p role="status" className="mt-2 text-label font-strong text-primary">
                {t("prep.done")}
              </p>
            ) : null}
          </>
        )}
      </section>

      {!checking && effective === "partial" ? (
        <section data-testid="offline-missing" data-reveal className="rounded-md border border-gold bg-gold-soft px-4 py-3 text-gold-ink">
          <h2 className="text-label font-strong">{t("prep.partial")}</h2>
          <ul className="mt-2 space-y-1 text-bodysm">
            {missing.dua > 0 ? <li>{t("prep.missing.dua", { n: missing.dua })}</li> : null}
            {missing.places > 0 ? <li>{t("prep.missing.section", { section: t("prep.section.places") })}</li> : null}
            {missing.lessons > 0 ? <li>{t("prep.missing.section", { section: t("prep.section.lessons") })}</li> : null}
            {missing.routes > 0 ? <li>{t("prep.missing.section", { section: t("prep.section.home") })}</li> : null}
          </ul>
        </section>
      ) : null}

      <Link
        href={routes.prepare}
        data-testid="offline-prepare-cta"
        className="flex min-h-primary items-center justify-center gap-2 rounded-md bg-primary px-4 text-label text-primary-foreground shadow-shelf active:translate-y-[2px] active:shadow-none"
      >
        <Download aria-hidden className="size-5" />
        {t("prep.start")}
      </Link>

      <InstallHint />
    </div>
  );
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  try {
    return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
  } catch {
    return value;
  }
}
