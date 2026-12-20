import { PageHeader } from "@/components/shell/page-header";
import { Skeleton } from "@/components/ui/skeleton";

export default function ElectricityLoading() {
  return (
    <div role="status" aria-label="Loading Electricity" className="flex flex-col gap-5">
      <PageHeader title="Electricity" description="See what is left before each meter reaches its limit." />
      <div className="grid gap-4 xl:grid-cols-2">
        <Skeleton className="h-56 rounded-2xl" />
        <Skeleton className="h-56 rounded-2xl" />
      </div>
      <Skeleton className="h-40 rounded-2xl" />
    </div>
  );
}
