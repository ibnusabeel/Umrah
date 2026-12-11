"use client";

import { AlertTriangle, ShieldCheck, Sparkles, type LucideIcon } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import type { Badge } from "@/lib/schema-primitives";
import type { TranslateKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * C-6 StepBadge (DESIGN §Component library; SPEC US-2 AC 2).
 * Exactly one per step. Icon + word — never colour-only. Three variants map to the three deck
 * labels and their token pairs.
 */
const BADGE_MAP: Record<
  Badge,
  { labelKey: TranslateKey; ariaKey: TranslateKey; icon: LucideIcon; className: string }
> = {
  mandatory: {
    labelKey: "badge.mandatory",
    ariaKey: "badge.mandatory.aria",
    icon: ShieldCheck,
    className: "bg-primary-soft text-primary",
  },
  sunnah: {
    labelKey: "badge.sunnah",
    ariaKey: "badge.sunnah.aria",
    icon: Sparkles,
    className: "bg-gold-soft text-gold-ink",
  },
  caution: {
    labelKey: "badge.caution",
    ariaKey: "badge.caution.aria",
    icon: AlertTriangle,
    className: "bg-gold-soft text-gold-ink",
  },
};

export function StepBadge({ kind, className }: { kind: Badge; className?: string }) {
  const { t } = useI18n();
  const entry = BADGE_MAP[kind];
  const Icon = entry.icon;

  return (
    <span
      data-testid="step-badge"
      data-badge={kind}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-bodysm font-semibold",
        entry.className,
        className,
      )}
    >
      <Icon aria-hidden className="size-5" />
      <span>{t(entry.labelKey)}</span>
      <span className="sr-only">{t(entry.ariaKey)}</span>
    </span>
  );
}
