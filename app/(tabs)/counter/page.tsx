"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Skeleton } from "@/components/system/Skeleton";
import { CounterScreen } from "@/components/counter/CounterScreen";
import type { CounterMode } from "@/components/counter/CounterDisplay";

function CounterFallback() {
  return (
    <div className="flex flex-col gap-4 pt-2">
      <Skeleton variant="card" />
      <Skeleton variant="card" className="min-h-[13.75rem]" />
    </div>
  );
}

/** Reads `?mode=sai` inside Suspense; static export cannot use a server `searchParams` prop. */
function CounterFromParams() {
  const params = useSearchParams();
  const mode: CounterMode = params.get("mode") === "sai" ? "sai" : "tawaf";
  return <CounterScreen initialMode={mode} />;
}

/** `/counter/` — S-4/S-5 (T-011). */
export default function CounterPage() {
  return (
    <Suspense fallback={<CounterFallback />}>
      <CounterFromParams />
    </Suspense>
  );
}
