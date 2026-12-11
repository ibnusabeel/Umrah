"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, House, MoreHorizontal, PlusCircle, type LucideIcon } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import { BrandMark } from "@/components/system/BrandMark";
import { routes } from "@/lib/routes";
import type { TranslateKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export type NavKey = "home" | "guide" | "counter" | "more";

type NavItem = { key: NavKey; href: string; labelKey: TranslateKey; icon: LucideIcon };

export const NAV_ITEMS: readonly NavItem[] = [
  { key: "home", href: routes.home, labelKey: "nav.home", icon: House },
  { key: "guide", href: routes.guide(), labelKey: "nav.guide", icon: BookOpen },
  { key: "counter", href: routes.counter(), labelKey: "nav.counter", icon: PlusCircle },
  { key: "more", href: routes.more, labelKey: "nav.more", icon: MoreHorizontal },
];

export function activeTab(pathname: string | null | undefined): NavKey | null {
  if (!pathname || pathname === "/") return "home";
  if (pathname.startsWith("/guide")) return "guide";
  if (pathname.startsWith("/counter")) return "counter";
  if (
    pathname.startsWith("/more") ||
    pathname.startsWith("/settings") ||
    pathname.startsWith("/qa") ||
    pathname.startsWith("/learn") ||
    pathname.startsWith("/places") ||
    pathname.startsWith("/rules") ||
    pathname.startsWith("/janazah") ||
    pathname.startsWith("/dua")
  ) {
    return "more";
  }
  return null;
}

/** Floating dock on phones; quiet vertical rail from 1024px. */
export function BottomNav() {
  const pathname = usePathname();
  const { t } = useI18n();
  const active = activeTab(pathname);

  return (
    <nav
      aria-label={t("app.name")}
      className="fixed inset-x-4 bottom-[max(12px,env(safe-area-inset-bottom))] z-nav rounded-xl border border-brand-line bg-brand shadow-brand lg:hidden"
    >
      <ul className="mx-auto flex max-w-content items-stretch px-1.5">
        {NAV_ITEMS.map(({ key, href, labelKey, icon: Icon }) => {
          const isActive = active === key;
          return (
            <li key={key} className="flex-1">
              <Link
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex min-h-[4.25rem] min-w-touch flex-col items-center justify-center gap-1 px-1 py-2 text-caption transition-colors duration-fast",
                  isActive ? "text-lamp" : "text-brand-ink-muted hover:text-brand-ink",
                )}
              >
                {/* v3: the dock is the night room. The active tab is a lit brass pill on it, so the
                    current destination is the one warm thing in an otherwise quiet row. */}
                <span
                  className={cn(
                    "grid size-9 place-items-center rounded-full transition-all duration-fast",
                    isActive && "bg-lamp text-brand-deep shadow-press",
                  )}
                >
                  <Icon aria-hidden className="size-[1.3rem]" strokeWidth={isActive ? 2.2 : 1.8} />
                </span>
                <span className={cn("leading-none", isActive && "font-semibold")}>{t(labelKey)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** ≥1024px navigation rail: brand at the top, generous hit areas, no card-like rows. */
export function NavRail() {
  const pathname = usePathname();
  const { t } = useI18n();
  const active = activeTab(pathname);

  return (
    <nav
      aria-label={t("app.name")}
      className="sticky top-0 hidden h-dvh w-rail shrink-0 flex-col border-e border-brand-line bg-brand px-5 py-7 text-brand-ink lg:flex"
    >
      <Link href={routes.home} aria-label={t("app.name")} className="mb-10 flex items-center gap-3 px-2">
        <BrandMark />
        <span className="min-w-0">
          <span aria-hidden className="block text-label font-strong tracking-label text-brand-ink">Umrah Buddy</span>
          <span aria-hidden className="mt-0.5 block truncate text-caption text-brand-ink-muted">{t("app.tagline")}</span>
        </span>
      </Link>
      <ul className="flex flex-col gap-1.5">
        {NAV_ITEMS.map(({ key, href, labelKey, icon: Icon }) => {
          const isActive = active === key;
          return (
            <li key={key}>
              <Link
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex min-h-comfortable items-center gap-3 rounded-full px-4 py-2 text-label transition-colors duration-fast",
                  isActive
                    ? "bg-night font-semibold text-lamp"
                    : "text-brand-ink-muted hover:bg-night hover:text-brand-ink",
                )}
              >
                <Icon aria-hidden className="size-5" />
                <span>{t(labelKey)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-auto px-3 text-caption leading-relaxed text-brand-ink-muted">{t("disclaimer.short")}</p>
    </nav>
  );
}
