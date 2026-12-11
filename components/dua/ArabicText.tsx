import { cn } from "@/lib/utils";

/**
 * C-10 ArabicText (DESIGN §Component library).
 * `dir="rtl" lang="ar"`, Scheherazade New (D-012), right-aligned, wraps, never truncated and never
 * hidden in any UI language (US-4 AC 2/8, US-4 E3). `size` maps to the two deck type tokens.
 *
 * Arabic notes (v2 / D-012):
 * - The shipped face has 400 and 700; `.arabic` binds `font-weight` to `--font-ar-weight` so the
 *   reading weight stays one token. Long-form Arabic sets at 400 and opts into `font-strong` only
 *   for chrome headings, never for scripture.
 * - `overflow-wrap: anywhere` is deliberately NOT used: breaking mid-word inside a cursive run
 *   splits a letter join and produces illegible fragments. `break-words` only breaks at the
 *   long-word limit, and the tokens keep enough leading that descenders are never clipped.
 * - `text-wrap: balance` is also off here — balancing rewraps Arabic lines and can strand a single
 *   word, which is far more disruptive in a cursive script than in Latin.
 */
export type ArabicTextProps = {
  children: string;
  size?: "card" | "detail";
  className?: string;
};

export function ArabicText({ children, size = "card", className }: ArabicTextProps) {
  return (
    <p
      dir="rtl"
      lang="ar"
      data-testid="arabic-text"
      className={cn(
        "arabic max-w-full whitespace-normal break-words [text-wrap:wrap]",
        size === "detail" ? "text-arabic-detail" : "text-arabic-card",
        className,
      )}
    >
      {children}
    </p>
  );
}
