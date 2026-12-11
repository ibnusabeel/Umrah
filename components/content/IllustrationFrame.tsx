"use client";

import Image from "next/image";
import { useState } from "react";
import { ImageIcon, type LucideIcon } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import type { TranslateKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export type IllustrationFrameProps = {
  src?: string;
  altKey: TranslateKey;
  aspect?: string;
  fallbackIcon?: LucideIcon;
  fallbackLabelKey: TranslateKey;
  className?: string;
};

/**
 * Editorial illustration frame. With no artwork shipped, the fallback is a designed mihrab
 * composition (arch, lattice, seal) rather than a bare grey placeholder box.
 */
export function IllustrationFrame({
  src,
  altKey,
  aspect = "16 / 10",
  fallbackIcon: FallbackIcon = ImageIcon,
  fallbackLabelKey,
  className,
}: IllustrationFrameProps) {
  const { t } = useI18n();
  const [failed, setFailed] = useState(false);
  const imageSrc = failed ? undefined : src;
  const showFallback = !imageSrc;

  return (
    <div
      data-testid={showFallback ? "illustration-fallback" : "illustration-frame"}
      style={{ aspectRatio: aspect }}
      className={cn("relative w-full overflow-hidden rounded-md bg-[linear-gradient(145deg,var(--c-primary-soft),var(--c-surface-tint))]", className)}
    >
      {imageSrc ? (
        <Image src={imageSrc} alt={t(altKey)} fill sizes="(min-width: 1024px) 720px, 100vw" className="object-cover" onError={() => setFailed(true)} />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 overflow-hidden text-center">
          <span aria-hidden className="absolute -top-1/4 left-1/2 h-[130%] w-[72%] -translate-x-1/2 rounded-t-full border border-primary/20" />
          <span aria-hidden className="absolute -bottom-1/3 left-1/2 size-[85%] -translate-x-1/2 rounded-full border border-gold/35" />
          <span aria-hidden className="absolute inset-0 opacity-[0.16] [background-image:radial-gradient(var(--c-primary)_0.6px,transparent_0.6px)] [background-size:11px_11px]" />
          <span className="relative grid size-9 place-items-center rounded-full border border-line bg-surface text-primary shadow-card">
            <FallbackIcon className="size-4" />
          </span>
          <p className="relative px-2 text-[0.62rem] uppercase tracking-[0.12em] text-text-muted">{t(fallbackLabelKey)}</p>
        </div>
      )}
    </div>
  );
}
