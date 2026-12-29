import { useId } from "react";
import { BikeRender } from "@/components/vehicles/bike-render";
import { CarRender } from "@/components/vehicles/car-render";
import { VehicleTypeIcon } from "@/components/vehicles/vehicle-icons";
import { appConfig } from "@/config/app.config";
import type { Vehicle } from "@/db/schema";
import { vehicleLook } from "@/features/vehicles/vehicle-look";
import { findVehicleType } from "@/features/vehicles/vehicle-type";

export type DrawnVehicle = Pick<Vehicle, "id" | "vehicleType" | "make" | "model">;

/**
 * A drawing that looks like the vehicle (issue #172): the sedan for a car-like type, a superbike, supermoto,
 * commuter bike or scooter picked from the type, make and model (`vehicleLook`), or the type's icon for the
 * rest (bus, three-wheeler...). It fills its box and always fits whole.
 */
export default function VehicleDrawing({ vehicle, renderClassName = "max-w-[31.25rem]" }: { vehicle: DrawnVehicle; /** Size classes of the drawing on its stage. */ renderClassName?: string }) {
  const look = vehicleLook(vehicle);
  // Each drawing has its own names: the page left behind and the loading screen stay in the document, hidden, and
  // a colour named the same there would leave this one without paint.
  const idPrefix = `${useId()}-${vehicle.id}`;
  const type = findVehicleType(appConfig.vehicles.types, vehicle.vehicleType);
  return (
    <div className={`absolute inset-0 flex items-center justify-center ${look.family === "icon" ? "text-muted-foreground" : ""}`} aria-hidden>
      {look.family === "icon" ? (
        <VehicleTypeIcon name={type?.icon} className="size-10" />
      ) : look.family === "car" ? (
        <CarRender idPrefix={idPrefix} className={`size-full ${renderClassName}`} />
      ) : (
        <BikeRender idPrefix={idPrefix} kind={look.family === "scooter" ? "scooter" : look.kind} paint={look.paint} className={`size-full ${renderClassName}`} />
      )}
    </div>
  );
}
