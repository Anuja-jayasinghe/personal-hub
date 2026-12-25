import { ChevronRight } from "lucide-react";
import type { Vehicle } from "@/db/schema";

/**
 * The vehicle's details (type, make, model, year, fuel, registration) as a compact card, shut by default: the
 * hero already shows the name and the make / model / year, so this is the full list for when it is wanted.
 * A native <details>, so it needs no script and keeps its own keyboard behaviour.
 */
function Detail({ term, value }: { term: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="font-mono text-[0.625rem] tracking-[0.14em] text-label uppercase">{term}</dt>
      <dd className="text-sm">{value ?? "—"}</dd>
    </div>
  );
}

function Line({ term, value }: { term: string; value: React.ReactNode }) {
  return (
    <div className="flex min-h-9 flex-1 items-center justify-between gap-3 border-t">
      <dt className="text-sm text-muted-foreground">{term}</dt>
      <dd className="min-w-0 truncate text-right text-sm font-medium">{value ?? "—"}</dd>
    </div>
  );
}

/** The same details, always open: a tile of the Overview on a computer (C442). */
export function VehicleDetailsTile({ vehicle, typeLabel }: { vehicle: Vehicle; typeLabel: string | undefined }) {
  return (
    <section aria-label="Vehicle details" className="hidden flex-col rounded-[1.25rem] border bg-card px-5 pt-4 pb-2 lg:flex">
      <h2 className="flex min-h-9 items-center pb-1 text-base font-semibold">Vehicle details</h2>
      <dl className="flex flex-1 flex-col">
        <Line term="Type" value={typeLabel} />
        <Line term="Registration" value={vehicle.registrationNumber} />
        <Line term="Make" value={vehicle.make} />
        <Line term="Model" value={vehicle.model} />
        <Line term="Year" value={vehicle.year} />
        <Line term="Fuel" value={vehicle.fuelType} />
      </dl>
    </section>
  );
}

export function VehicleDetailsCard({ vehicle, typeLabel, className = "" }: { vehicle: Vehicle; typeLabel: string | undefined; className?: string }) {
  return (
    <details className={`group rounded-[1.25rem] border bg-card ${className}`}>
      <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 rounded-[inherit] px-5 text-base md:px-6 outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        <span className="font-semibold">Vehicle details</span>
        <span className="ml-auto truncate text-muted-foreground">{[typeLabel, vehicle.fuelType].filter(Boolean).join(" · ")}</span>
        <ChevronRight aria-hidden className="size-4 text-label transition-transform group-open:rotate-90 motion-reduce:transition-none" />
      </summary>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-4 border-t px-5 py-5 md:px-6">
        <Detail term="Type" value={typeLabel} />
        <Detail term="Registration" value={vehicle.registrationNumber} />
        <Detail term="Make" value={vehicle.make} />
        <Detail term="Model" value={vehicle.model} />
        <Detail term="Year" value={vehicle.year} />
        <Detail term="Fuel" value={vehicle.fuelType} />
      </dl>
    </details>
  );
}
