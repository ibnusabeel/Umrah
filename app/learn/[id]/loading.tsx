import { Skeleton } from "@/components/system/Skeleton";

/** S-9 route loading state (T-031): title, hero frame, prose. */
export default function LessonLoading() {
  return (
    <div className="flex flex-col gap-4 pt-2" aria-busy="true">
      <Skeleton lines={1} />
      <Skeleton variant="card" className="min-h-[11.25rem]" />
      <Skeleton lines={4} />
    </div>
  );
}
