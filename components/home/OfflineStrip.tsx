"use client";

import Link from "next/link";
import { Check, ChevronRight, Download } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import { usePrepStore } from "@/stores/prep";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

/** Quiet offline status line - an action, not another card. */
export function OfflineStrip({ className }: { className?: string }) {
  const { t } = useI18n();
  const status = usePrepStore((s) => s.status);
  const ready = status === "ready";

  return (
    <Link
      href={ready ? routes.offline : routes.prepare}
      data-testid="offline-strip"
      data-state={ready ? "ready" : "not-ready"}
      className={cn(
        "flex min-h-touch items-center gap-3 border-t border-line pt-4 text-caption text-text-muted",
        className,
      )}
    >
      <span className={cn("grid size-7 shrink-0 place-items-center rounded-full", ready ? "bg-primary-soft text-primary" : "bg-gold-soft text-gold-ink")}>
        {ready ? <Check aria-hidden className="size-4" /> : <Download aria-hidden className="size-4" />}
      </span>
      <span className="min-w-0 flex-1 text-balance">
        <span className="font-strong text-text">{ready ? t("home.offline.ready") : t("home.offline.cta")}</span>
        {!ready ? <span className="ms-1.5 text-text-muted">- {t("home.offline.notYet")}</span> : null}
      </span>
      <ChevronRight aria-hidden className="size-4 shrink-0 text-text-muted rtl:-scale-x-100" />
    </Link>
  );
}
