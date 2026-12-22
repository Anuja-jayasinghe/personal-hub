import { PageTopBar } from "@/components/shell/page-header";
import { Skeleton } from "@/components/ui/skeleton";

export default function VehicleDetailLoading() {
  return (
    <div role="status" aria-label="Loading vehicle" className="mx-auto flex w-full max-w-[1400px] flex-col gap-4">
      <PageTopBar parent={{ href: "/vehicles", label: "Vehicles" }} />
      <Skeleton className="aspect-[16/10] rounded-[18px] md:aspect-auto md:h-[270px] md:rounded-[20px]" />
      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-24 rounded-[20px]" />
        ))}
      </div>
      <Skeleton className="h-48 rounded-[20px]" />
    </div>
  );
}
