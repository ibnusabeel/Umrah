"use client";

import { useI18n } from "@/components/system/I18nProvider";
import { SITUATION, type Situation } from "@/lib/schema-primitives";
import type { TranslateKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export const SITUATION_LABEL: Record<Situation, TranslateKey> = {
  tawaf: "dua.situation.tawaf",
  sai: "dua.situation.sai",
  zamzam: "dua.situation.zamzam",
  "entering-masjid": "dua.situation.enterMasjid",
  talbiyah: "dua.situation.talbiyah",
  "black-stone": "dua.situation.blackStone",
  safa: "dua.situation.safa",
  maqam: "dua.situation.maqam",
  "after-umrah": "dua.situation.afterUmrah",
  travel: "dua.situation.travel",
  mustajab: "dua.situation.mustajab",
  heart: "dua.situation.heart",
  forgiveness: "dua.situation.forgiveness",
};

export type SituationFilter = Situation | "all";
export type SituationChipsProps = { value: SituationFilter; onChange: (next: SituationFilter) => void; className?: string };

export function SituationChips({ value, onChange, className }: SituationChipsProps) {
  const { t } = useI18n();

  return (
    <div data-testid="situation-chips" role="group" aria-label={t("dua.title")} className={cn("-mx-gutter flex gap-2 overflow-x-auto px-gutter pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden", className)}>
      <Chip selected={value === "all"} onClick={() => onChange("all")} label={t("dua.situation.all")} />
      {SITUATION.filter((situation) => !["mustajab", "heart", "forgiveness"].includes(situation)).map((situation) => (
        <Chip key={situation} selected={value === situation} onClick={() => onChange(situation)} label={t(SITUATION_LABEL[situation])} />
      ))}
    </div>
  );
}

function Chip({ selected, onClick, label }: { selected: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-touch shrink-0 items-center rounded-full border px-4 text-bodysm font-strong transition-[transform,background-color,border-color] duration-fast active:scale-[.97] motion-reduce:transform-none",
        selected
          ? "border-primary bg-primary text-primary-foreground shadow-card"
          : "border-line bg-surface/70 text-text-soft hover:border-line-strong hover:text-text",
      )}
    >
      {label}
    </button>
  );
}






