import { PageTopBar } from "@/components/shell/page-header";
import { Skeleton } from "@/components/ui/skeleton";

export default function VehicleDetailLoading() {
  return (
    <div role="status" aria-label="Loading vehicle" className="mx-auto flex w-full max-w-[1400px] flex-col gap-4">
      <PageTopBar parent={{ href: "/vehicles", label: "Vehicles" }} />
      <Skeleton className="aspect-[16/10] rounded-[18px] md:aspect-auto md:h-[300px] md:rounded-[20px]" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-40 rounded-[20px] md:h-26" />
        ))}
      </div>
      <Skeleton className="h-48 rounded-[20px]" />
    </div>
  );
}
