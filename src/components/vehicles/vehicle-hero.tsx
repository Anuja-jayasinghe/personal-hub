import type { ReactNode } from "react";
import { GovPlate } from "@/components/vehicles/gov-plate";
import { VehicleCover } from "@/components/vehicles/vehicle-cover";
import type { Vehicle } from "@/db/schema";

/**
 * The top of a vehicle's page (C263, C272): the plate, the name, make / model / year and the tabs on the
 * left, the photo or drawing on the right. On a phone the picture comes first, the name and plate under
 * it, then the tabs. The picture's box is sized by the card, never by the image, so a slow photo cannot
 * move anything. Pure markup.
 */
export function VehicleHero({
  vehicle,
  subtitle,
  typeLabel,
  tabs,
}: {
  vehicle: Pick<Vehicle, "id" | "nickname" | "registrationNumber" | "fuelType" | "vehicleType" | "make" | "model" | "coverAttachmentId" | "archivedAt">;
  /** Make, model and year, already worded. */
  subtitle: string;
  typeLabel: string | undefined;
  /** The Overview / Documents control, or null for a person who only has the Overview. */
  tabs: ReactNode;
}) {
  const eyebrow = [typeLabel, vehicle.fuelType, vehicle.archivedAt ? "archived" : null].filter(Boolean).join(" · ");
  const plate = vehicle.registrationNumber;
  // A real photo keeps a tall panel, so it is cropped as little as before (VEH-004); a drawing is shallow.
  const hasPhoto = vehicle.coverAttachmentId !== null;
  return (
    <section aria-label={vehicle.nickname} className={`flex flex-col gap-4 md:grid md:gap-0 md:overflow-hidden md:rounded-[1.25rem] md:border md:bg-card ${hasPhoto ? "md:grid-cols-[minmax(0,1fr)_minmax(0,46%)]" : "md:grid-cols-[clamp(20rem,35%,25rem)_minmax(0,1fr)]"}`}>
      <div className={`relative overflow-hidden rounded-[1.125rem] md:order-2 md:aspect-auto md:rounded-none ${hasPhoto ? "aspect-[5/4] md:min-h-[21.25rem] 2xl:min-h-[23.75rem]" : "aspect-[16/10] md:aspect-auto md:min-h-[18.75rem] 2xl:min-h-[23.75rem]"}`}>
        <VehicleCover vehicle={vehicle} alt={`${vehicle.nickname} photo`} priority position="50% 55%" renderClassName="max-w-[47.5rem]" className="absolute inset-0 size-full" />
      </div>
      <div className="flex min-w-0 flex-col gap-5 md:order-1 md:justify-center md:px-[1.875rem] md:py-[1.625rem]">
        {plate ? (
          <div className="hidden md:block">
            <GovPlate registration={plate} height={48} />
          </div>
        ) : null}
        <div className="flex items-end gap-2.5 md:items-center">
          <div className="min-w-0 flex-1">
            {eyebrow ? <p className="mb-1.5 hidden font-mono text-[0.6875rem] tracking-[0.1em] text-label uppercase md:block">{eyebrow}</p> : null}
            <h1 className="font-display text-2xl leading-[1.1] font-semibold break-words md:text-[2.625rem]">{vehicle.nickname}</h1>
            {subtitle ? <p className="mt-1 font-mono text-[0.6875rem] text-muted-foreground uppercase md:font-sans md:text-sm md:normal-case">{subtitle}</p> : null}
          </div>
          {plate ? <GovPlate registration={plate} height={36} className="md:hidden" /> : null}
        </div>
        {tabs}
      </div>
    </section>
  );
}
