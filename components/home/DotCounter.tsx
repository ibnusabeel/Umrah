import { cn } from "@/lib/utils";

export function DotCounter({ value, total = 7, size = "sm", className }: { value: number; total?: number; size?: "sm" | "md"; className?: string }) {
  const filled = Math.max(0, Math.min(total, value));
  return (
    <span aria-hidden className={cn("inline-flex items-center gap-1.5", className)}>
      {Array.from({ length: total }, (_, index) => (
        <span key={index} className={cn("rounded-full transition-colors", size === "sm" ? "size-1.5" : "size-2", index < filled ? "bg-gold" : "bg-[color:rgba(255,250,240,.22)]")} />
      ))}
    </span>
  );
}
