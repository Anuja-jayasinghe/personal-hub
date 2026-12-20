import { Skeleton } from "@/components/ui/skeleton";

/**
 * Fallback for routes without their own loading view. Keep it quiet and content-shaped; feature routes
 * provide their own heading and destination-specific skeleton.
 */
export default function Loading() {
  return (
    <div role="status" aria-label="Loading page" className="flex flex-col gap-5">
      <Skeleton className="h-9 w-44" />
      <Skeleton className="h-44 rounded-3xl" />
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
      </div>
      <span className="sr-only">Loading page</span>
    </div>
  );
}
