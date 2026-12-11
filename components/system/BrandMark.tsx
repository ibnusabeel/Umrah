import { cn } from "@/lib/utils";

/**
 * The Umrah Buddy mark: a simplified Kaaba inside a qiblah arch. It stays legible at the 32px
 * mobile size, and its solid geometry also works as an app icon without relying on a wordmark.
 */
export function BrandMark({ className, size = "md" }: { className?: string; size?: "sm" | "md" | "lg" }) {
  const box = size === "sm" ? "size-8" : size === "lg" ? "size-14" : "size-10";
  return (
    <span aria-hidden className={cn("relative grid shrink-0 place-items-center", box, className)}>
      <span className="absolute inset-[4%] rounded-[30%_30%_22%_22%] bg-brand shadow-brand" />
      <span className="absolute inset-x-[19%] bottom-[18%] top-[24%] rounded-[8%] border border-brand-line bg-brand-deep" />
      <span className="absolute inset-x-[15%] top-[36%] h-[10%] bg-gold" />
      <span className="absolute left-1/2 top-[15%] size-[13%] -translate-x-1/2 rounded-full bg-gold" />
    </span>
  );
}
