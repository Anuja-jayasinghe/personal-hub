import { PageHeader } from "@/components/shell/page-header";
import { Skeleton } from "@/components/ui/skeleton";

export default function MoreLoading() {
  return (
    <div role="status" aria-label="Loading More" className="flex flex-col gap-5">
      <PageHeader title="More" />
      <Skeleton className="min-h-20 rounded-xl" />
      <div className="divide-y divide-raised rounded-xl border bg-card px-4">
        {Array.from({ length: 5 }, (_, index) => (
          <div key={index} className="flex min-h-14 items-center gap-3">
            <Skeleton className="size-5 rounded-md" />
            <Skeleton className="h-4 w-32" />
          </div>
        ))}
      </div>
    </div>
  );
}
