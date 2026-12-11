import type { Lang } from "./i18n";

/**
 * Direction-aware helpers (K-004). All physical left/right logic lives here so components stay
 * logical-property-only. Swipe sign, chevron choice and the "next" direction each read from this.
 */
export const isRtl = (lang: Lang): boolean => lang === "ar";

/** +1 in LTR (content flows to the left); −1 in RTL. Used for the step pager transform sign. */
export const dirSign = (lang: Lang): 1 | -1 => (isRtl(lang) ? -1 : 1);

/** The physical side on which Next sits: inline-end, i.e. right in LTR and left in RTL. */
export const nextSide = (lang: Lang): "right" | "left" => (isRtl(lang) ? "left" : "right");

/**
 * Which step a horizontal gesture selects. The vocabulary is position-based (DESIGN §RTL:
 * "the gesture follows the button you would press"): a swipe toward the Next side advances.
 * `deltaX` is raw pointer movement — positive toward physical right.
 */
export const swipeToStep = (deltaX: number, lang: Lang): "next" | "previous" | null => {
  if (deltaX === 0) return null;
  const towardNextSide = nextSide(lang) === "right" ? deltaX > 0 : deltaX < 0;
  return towardNextSide ? "next" : "previous";
};

/** Keyboard semantics per DESIGN §RTL: ArrowRight targets the control visually on the right. */
export const arrowKeyToStep = (key: "ArrowLeft" | "ArrowRight", lang: Lang): "next" | "previous" => {
  const visualRightIsNext = !isRtl(lang);
  return (key === "ArrowRight") === visualRightIsNext ? "next" : "previous";
};
