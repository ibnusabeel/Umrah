"use client";

import { useRef } from "react";
import { useI18n } from "@/components/system/I18nProvider";
import { cn } from "@/lib/utils";
import type { CounterMode } from "@/components/counter/CounterDisplay";

export type CounterTabsProps = {
  mode: CounterMode;
  tawaf: number | null;
  sai: number | null;
  onChange: (mode: CounterMode) => void;
  className?: string;
};

/** Segmented emerald control; values stay visible on both sides. */
export function CounterTabs({ mode, tawaf, sai, onChange, className }: CounterTabsProps) {
  const { t } = useI18n();
  const tawafRef = useRef<HTMLButtonElement>(null);
  const saiRef = useRef<HTMLButtonElement>(null);
  const tabs: CounterMode[] = ["tawaf", "sai"];

  const move = (next: CounterMode) => {
    onChange(next);
    (next === "tawaf" ? tawafRef : saiRef).current?.focus();
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    move(mode === "tawaf" ? "sai" : "tawaf");
  };

  return (
    <div role="tablist" aria-label={t("counter.segment.aria")} onKeyDown={onKeyDown} className={cn("flex rounded-full border border-line bg-surface/70 p-1", className)}>
      {tabs.map((tab) => {
        const active = tab === mode;
        return (
          <button
            key={tab}
            ref={tab === "tawaf" ? tawafRef : saiRef}
            role="tab"
            type="button"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(tab)}
            className={cn(
              "min-h-touch flex-1 rounded-full px-3 text-label transition-colors duration-fast",
              active ? "bg-primary text-primary-foreground" : "text-text-muted hover:text-text",
            )}
          >
            {t(tab === "tawaf" ? "counter.tab.tawaf" : "counter.tab.sai", {
              n: tab === "tawaf" ? (tawaf ?? "-") : (sai ?? "-"),
            })}
          </button>
        );
      })}
    </div>
  );
}
