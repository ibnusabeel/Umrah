"use client";

import { WifiOff } from "lucide-react";
import { useOnline } from "@/components/system/OfflineProvider";
import { useI18n } from "@/components/system/I18nProvider";
import { cn } from "@/lib/utils";

/**
 * S-16 / Home quiet offline chip (T-012). Polite `role="status"` — never assertive (DESIGN
 * §Accessibility: no `aria-live="assertive"` anywhere). Renders nothing while online.
 */
export function OfflineChip({ className }: { className?: string }) {
  const { t } = useI18n();
  const online = useOnline();
  if (online) return null;
  return (
    <p
      role="status"
      className={cn(
        "inline-flex min-h-touch items-center gap-2 rounded-full border border-line bg-surface px-3 text-caption text-text-muted",
        className,
      )}
    >
      <WifiOff aria-hidden className="size-4 shrink-0" />
      <span className="min-w-0">{t("sys.offline.notice")}</span>
    </p>
  );
}
