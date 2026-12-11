"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Skeleton } from "@/components/system/Skeleton";
import { GuideScreen } from "@/components/guide/GuideScreen";

function GuideFallback() {
  return (
    <div className="flex flex-col gap-4 pt-2" aria-busy="true">
      <Skeleton lines={1} />
      <Skeleton variant="card" className="min-h-[15rem]" />
      <Skeleton variant="card" className="min-h-[6rem]" />
    </div>
  );
}

/** `?step=n` is read inside Suspense: static export has no server `searchParams` prop. */
function GuideFromParams() {
  const params = useSearchParams();
  return <GuideScreen stepParam={params.get("step")} />;
}

/** `/guide/` — S-3/S-3c (T-022). */
export default function GuidePage() {
  return (
    <Suspense fallback={<GuideFallback />}>
      <GuideFromParams />
    </Suspense>
  );
}
