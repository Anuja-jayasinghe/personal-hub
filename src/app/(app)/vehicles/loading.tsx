import { PageHeader } from "@/components/shell/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import "./vehicle-grid.css";

export default function VehiclesLoading() {
  return (
    <div role="status" aria-label="Loading Vehicles" className="flex flex-col gap-5">
      <PageHeader title="Vehicles" description="Services, licence and insurance renewals, and notes." />
      <ul className="vehicle-grid vehicle-grid--balanced">
        {Array.from({ length: 4 }, (_, index) => (
          <li key={index} className="overflow-hidden rounded-xl border bg-card">
            <Skeleton className="aspect-[16/10] rounded-none" />
            <div className="flex flex-col gap-2 p-3">
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-3 w-4/5" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
