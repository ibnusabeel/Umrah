/**
 * v3 Noor motion constants.
 *
 * The app has one motion language: things arrive from slightly below, settle fast, and never
 * bounce. Movement explains where a thing came from (a new page, the next step, the number that
 * just changed) and nothing else — decoration that only moves to look busy is left out.
 */
export const MOTION = {
  ease: "power3.out",
  easeSoft: "power2.out",
  page: 0.42,
  reveal: 0.6,
  stagger: 0.055,
} as const;

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** GSAP is loaded on the client only, so the first paint never waits for it. */
export async function loadGsap() {
  const mod = await import("gsap");
  return mod.gsap;
}
