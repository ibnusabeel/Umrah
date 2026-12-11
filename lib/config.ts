/**
 * App-level configuration constants (TASKS.md §Cross-cutting decisions 1).
 * D-004 was ruled by the client on 2026-10-19: `boundariesOnly` — the −1 control confirms only
 * when it would cross a completion boundary (7→6 and 1→0). −1 from 2..6 decrements immediately.
 * NEVER change this default without the PO/CEO decision id. Tests assert the SHIPPED
 * `boundariesOnly` truth table; `confirmOnMaintained` is a dormant alternate (D-004) and is
 * deliberately not asserted (B-020 / debate-8).
 */
export type ConfirmPolicy = "boundariesOnly" | "confirmOnMaintained";

export const counterConfig = {
  confirmPolicy: "boundariesOnly" satisfies ConfirmPolicy,
  /** Tawaf rounds and sa'i trips; the same cap for both. */
  cap: 7,
} as const;

/** UI languages in display order; Thai is the default for a fresh install (SPEC US-10). */
export const defaultLanguage = "th" as const;
export const defaultTheme = "system" as const;
