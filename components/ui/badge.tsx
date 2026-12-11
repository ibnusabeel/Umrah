import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * shadcn/ui Badge. Tones map to C-6 StepBadge's verified pairs (icon + word, never colour-only —
 * the icon/word is added by the caller): mandatory = primary-soft/primary, sunnah = gold-soft/gold-ink,
 * caution = gold-soft/gold-ink. Pastel tokens never carry text (DESIGN A-4).
 */
const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-caption font-strong focus:outline-none",
  {
    variants: {
      tone: {
        mandatory: "bg-primary-soft text-primary",
        sunnah: "bg-gold-soft text-gold-ink",
        caution: "bg-gold-soft text-gold-ink",
        info: "bg-sky-soft text-sky-ink",
        neutral: "bg-surface-tint text-text-muted",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, tone, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}

export { Badge, badgeVariants };
