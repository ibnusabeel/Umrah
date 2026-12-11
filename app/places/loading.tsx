import { Skeleton } from "@/components/system/Skeleton";

/** S-12 route loading state (T-033): a 1/2-column card skeleton grid. */
export default function PlacesLoading() {
  return (
    <div className="flex flex-col gap-4 pt-2" aria-busy="true">
      <Skeleton lines={1} className="w-1/3" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Skeleton variant="card" className="min-h-[15rem]" />
        <Skeleton variant="card" className="min-h-[15rem]" />
      </div>
    </div>
  );
}
