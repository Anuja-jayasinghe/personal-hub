import type { ReactNode } from "react";
import { soft, told } from "@/components/shared/slot";
import { HeroPhoto } from "@/components/vehicles/hero-photo";
import { heroPicture, heroSection, heroWords } from "@/components/vehicles/hero-shape";
import { HeroWords, type HeroText } from "@/components/vehicles/hero-words";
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
  words,
  tabs,
}: {
  vehicle: Pick<Vehicle, "id" | "nickname" | "vehicleType" | "make" | "model" | "coverAttachmentId">;
  /** The photo's small copy, when it is ready. */
  preview?: CoverPreview;
  /** The plate, the name and the lines around it, already worded. */
  words: HeroText;
  /** The Overview / Documents control, or null for a person who only has the Overview. */
  tabs: ReactNode;
}) {
  // The section is taller for a photo, so the whole vehicle fits in it (C437, C438).
  const photo = vehicle.coverAttachmentId;
  return (
    <section aria-label={vehicle.nickname} className={heroSection(photo !== null)}>
      <div className={heroPicture(photo !== null)}>
        {photo ? (
          <HeroPhoto key={photo} id={photo} preview={preview} alt={`${vehicle.nickname} photo`} vehicle={{ id: vehicle.id, vehicleType: vehicle.vehicleType, make: vehicle.make, model: vehicle.model }} />
        ) : (
          <VehicleCover vehicle={vehicle} alt="" renderClassName="max-w-[47.5rem]" className={`absolute inset-0 size-full ${soft} ${told}`} />
        )}
      </div>
      <div className={heroWords(photo !== null)}>
        <HeroWords words={words} tabs={tabs} />
      </div>
    </section>
  );
}
