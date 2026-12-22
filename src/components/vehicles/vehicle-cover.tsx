import { BikeRender } from "@/components/vehicles/bike-render";
import { CarRender } from "@/components/vehicles/car-render";
import { VehicleTypeIcon } from "@/components/vehicles/vehicle-icons";
import { VehicleCoverPhoto } from "./vehicle-cover-photo";
import { appConfig } from "@/config/app.config";
import type { Vehicle } from "@/db/schema";
import { vehicleLook } from "@/features/vehicles/vehicle-look";
import { findVehicleType } from "@/features/vehicles/vehicle-type";

const STAGE = "bg-[radial-gradient(120%_80%_at_50%_65%,color-mix(in_oklab,var(--foreground)_8%,var(--deepest))_0%,var(--deepest)_62%)]";

/**
 * The vehicle's cover photo (through the signed-link route); without one, a drawing that looks like
 * the vehicle (issue #172): the sedan for a car-like type, a superbike, supermoto, commuter bike or
 * scooter picked from the type, make and model (`vehicleLook`), or the type's icon for the rest
 * (bus, three-wheeler...), on the deep stage.
 */
export function VehicleCover({
  vehicle,
  alt,
  className = "",
  priority = false,
  eager = false,
  position,
  renderClassName = "w-full",
}: {
  vehicle: Pick<Vehicle, "id" | "coverAttachmentId" | "vehicleType" | "make" | "model">;
  alt: string;
  className?: string;
  /** The page's main image (the vehicle hero): load it at once and first, instead of lazily. */
  priority?: boolean;
  eager?: boolean;
  /** CSS object-position of a photo, to keep the vehicle in a crop (the owner's photos are portrait). */
  position?: string;
  /** Size classes of the drawing on its stage (default: the stage's width). */
  renderClassName?: string;
}) {
  const look = vehicleLook(vehicle);
  const idPrefix = `render-${vehicle.id}`;
  const type = findVehicleType(appConfig.vehicles.types, vehicle.vehicleType);

  return (
    <div className={`relative overflow-hidden ${STAGE} ${className}`}>
      <div className={`absolute inset-0 flex justify-center ${look.family === "icon" ? "items-center text-muted-foreground" : "items-end"}`} aria-hidden>
        {look.family === "icon" ? (
          <VehicleTypeIcon name={type?.icon} className="size-10" />
        ) : look.family === "car" ? (
          <CarRender idPrefix={idPrefix} className={renderClassName} />
        ) : (
          <BikeRender idPrefix={idPrefix} kind={look.family === "scooter" ? "scooter" : look.kind} paint={look.paint} className={renderClassName} />
        )}
      </div>
      {vehicle.coverAttachmentId ? (
        <VehicleCoverPhoto key={vehicle.coverAttachmentId}
          src={`/files/${vehicle.coverAttachmentId}?cover=${priority ? "hero" : "card"}`}
          alt={alt} eager={eager} priority={priority} position={position}
        />
      ) : null}
    </div>
  );
}
