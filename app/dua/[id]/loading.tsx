import { Skeleton } from "@/components/system/Skeleton";

/** S-6b route loading state. */
export default function DuaDetailLoading() {
  return (
    <div className="flex flex-col gap-4 pt-2" aria-busy="true">
      <Skeleton lines={1} />
      <div className="rounded-lg bg-surface-tint p-4">
        <Skeleton lines={2} />
      </div>
      <Skeleton lines={3} />
      <div className="h-12 w-40 animate-pulse rounded-md bg-line motion-reduce:animate-none" />
    </div>
  );
}
