import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * `cn` must know our custom `fontSize` keys. Without this, tailwind-merge guesses that
 * `text-label`/`text-body` are text *colours* and drops them when they appear next to
 * `text-text`, which silently removes the rev10 size and weight (the exact failure the
 * computed-weight gate exists to catch).
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        {
          text: [
            "counter",
            "display",
            "h1",
            "h2",
            "h3",
            "reading",
            "body",
            "bodysm",
            "label",
            "caption",
            "arabic-card",
            "arabic-detail",
            "plus1",
          ],
        },
      ],
    },
  },
});

/** shadcn/ui `cn` — merges conditional classes and resolves Tailwind conflicts. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
