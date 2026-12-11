import { Skeleton } from "@/components/system/Skeleton";

/** S-3 route loading state (DESIGN rev9: title line + 3 text lines + gap-text line; no audio button). */
export default function GuideLoading() {
  return (
    <div className="flex flex-col gap-4 pt-2" aria-busy="true">
      <Skeleton lines={1} />
      <div className="rounded-lg border border-line bg-surface p-6 shadow-card">
        <Skeleton lines={1} className="w-1/3" />
        <div className="mt-3">
          <Skeleton lines={3} />
        </div>
        <div className="mt-4">
          <Skeleton lines={1} />
        </div>
      </div>
    </div>
  );
}
