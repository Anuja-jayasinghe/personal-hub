import { PageTopBar } from "@/components/shell/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { PAGE_ZOOM, TILE_ROW } from "@/components/vehicles/hero-shape";
import { VehicleHeroLoading } from "@/components/vehicles/vehicle-hero-loading";

export default function VehicleDetailLoading() {
  return (
    <div role="status" aria-label="Loading vehicle" className="flex w-full flex-col gap-4">
      <PageTopBar parent={{ href: "/vehicles", label: "Vehicles" }} />
      <div className={`flex flex-col gap-4 ${PAGE_ZOOM}`}>
      <VehicleHeroLoading />
      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-40 rounded-[1.25rem] md:h-26 xl:h-[5.375rem]" />
        ))}
      </div>
      <div className="grid gap-3 md:gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <Skeleton className={`h-48 rounded-[1.25rem] xl:h-auto ${TILE_ROW}`} />
        <Skeleton className="hidden rounded-[1.25rem] lg:block" />
        <Skeleton className="hidden rounded-[1.25rem] xl:block" />
      </div>
      </div>
    </div>
  );
}
