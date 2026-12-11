/**
 * Counter policy truth table (TASKS §Cross-cutting 1) — D-004 ruled `boundariesOnly` by the client
 * on 2026-10-19. Every −1 from 2..6 decrements immediately; 7→6 and 1→0 confirm first.
 */
import { describe, expect, it } from "vitest";
import { counterConfig } from "@/lib/config";
import {
  canDecrement,
  canIncrement,
  decrement,
  decrementOfferable,
  increment,
  reset,
  shouldConfirm,
} from "@/lib/counter";

describe("counterConfig", () => {
  it("ships the client's D-004 ruling", () => {
    expect(counterConfig.confirmPolicy).toBe("boundariesOnly");
    expect(counterConfig.cap).toBe(7);
  });
});

describe("shouldConfirm — boundariesOnly (shipped)", () => {
  const policy = "boundariesOnly" as const;
  it("confirms across a completion boundary", () => {
    expect(shouldConfirm(7, policy)).toBe(true); // 7→6
    expect(shouldConfirm(1, policy)).toBe(true); // 1→0
  });
  it("does not confirm from 2..6", () => {
    for (const value of [2, 3, 4, 5, 6]) expect(shouldConfirm(value, policy), `value ${value}`).toBe(false);
  });
  it("never asks at 0 or above the cap", () => {
    expect(shouldConfirm(0, policy)).toBe(false);
    expect(shouldConfirm(8, policy)).toBe(false);
  });
});

// D-004 (client ruling): confirmOnMaintained is a dormant alternate policy and is deliberately
// not asserted here — the shipped contract is boundariesOnly, so 2..6 must decrement immediately.

describe("increment / decrement / reset", () => {
  it("never exceeds 7 and reports atCap without changing the value", () => {
    expect(increment(6)).toEqual({ value: 7, changed: true, atCap: false });
    expect(increment(7)).toEqual({ value: 7, changed: false, atCap: true });
  });
  it("decrements to 5 from 6 and to 0 from 1", () => {
    expect(decrement(6)).toEqual({ value: 5, changed: true, atZero: false });
    expect(decrement(1)).toEqual({ value: 0, changed: true, atZero: false });
  });
  it("never goes below 0", () => {
    expect(decrement(0)).toEqual({ value: 0, changed: false, atZero: true });
  });
  it("offers −1 at every value 1..7 — including 7 (D-008) — and never at 0", () => {
    expect(decrementOfferable(0)).toBe(false);
    for (const value of [1, 2, 3, 4, 5, 6, 7]) expect(decrementOfferable(value), `value ${value}`).toBe(true);
  });
  it("canIncrement is false only at the cap", () => {
    expect(canIncrement(6)).toBe(true);
    expect(canIncrement(7)).toBe(false);
    expect(canDecrement(1)).toBe(true);
    expect(canDecrement(0)).toBe(false);
  });
  it("reset yields 0", () => {
    expect(reset()).toBe(0);
  });
});
