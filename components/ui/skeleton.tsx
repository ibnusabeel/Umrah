"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/** shadcn/ui Skeleton primitive — shimmers only when motion is allowed (DESIGN reduced-motion). */
function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div aria-hidden className={cn("animate-pulse rounded-xs bg-line motion-reduce:animate-none", className)} {...props} />;
}

export { Skeleton };
