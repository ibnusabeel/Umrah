"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/system/I18nProvider";
import type { TranslateKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export type AppBarProps = {
  titleKey?: TranslateKey;
  title?: string;
  subtitle?: React.ReactNode;
  back?: boolean;
  backLabel?: string;
  backHref?: string;
  onBack?: () => void;
  right?: React.ReactNode;
  sticky?: boolean;
  titleAs?: "h1" | "div";
  className?: string;
};

export function AppBar({
  titleKey,
  title,
  subtitle,
  back = false,
  backLabel,
  backHref,
  onBack,
  right,
  sticky = true,
  titleAs = "h1",
  className,
}: AppBarProps) {
  const router = useRouter();
  const { t } = useI18n();
  const label = titleKey ? t(titleKey) : title;

  const goBack = () => {
    if (onBack) onBack();
    else if (backHref) router.push(backHref);
    else if (typeof window !== "undefined" && window.history.length > 1) router.back();
    else router.push("/");
  };

  const titleNode =
    titleAs === "h1" ? (
      <h1 className="min-w-0 truncate text-h2 text-text">{label}</h1>
    ) : (
      <div className="min-w-0 truncate text-h2 text-text">{label}</div>
    );

  return (
    <header
      className={cn(
        "z-10 flex min-h-sticky-bar items-center gap-3 border-b border-line bg-bg px-gutter pt-[calc(env(safe-area-inset-top)+0.5rem)] pb-2",
        sticky && "sticky top-0",
        className,
      )}
    >
      {back ? (
        <button
          type="button"
          onClick={goBack}
          aria-label={backLabel ?? t("action.back")}
          className="grid size-11 shrink-0 place-items-center rounded-full border border-border bg-surface text-text shadow-card transition-[translate,background-color,color] duration-fast hover:bg-surface-tint active:translate-y-px motion-reduce:translate-y-0"
        >
          <ArrowLeft aria-hidden className="size-5 rtl:-scale-x-100" />
        </button>
      ) : null}
      <div className="min-w-0 flex-1">
        {label ? titleNode : null}
        {subtitle ? <p className="mt-0.5 truncate text-caption text-text-muted">{subtitle}</p> : null}
      </div>
      {right ? <div className="flex shrink-0 items-center gap-2">{right}</div> : null}
    </header>
  );
}

