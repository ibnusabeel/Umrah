"use client";

import Link from "next/link";
import { ArrowUpRight, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type BigActionCardProps = {
  title: string;
  subtitle?: ReactNode;
  icon: LucideIcon;
  href: string;
  emphasis?: "default" | "hero" | "dark" | "wide" | "wide-alt";
  className?: string;
};

/**
 * One action tile in the home path.
 *
 * v3: every tile is a flat solid cut from the page — 1px coloured edge, hard offset shelf on hover,
 * and an icon well that is a real surface rather than a tint. The 'dark' tile is the counter: the
 * one action the user returns to seven times, so it gets the night room and a brass icon.
 */
export function BigActionCard({ title, subtitle, icon: Icon, href, emphasis = "default", className }: BigActionCardProps) {
  const dark = emphasis === "dark";
  const wide = emphasis === "wide" || emphasis === "wide-alt";
  const hero = emphasis === "hero";

  if (wide) {
    return (
      <Link
        href={href}
        className={cn(
          "card-lift group col-span-2 flex min-h-[4.75rem] items-center gap-3 rounded-lg border border-line bg-surface px-4 py-3 text-text shadow-card",
          emphasis === "wide-alt" && "bg-surface-tint",
          className,
        )}
      >
        <span
          aria-hidden
          className={cn(
            "grid size-11 shrink-0 place-items-center rounded-sm border",
            emphasis === "wide-alt" ? "border-line bg-surface text-primary-ink" : "border-line bg-gold-soft text-gold-ink",
          )}
        >
          <Icon className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-label font-strong">{title}</span>
          {subtitle ? <span className="mt-0.5 block text-caption text-text-muted">{subtitle}</span> : null}
        </span>
        <ArrowUpRight
          aria-hidden
          className="size-4 shrink-0 text-text-muted transition-transform duration-fast group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:-scale-x-100"
        />
      </Link>
    );
  }

  return (
    <Link
      href={href}
      className={cn(
        "card-lift group relative flex min-h-[8.75rem] flex-col justify-between overflow-hidden rounded-lg border p-4 shadow-card",
        dark
          ? "border-hairline-gold bg-brand text-brand-ink shadow-brand"
          : hero
            ? "border-line-strong bg-primary-soft text-text"
            : "border-line bg-surface text-text",
        className,
      )}
    >
      <span
        className={cn(
          "grid size-10 place-items-center rounded-sm border",
          dark
            ? "border-brand-line bg-night text-lamp"
            : hero
              ? "border-line-strong bg-surface text-primary-ink"
              : "border-line bg-gold-soft text-gold-ink",
        )}
      >
        <Icon className="size-[1.15rem]" aria-hidden />
      </span>
      <span className="mt-4 block text-h3">{title}</span>
      {subtitle ? (
        <span className={cn("mt-1 block text-caption", dark ? "text-brand-ink-muted" : "text-text-muted")}>{subtitle}</span>
      ) : null}
      <span
        aria-hidden
        className={cn(
          "absolute end-3.5 top-3.5 grid size-7 place-items-center rounded-full",
          dark ? "text-lamp" : "text-text-muted",
        )}
      >
        <ArrowUpRight className="size-4 rtl:-scale-x-100" />
      </span>
      {dark ? <span aria-hidden className="absolute -end-8 -top-10 size-32 rounded-full border border-brand-ring" /> : null}
    </Link>
  );
}
