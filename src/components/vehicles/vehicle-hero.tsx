import type { ReactNode } from "react";
import { GovPlate } from "@/components/vehicles/gov-plate";
import { HeroPhoto } from "@/components/vehicles/hero-photo";
import { VehicleCover } from "@/components/vehicles/vehicle-cover";
import type { Vehicle } from "@/db/schema";

/**
 * The top of a vehicle's page (C263, C272): the plate, the name, make / model / year and the tabs on the
 * left; on the right a drawing, or the photo, blending into the dark behind the words (C438). On a phone the picture
 * comes first, the name and plate under it, then the tabs. The picture's box is sized by the card, never by the image, so a slow photo cannot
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
  // The section is taller for a photo, so the whole vehicle fits in it (C437, C438).
  const hasPhoto = vehicle.coverAttachmentId !== null;
  return (
    <section
      aria-label={vehicle.nickname}
      className={`relative flex flex-col gap-4 md:gap-0 md:overflow-hidden md:rounded-[1.25rem] md:border md:bg-[#050505] ${hasPhoto ? "md:min-h-[26rem] md:justify-center min-[92rem]:min-h-[28rem]" : "md:grid md:grid-cols-[clamp(20rem,35%,25rem)_minmax(0,1fr)]"}`}
    >
      <div className={`relative overflow-hidden ${hasPhoto ? "-mx-4 aspect-square md:absolute md:inset-0 md:mx-0 md:aspect-auto" : "aspect-[16/10] rounded-[1.125rem] md:order-2 md:aspect-auto md:min-h-[18.75rem] md:rounded-none"}`}>
        {hasPhoto ? (
          <HeroPhoto key={vehicle.coverAttachmentId} src={`/files/${vehicle.coverAttachmentId}?cover=hero`} alt={`${vehicle.nickname} photo`}>
            <div className="absolute inset-0 md:left-[38%]">
              <VehicleCover vehicle={{ ...vehicle, coverAttachmentId: null }} alt="" renderClassName="max-w-[47.5rem]" className="size-full" />
            </div>
          </HeroPhoto>
        ) : (
          <VehicleCover vehicle={vehicle} alt="" renderClassName="max-w-[47.5rem]" className="absolute inset-0 size-full" />
        )}
      </div>
      <div className={`relative flex min-w-0 flex-col gap-5 md:order-1 md:justify-center md:px-[1.875rem] md:py-[1.625rem] ${hasPhoto ? "md:w-[42%]" : ""}`}>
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
