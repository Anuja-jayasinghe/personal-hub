import { PageHeader } from "@/components/shell/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import "./vehicle-grid.css";

export default function VehiclesLoading() {
  return (
    <div role="status" aria-label="Loading Vehicles" className="flex flex-col gap-5">
      <PageHeader title="Vehicles" />
      <ul className="vehicle-grid vehicle-grid--balanced vehicle-grid--rows">
        {Array.from({ length: 8 }, (_, index) => (
          <li key={index} className="overflow-hidden rounded-[1.25rem] border bg-card">
            <Skeleton className="vehicle-pic aspect-[16/10] w-full rounded-none" />
            <div className="flex flex-col min-h-20 justify-center gap-2 px-5 py-4">
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-3 w-4/5" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
