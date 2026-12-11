"use client";

import * as React from "react";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import { cn } from "@/lib/utils";

/** shadcn/ui Switch (Radix). Used for settings-like toggles only — the guide "done" toggle is a
 *  Checkbox-style `aria-pressed` button (DESIGN A-07), never this.
 *  The thumb offset is the one place a physical transform is unavoidable (Radix positions a span);
 *  mirrored explicitly with `rtl:` so the control follows direction. Settings is Wave 1+, unused here. */
const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root>
>(({ className, ...props }, ref) => (
  <SwitchPrimitive.Root
    ref={ref}
    className={cn(
      "peer inline-flex h-7 w-12 shrink-0 items-center rounded-full border border-border transition-colors duration-fast data-[state=checked]:bg-primary data-[state=unchecked]:bg-surface-tint focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-50",
      className,
    )}
    {...props}
  >
    <SwitchPrimitive.Thumb className="pointer-events-none block size-5 rounded-full bg-surface shadow-card transition-transform duration-fast data-[state=checked]:translate-x-5 data-[state=unchecked]:translate-x-1 rtl:data-[state=checked]:-translate-x-1 rtl:data-[state=unchecked]:-translate-x-5" />
  </SwitchPrimitive.Root>
));
Switch.displayName = SwitchPrimitive.Root.displayName;

export { Switch };
