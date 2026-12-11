import { Skeleton } from "@/components/system/Skeleton";

/** S-8 route loading state (T-031): two card skeletons, never a blank list. */
export default function LearnLoading() {
  return (
    <div className="flex flex-col gap-4 pt-2" aria-busy="true">
      <Skeleton lines={1} className="w-1/3" />
      <Skeleton variant="card" className="min-h-[13.75rem]" />
      <Skeleton variant="card" className="min-h-[13.75rem]" />
    </div>
  );
}
