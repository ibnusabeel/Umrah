"use client";

import type { ReactNode } from "react";
import type { ScenePreset } from "@/lib/three/builders";
import { SanctuaryScene } from "@/components/three/SanctuaryScene";
import { cn } from "@/lib/utils";

type Props = {
  preset: ScenePreset;
  /** One Arabic word, large and faint, as the art direction's watermark. Decorative only. */
  arabic: string;
  kicker?: string;
  title?: string;
  children?: ReactNode;
  tall?: boolean;
  progress?: number;
  step?: number;
  total?: number;
  className?: string;
};

/**
 * A dark night-room band that carries a 3D object and the page's opening line. It never repeats
 * the page's <h1>: the title here is either the tab name the header already shows, or omitted.
 */
export function SceneBanner({ preset, arabic, kicker, title, children, tall, progress, step, total, className }: Props) {
  return (
    <div
      className={cn(
        "relative isolate overflow-hidden rounded-lg border border-hairline-gold bg-brand text-brand-ink shadow-shelf",
        tall ? "min-h-[13rem]" : "min-h-[8.25rem]",
        className,
      )}
    >
      <SanctuaryScene preset={preset} quality="band" progress={progress} step={step} total={total} />
      <div aria-hidden="true" className="scene-veil absolute inset-0" />
      <span
        aria-hidden="true"
        dir="rtl"
        className="arabic pointer-events-none absolute -top-2 end-1 select-none text-[4rem] leading-none text-lamp opacity-20"
      >
        {arabic}
      </span>
      <div className={cn("relative flex flex-col justify-end gap-1 p-4", tall ? "min-h-[13rem] pt-24" : "min-h-[8.25rem] pt-16")}>
        {kicker ? <p className="text-caption font-strong uppercase tracking-[0.16em] text-brand-ink-muted">{kicker}</p> : null}
        {title ? <p className="text-h3 text-brand-ink">{title}</p> : null}
        {children}
      </div>
    </div>
  );
}
