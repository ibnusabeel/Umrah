"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

export type BigCounterButtonProps = {
  label: string;
  ariaLabel: string;
  onPress: () => void;
};

/**
 * Tactile brass counting disc; it sits in the counter's brand field.
 *
 * v2: the disc is clay — a gold-soft face, a 6px canvas-coloured gap ring and an inset shadow that
 * reads as pressed-in rather than floating. The ink is `gold-ink`, not the dark brand green: gold-soft
 * flips to a deep bronze in dark mode, and dark-on-dark ink measured 1.18:1 there.
 */
export function BigCounterButton({ label, ariaLabel, onPress }: BigCounterButtonProps) {
  const reduceMotion = useReducedMotion();
  const [popKey, setPopKey] = useState(0);

  const press = () => {
    setPopKey((key) => key + 1);
    onPress();
  };

  return (
    <div className="relative -mt-11 flex justify-center">
      <motion.button
        type="button"
        aria-label={ariaLabel}
        onClick={press}
        whileTap={reduceMotion ? undefined : { scale: 0.96 }}
        transition={{ type: "spring", stiffness: 320, damping: 30 }}
        className="relative grid size-[9.75rem] place-items-center rounded-full border-[6px] border-bg bg-gold-soft text-gold-ink shadow-counter"
      >
        <span
          aria-hidden
          className="pointer-events-none absolute inset-1 rounded-full border border-gold"
        />
        <span aria-hidden className="pointer-events-none absolute -inset-2 rounded-full border border-hairline-gold" />
        <span aria-hidden className="relative flex flex-col items-center gap-0.5">
          <span data-testid="counter-plus-one" className="text-h1 font-display leading-none tnum">+1</span>
          <span className="text-bodysm font-strong">{label}</span>
        </span>
        <AnimatePresence>
          {!reduceMotion && popKey > 0 ? (
            <motion.span
              key={popKey}
              aria-hidden
              initial={{ opacity: 0, y: 0 }}
              animate={{ opacity: [0, 1, 0], y: -52 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              className="pointer-events-none absolute inset-x-0 top-8 text-h2"
            >
              +1
            </motion.span>
          ) : null}
        </AnimatePresence>
      </motion.button>
    </div>
  );
}
