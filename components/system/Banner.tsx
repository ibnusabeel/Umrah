"use client";

import { X } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import { cn } from "@/lib/utils";

export type BannerKind = "info" | "warning" | "success" | "offline" | "storage";

/**
 * C-23 Banner body (DESIGN §Component library).
 * Role: `alert` only for storage (it affects the counter's guarantee); everything else is a
 * polite `status`. Dismissal state is the caller's — never persisted.
 */
export type BannerProps = {
  kind: BannerKind;
  message: string;
  action?: { label: string; onClick: () => void };
  onDismiss?: () => void;
  className?: string;
};

const TONE: Record<BannerKind, string> = {
  storage: "bg-storage text-storage-ink",
  warning: "bg-gold-soft text-gold-ink",
  info: "bg-sky-soft text-sky-ink",
  success: "bg-primary-soft text-primary",
  offline: "border border-line bg-surface text-text-muted",
};

export function Banner({ kind, message, action, onDismiss, className }: BannerProps) {
  const { t } = useI18n();
  return (
    <div
      role={kind === "storage" ? "alert" : "status"}
      className={cn(
        "mx-gutter mb-2 flex items-start gap-3 rounded-md px-4 py-3 text-bodysm",
        TONE[kind],
        className,
      )}
    >
      <p className="min-w-0 flex-1">{message}</p>
      {action ? (
        <button
          type="button"
          onClick={action.onClick}
          className="min-h-touch shrink-0 rounded-xs px-2 font-strong underline underline-offset-2"
        >
          {action.label}
        </button>
      ) : null}
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label={t("action.close")}
          className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-overlay/10"
        >
          <X aria-hidden className="size-4" />
        </button>
      ) : null}
    </div>
  );
}
