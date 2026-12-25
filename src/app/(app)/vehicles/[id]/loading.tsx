import { PageTopBar } from "@/components/shell/page-header";
import { Skeleton } from "@/components/ui/skeleton";

export default function VehicleDetailLoading() {
  return (
    <div role="status" aria-label="Loading vehicle" className="flex w-full flex-col gap-4">
      <PageTopBar parent={{ href: "/vehicles", label: "Vehicles" }} />
      <div className="flex flex-col gap-4 min-[92rem]:[zoom:1.1] min-[100rem]:[zoom:1.15] min-[108rem]:[zoom:1.2]">
      <Skeleton className="aspect-[16/10] rounded-[1.125rem] md:aspect-auto md:h-[18.75rem] md:rounded-[1.25rem]" />
      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-40 rounded-[1.25rem] md:h-26" />
        ))}
      </div>
      <Skeleton className="h-48 rounded-[1.25rem]" />
      </div>
    </div>
  );
}
