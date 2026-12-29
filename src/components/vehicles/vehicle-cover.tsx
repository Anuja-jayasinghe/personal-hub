import type { CoverPreview } from "@/features/vehicles/cover-images";
import VehicleDrawing, { type DrawnVehicle } from "./vehicle-drawing";
import { VehicleCoverPhoto } from "./vehicle-cover-photo";

/**
 * The vehicle's picture in the list (its own page has HeroPhoto): the cover photo, or a drawing for a vehicle
 * without one. A vehicle with a photo never shows the drawing first (C439).
 */
export function VehicleCover({
  vehicle,
  preview,
  alt,
  className = "",
  eager = false,
  renderClassName,
}: {
  vehicle: DrawnVehicle & { coverAttachmentId: string | null };
  /** The photo's small copy, when it is ready. */
  preview?: CoverPreview;
  alt: string;
  className?: string;
  eager?: boolean;
  /** Size classes of the drawing on its stage (default: as wide as the list's board allows). */
  renderClassName?: string;
}) {
  const { id, vehicleType, make, model, coverAttachmentId } = vehicle;
  const drawn = { id, vehicleType, make, model };
  return (
    <div className={`relative overflow-hidden bg-[#050505] ${className}`}>
      {coverAttachmentId ? (
        <VehicleCoverPhoto key={coverAttachmentId} id={coverAttachmentId} tiny={preview?.tiny} alt={alt} eager={eager} vehicle={drawn} renderClassName={renderClassName} />
      ) : (
        <VehicleDrawing vehicle={drawn} renderClassName={renderClassName} />
      )}
    </div>
  );
}
