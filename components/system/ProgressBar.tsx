import { cn } from "@/lib/utils";

/**
 * C-27 ProgressBar (DESIGN §Component library).
 * `role="progressbar"` + `aria-valuenow`; the visible "N/M" text is passed in by the caller so
 * screen readers get the deck copy rather than a raw ratio.
 *
 * The ratio drives a hairline fill and the caller's label stays a real, visible text node: screens
 * read the deck copy ("ทำแล้ว 3/8") off this element, so it must not be folded into an `sr-only`
 * duplicate of itself (that empties the visible label and hides the announcement from sighted users
 * who enlarge text via the OS).
 */
export type ProgressBarProps = {
  value: number;
  max: number;
  label: string;
  className?: string;
};

export function ProgressBar({ value, max, label, className }: ProgressBarProps) {
  const pct = max <= 0 ? 0 : Math.max(0, Math.min(100, Math.round((value / max) * 100)));
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={label}
        className="h-1.5 w-full overflow-hidden rounded-full bg-line"
      >
        <div className="h-full rounded-full bg-primary transition-[width] duration-base ease-out" style={{ width: `${pct}%` }} />
      </div>
      <p className="text-caption text-text-muted tnum">{label}</p>
    </div>
  );
}
