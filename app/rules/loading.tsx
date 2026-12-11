import { Skeleton } from "@/components/system/Skeleton";

/** S-14 route loading state (T-034). */
export default function RulesLoading() {
  return (
    <div className="flex flex-col gap-4 pt-2" aria-busy="true">
      <Skeleton lines={1} className="w-1/3" />
      <Skeleton variant="card" className="min-h-[6rem]" />
      <Skeleton variant="card" className="min-h-[6rem]" />
      <Skeleton variant="card" className="min-h-[6rem]" />
    </div>
  );
}
