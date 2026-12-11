"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * shadcn/ui Button (copied-in source, ARCH §Styling). Variants map to DESIGN tokens only:
 * primary = filled --c-primary (on-primary text), outline = --c-line boundary, ghost = text
 * action. Sizes honour the touch rules: default ≥--tap-chip, lg ≥--tap-primary, icon ≥--tap-min.
 * v2: pill geometry and the 600 weight token, so the label weight follows the script.
 */
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-label font-strong transition-[background-color,transform,box-shadow] duration-fast active:scale-[.97] motion-reduce:transform-none focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-focus disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow-card hover:bg-primary-ink",
        outline: "border border-line-strong bg-surface text-primary-ink hover:bg-primary-soft",
        ghost: "text-primary-ink hover:bg-primary-soft",
        destructive: "bg-danger text-bg hover:opacity-90",
        link: "text-primary underline underline-offset-4",
      },
      size: {
        default: "min-h-chip px-4 py-2",
        sm: "min-h-touch px-3",
        lg: "min-h-primary px-6 text-body",
        icon: "size-11",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
