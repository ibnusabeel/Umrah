import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Skeleton } from "@/components/system/Skeleton";
import { DuaDetailFromParams } from "@/components/dua/DuaDetailFromParams";
import { duaIds, duasById } from "@/lib/data";

/** Every id is known at build time; an unknown id is a 404, never a blank route. */
// `dynamicParams = false` is omitted on purpose: Next 14.2 dev rejects it when
// `output: "export"` is set ("missing exported function generateStaticParams"). The export still
// ships only the ids below and the `notFound()` guard covers everything else.

export function generateStaticParams() {
  return duaIds();
}

function DetailFallback() {
  return (
    <div className="flex flex-col gap-4 pt-2" aria-busy="true">
      <Skeleton lines={1} />
      <Skeleton variant="card" className="min-h-[10rem]" />
      <Skeleton lines={3} />
    </div>
  );
}

/** `/dua/[id]/` — S-6b Du'a detail (T-024). */
export default function DuaDetailPage({ params }: { params: { id: string } }) {
  if (!duasById.has(params.id)) notFound();
  return (
    <Suspense fallback={<DetailFallback />}>
      <DuaDetailFromParams id={params.id} />
    </Suspense>
  );
}
