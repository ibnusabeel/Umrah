"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Info, X } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import { pendingLangNameKey, pick, toContentLang } from "@/lib/content";
import { termsById } from "@/lib/data";
import type { TermId } from "@/lib/schema-primitives";
import { cn } from "@/lib/utils";

/**
 * C-25 TermTooltip (T-044; DESIGN §Component library C-25; SPEC US-10 AC 1/2/E1/E2/E3).
 *
 * An inline term button with a dotted underline + Info glyph. Activation opens a NON-MODAL
 * popover anchored to the term:
 *   - Esc, the close button, or a tap outside dismisses it and focus returns to the term;
 *   - it flips above when there is no room below, clamps `inset-inline-*` to viewport −16 px,
 *     and becomes a bottom sheet on very short viewports (never clipped at 375 px);
 *   - `aria-describedby` points at a visually-hidden definition so screen readers announce it on
 *     focus; opening also announces `term.opened` politely.
 *
 * The explanation is content: current language with TH fallback + `sys.content.pending`.
 */
export type Rect = { top: number; left: number; width: number; height: number };
export type Viewport = { width: number; height: number };

export type PopoverPosition = { left: number; top: number; width: number; sheet: boolean };

/** Pure positioning (unit-tested): clamp to the viewport, flip above, bottom-sheet fallback. */
export function computePopoverPosition(
  trigger: Rect,
  viewport: Viewport,
  size: { width: number; height: number },
): PopoverPosition {
  const margin = 16;
  const gap = 8;
  const width = Math.min(320, Math.max(0, viewport.width - margin * 2));
  const below = trigger.top + trigger.height + gap;
  const above = trigger.top - gap - size.height;
  const sheet = viewport.height < 420 || (below + size.height > viewport.height - margin && above < margin);

  if (sheet) {
    return {
      left: margin,
      top: Math.max(margin, viewport.height - size.height - margin),
      width,
      sheet: true,
    };
  }

  const centered = trigger.left + trigger.width / 2 - width / 2;
  const left = Math.max(margin, Math.min(centered, viewport.width - margin - width));
  const top = below + size.height <= viewport.height - margin ? below : Math.max(margin, above);
  return { left, top, width, sheet: false };
}

export type TermTooltipProps = {
  termId: TermId;
  /** Visible text of the inline term. Empty in `icon` mode (heading mode: text stays in the heading). */
  displayText: string;
  className?: string;
  /**
   * `inline` (default): the term text itself is the button (body copy).
   * `icon` (B-031, heading mode): the sentence is already rendered as plain text, so only a small
   * Info button is the trigger. Its accessible name comes from `term.trigger` + the term name, so
   * the heading's own accessible name is never replaced by the term.
   */
  variant?: "inline" | "icon";
};

export function TermTooltip({ termId, displayText, className, variant = "inline" }: TermTooltipProps) {
  const { t, lang } = useI18n();
  const contentLang = toContentLang(lang);
  const uid = useId().replace(/:/g, "");
  const descId = `term-${termId}-def-${uid}`;
  const titleId = `term-${termId}-title-${uid}`;
  const popId = `term-${termId}-pop-${uid}`;

  const term = termsById.get(termId);
  const definition = term ? pick(term, "definition", contentLang) : { value: "", pending: false };
  const pendingKey = pendingLangNameKey(contentLang);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<PopoverPosition>({ left: 0, top: 0, width: 288, sheet: false });

  // Measure the rendered popover, then place it. A 0-height measurement (jsdom) falls back to an
  // estimate so the component is still testable without layout.
  useLayoutEffect(() => {
    if (!open) return;
    const trigger = triggerRef.current?.getBoundingClientRect();
    const popover = popoverRef.current?.getBoundingClientRect();
    if (!trigger) return;
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    const size = {
      width: popover?.width || Math.min(320, viewport.width - 32),
      height: popover?.height || 160,
    };
    setPosition(
      computePopoverPosition(
        { top: trigger.top, left: trigger.left, width: trigger.width, height: trigger.height },
        viewport,
        size,
      ),
    );
  }, [open]);

  const close = (returnFocus = true) => {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (popoverRef.current?.contains(target)) return;
      if (triggerRef.current?.contains(target)) return;
      close(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  if (!term) return <span className={className}>{displayText}</span>;

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    close(true);
  };

  const popover =
    open && typeof document !== "undefined"
      ? createPortal(
          <div
            ref={popoverRef}
            id={popId}
            role="dialog"
            aria-modal="false"
            aria-labelledby={titleId}
            data-testid="term-popover"
            data-sheet={position.sheet ? "true" : "false"}
            onKeyDown={onKeyDown}
            style={
              position.sheet
                ? { left: position.left, right: 16, bottom: 16, width: "auto" }
                : { left: position.left, top: position.top, width: position.width }
            }
            className={cn(
              "fixed z-50 rounded-lg bg-surface p-4 text-start shadow-raised",
              position.sheet && "max-h-[60vh] overflow-y-auto",
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <h2 id={titleId} className="text-label font-strong text-text">
                {term.termTH}
              </h2>
              <button
                type="button"
                onClick={() => close(true)}
                aria-label={t("term.dismiss")}
                className="-me-2 -mt-2 grid size-11 shrink-0 place-items-center rounded-full text-text-muted hover:bg-surface-tint"
              >
                <X aria-hidden className="size-4" />
              </button>
            </div>
            <p className="mt-2 text-bodysm text-text">{definition.value}</p>
            {definition.pending && pendingKey ? (
              <p className="mt-2 text-caption text-text-muted">{t("sys.content.pending", { lang: t(pendingKey) })}</p>
            ) : null}
          </div>,
          document.body,
        )
      : null;

  return (
    <span className={cn("inline", className)}>
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={open ? popId : undefined}
        // B-031: in heading mode the trigger sits inside an <h2>, and `aria-describedby` text is
        // folded into the heading's accessible name — a heading named "ฏอวาฟ (3)" would read as
        // "… การเดินเวียนรอบกะอบะฮ์ …". The trigger's own label already says what it explains, so
        // icon mode relies on that label alone.
        aria-describedby={variant === "icon" ? undefined : descId}
        aria-label={variant === "icon" ? t("term.trigger", { term: term.termTH }) : undefined}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={onKeyDown}
        data-testid="term-trigger"
        data-variant={variant}
        data-term={termId}
        className={cn(
          // DESIGN §A11y "Touch: ≥44×44; ≥8px separation" has no inline-control exception, and this
          // button sits inside running prose. The term keeps its typography but the control reserves
          // a real 44px box: an inline-flex box with min-height 44px lets the surrounding line grow
          // by a few pixels instead of shipping a 24px tap target.
          "pointer-events-auto inline-flex min-h-touch items-center gap-0.5 rounded-sm text-inherit",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus",
          variant === "icon"
            ? "ms-1 text-text-muted"
            : "underline decoration-dotted underline-offset-2",
        )}
      >
        {variant === "icon" ? null : displayText}
        <Info aria-hidden className="ms-0.5 inline size-3.5 align-baseline text-text-muted" />
      </button>
      {variant === "icon" ? null : (
        <span id={descId} className="sr-only">
          {definition.value}
        </span>
      )}
      <span role="status" aria-live="polite" className="sr-only">
        {open ? t("term.opened", { explanation: definition.value }) : ""}
      </span>
      {popover}
    </span>
  );
}
