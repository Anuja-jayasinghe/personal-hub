import type { ReactNode } from "react";
import { GovPlate } from "@/components/vehicles/gov-plate";
import { HeroPhoto } from "@/components/vehicles/hero-photo";
import { heroPicture, heroSection, heroWords } from "@/components/vehicles/hero-shape";
import { VehicleCover } from "@/components/vehicles/vehicle-cover";
import type { Vehicle } from "@/db/schema";
import type { CoverPreview } from "@/features/vehicles/cover-images";

/**
 * The top of a vehicle's page (C263, C272): the plate, the name, make / model / year and the tabs on the
 * left; on the right a drawing, or the photo, blending into the dark behind the words (C438). On a phone the picture
 * comes first, the name and plate under it, then the tabs. The picture's box is sized by the card, never by the image, so a slow photo cannot
 * move anything. Pure markup.
 */
export function VehicleHero({
  vehicle,
  preview,
  subtitle,
  typeLabel,
  tabs,
}: {
  vehicle: Pick<Vehicle, "id" | "nickname" | "registrationNumber" | "fuelType" | "vehicleType" | "make" | "model" | "coverAttachmentId" | "archivedAt">;
  /** The photo's small copy, when it is ready. */
  preview?: CoverPreview;
  /** Make, model and year, already worded. */
  subtitle: string;
  typeLabel: string | undefined;
  /** The Overview / Documents control, or null for a person who only has the Overview. */
  tabs: ReactNode;
}) {
  const eyebrow = [typeLabel, vehicle.fuelType, vehicle.archivedAt ? "archived" : null].filter(Boolean).join(" · ");
  const plate = vehicle.registrationNumber;
  // The section is taller for a photo, so the whole vehicle fits in it (C437, C438).
  const photo = vehicle.coverAttachmentId;
  return (
    <section aria-label={vehicle.nickname} className={heroSection(photo !== null)}>
      <div className={heroPicture(photo !== null)}>
        {photo ? (
          <HeroPhoto key={photo} id={photo} preview={preview} alt={`${vehicle.nickname} photo`} vehicle={{ id: vehicle.id, vehicleType: vehicle.vehicleType, make: vehicle.make, model: vehicle.model }} />
        ) : (
          <VehicleCover vehicle={vehicle} alt="" renderClassName="max-w-[47.5rem]" className="absolute inset-0 size-full" />
        )}
      </div>
      <div className={heroWords(photo !== null)}>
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
