"use client";

import { Bookmark } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import { selectIsDuaBookmarked, useBookmarksStore } from "@/stores/bookmarks";
import { cn } from "@/lib/utils";

export type DuaBookmarkButtonProps = {
  duaId: string;
  duaTitle: string;
  variant?: "pill" | "icon";
  className?: string;
};

/**
 * Accessible toggle control for saving/unsaving a du'a (`ub.bookmarks.v1`).
 * Sits outside `<Link>` surfaces so tapping never triggers accidental navigation,
 * and meets the 44×44 CSS px touch-target contract in both `pill` and `icon` variants.
 */
export function DuaBookmarkButton({
  duaId,
  duaTitle,
  variant = "pill",
  className,
}: DuaBookmarkButtonProps) {
  const { t } = useI18n();
  const saved = useBookmarksStore(selectIsDuaBookmarked(duaId));
  const toggleDua = useBookmarksStore((state) => state.toggleDua);

  const ariaLabel = saved
    ? t("dua.bookmark.aria.remove", { title: duaTitle })
    : t("dua.bookmark.aria.add", { title: duaTitle });

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={() => toggleDua(duaId)}
        aria-pressed={saved}
        aria-label={ariaLabel}
        data-testid="dua-bookmark"
        data-dua-bookmark={duaId}
        className={cn(
          "grid size-11 shrink-0 place-items-center rounded-full border shadow-card transition-[translate,background-color,color,border-color] duration-fast active:translate-y-px motion-reduce:translate-y-0",
          saved
            ? "border-gold bg-gold-soft text-gold-ink hover:bg-gold-soft"
            : "border-border bg-surface text-text hover:bg-surface-tint",
          className,
        )}
      >
        <Bookmark aria-hidden className={cn("size-5", saved && "fill-current")} />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => toggleDua(duaId)}
      aria-pressed={saved}
      aria-label={ariaLabel}
      data-testid="dua-bookmark"
      data-dua-bookmark={duaId}
      className={cn(
        "inline-flex min-h-touch min-w-touch shrink-0 items-center gap-1.5 rounded-full border px-3 text-caption font-strong transition-[transform,background-color,border-color,color] duration-fast active:scale-[.97] motion-reduce:transform-none",
        saved
          ? "border-gold bg-gold-soft text-gold-ink"
          : "border-line bg-surface text-text-soft hover:border-line-strong hover:bg-surface-tint hover:text-text",
        className,
      )}
    >
      <Bookmark aria-hidden className={cn("size-4 shrink-0", saved && "fill-current")} />
      <span>{saved ? t("dua.bookmark.saved") : t("dua.bookmark.add")}</span>
    </button>
  );
}
