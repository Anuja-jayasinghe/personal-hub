import { PageTopBar } from "@/components/shell/page-header";
import { Skeleton } from "@/components/ui/skeleton";

export default function VehicleDetailLoading() {
  return (
    <div role="status" aria-label="Loading vehicle" className="mx-auto flex w-full max-w-[1400px] flex-col gap-5">
      <PageTopBar parent={{ href: "/vehicles", label: "Vehicles" }} />
      <div className="grid overflow-hidden rounded-xl border bg-card md:min-h-[300px] md:grid-cols-2">
        <div className="order-1 aspect-[5/4] md:order-2 md:aspect-auto">
          <Skeleton className="size-full rounded-none" />
        </div>
        <div className="order-2 flex flex-col justify-between gap-5 p-4 md:order-1 md:p-8">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-12 w-2/3" />
          <Skeleton className="h-11 w-36" />
        </div>
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-11 w-32 rounded-lg" />
        <Skeleton className="h-11 w-32 rounded-lg" />
      </div>
      <Skeleton className="h-48 rounded-2xl" />
    </div>
  );
}
