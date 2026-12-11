import type { ConfirmPolicy } from "./config";

/**
 * Pure counter reducer + confirm policy (ARCH §Data flow 2).
 * Contract:
 *   - value clamps to 0..cap; increment at cap returns atCap and does NOT change the value.
 *   - decrement is only ever called after the UI has resolved the policy question.
 *   - `shouldConfirm` decides whether −1 needs an explicit confirmation *before* decrementing:
 *       boundariesOnly        → only across a completion boundary: 7→6 and 1→0
 *       confirmOnMaintained   → every −1 that leaves a maintained count (2..6), plus 7→6 and 1→0
 *     −1 is offered at every value 1..7, INCLUDING the cap (D-008; SPEC.md:181 and the WC-2
 *     proof `7 → −1 (confirm) → 6 → reload → 6`). At 7 it confirms 7→6; it is disabled at 0.
 *     `SPEC.md:175`'s "tap again → stays at 7" governs +1 only.
 */
export const counterCap = 7;

export const canIncrement = (value: number): boolean => value < counterCap;
export const canDecrement = (value: number): boolean => value > 0;
/** −1 is offered at 1..7 (D-008); only 0 disables it. */
export const decrementOfferable = (value: number): boolean => value > 0;

export function shouldConfirm(value: number, policy: ConfirmPolicy): boolean {
  if (value <= 0 || value > counterCap) return false;
  const crossesBoundary = value === counterCap || value === 1;
  if (policy === "boundariesOnly") return crossesBoundary;
  return true; // confirmOnMaintained: 1..6 all require confirmation
}

export type IncrementResult = { value: number; changed: boolean; atCap: boolean };
export type DecrementResult = { value: number; changed: boolean; atZero: boolean };

export function increment(value: number, cap: number = counterCap): IncrementResult {
  if (value >= cap) return { value: cap, changed: false, atCap: true };
  const next = Math.max(0, value) + 1;
  return { value: next, changed: true, atCap: false };
}

export function decrement(value: number, cap: number = counterCap): DecrementResult {
  if (value <= 0) return { value: 0, changed: false, atZero: true };
  return { value: Math.min(value, cap) - 1, changed: true, atZero: false };
}

export const reset = (): 0 => 0;
