import { PageHeader } from "@/components/shell/page-header";
import { Skeleton } from "@/components/ui/skeleton";

export default function MoreLoading() {
  return (
    <div role="status" aria-label="Loading More" className="flex flex-col gap-5">
      <PageHeader title="More" />
      <div className="divide-y rounded-[1.25rem] border bg-card px-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="flex min-h-[3.625rem] items-center gap-3.5">
            <Skeleton className="size-5 rounded-md" />
            <Skeleton className="h-4 w-32" />
          </div>
        ))}
      </div>
    </div>
  );
}
