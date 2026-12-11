import { Skeleton } from "@/components/system/Skeleton";

/** S-13 route loading state (T-033): hero, prose list, du'a block. */
export default function PlaceDetailLoading() {
  return (
    <div className="flex flex-col gap-4 pt-2" aria-busy="true">
      <Skeleton lines={1} />
      <Skeleton variant="card" className="min-h-[11.25rem]" />
      <Skeleton lines={3} />
      <Skeleton variant="card" className="min-h-[10rem]" />
    </div>
  );
}
