import * as React from "react";
import { cn } from "@/lib/utils";

/** shadcn/ui Input — 48px tall, visible label supplied by the caller (C-13 rule). */
const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      ref={ref}
      className={cn(
        "flex min-h-touch w-full rounded-sm border border-border bg-surface px-3 py-2 text-body text-text placeholder:text-text-muted focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-50",
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = "Input";

export { Input };
