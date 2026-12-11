import { cn } from "@/lib/utils";

/**
 * C-16 Skeleton (DESIGN §Component library).
 * Always `aria-hidden`; the container that owns the loading state sets `aria-busy="true"`
 * (AppShell does this globally while prefs hydrate).
 */
export type SkeletonProps = {
  variant?: "text" | "card";
  lines?: number;
  className?: string;
};

export function Skeleton({ variant = "text", lines = 1, className }: SkeletonProps) {
  if (variant === "card") {
    return (
      <div aria-hidden className={cn("rounded-lg bg-surface p-6 shadow-card", className)}>
        <div className="h-5 w-1/2 animate-pulse rounded-xs bg-line" />
        <div className="mt-3 h-4 w-full animate-pulse rounded-xs bg-line" />
        <div className="mt-2 h-4 w-5/6 animate-pulse rounded-xs bg-line" />
      </div>
    );
  }
  return (
    <div aria-hidden className={cn("flex flex-col gap-2", className)}>
      {Array.from({ length: lines }, (_, i) => (
        <div
          key={i}
          className={cn(
            "h-4 animate-pulse rounded-xs bg-line motion-reduce:animate-none",
            i === lines - 1 ? "w-4/5" : "w-full",
          )}
        />
      ))}
    </div>
  );
}
