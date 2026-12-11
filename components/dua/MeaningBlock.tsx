import { cn } from "@/lib/utils";

/**
 * C-11 MeaningBlock (DESIGN §Component library).
 *
 * Shows the meaning of a du'a in the current UI language. Until v2 this primitive also rendered a
 * Latin transliteration ("ถอดเสียง") next to it; the redesign drops that entirely — a
 * transliteration is neither the Arabic text nor a translation, and showing it beside the Arabic
 * invites the reader to recite the Latin instead. The label stays always visible so this block can
 * never be mistaken for the Arabic recitation.
 */
export type MeaningBlockProps = {
  label: string;
  text: string;
  /** BCP-47 tag for the text itself (the meaning follows the UI language). */
  textLang?: string;
  className?: string;
};

export function MeaningBlock({ label, text, textLang, className }: MeaningBlockProps) {
  return (
    <div data-testid="meaning-block" className={cn("flex flex-col gap-1", className)}>
      <h3 className="text-caption font-strong uppercase tracking-label text-text-muted">{label}</h3>
      <p lang={textLang} className="max-w-[var(--measure-body)] text-body text-text text-pretty">
        {text}
      </p>
    </div>
  );
}
