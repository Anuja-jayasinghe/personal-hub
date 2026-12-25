import Link from "next/link";
import { DaysRing } from "@/components/shared/days-ring";
import { GovPlate } from "@/components/vehicles/gov-plate";
import { NoteVehicle } from "@/components/vehicles/kept-photo";
import type { VehicleNote } from "@/components/vehicles/photo-memory";
import { VehicleCover } from "@/components/vehicles/vehicle-cover";
import { appConfig } from "@/config/app.config";
import type { OwnerDue } from "@/features/reminders/by-owner";
import type { Vehicle } from "@/db/schema";
import type { CoverPreview } from "@/features/vehicles/cover-images";
import { vehiclePath } from "@/features/vehicles/plate";
import { findVehicleType } from "@/features/vehicles/vehicle-type";

/**
 * One vehicle in the list (S.6, C112; design board "Vehicles"): photo first, since most vehicles will
 * have a real photo; the government-style Sri Lankan plate (C130) sits on the photo; then the name, make / model / year and what
 * is due. Without a photo, a drawing that looks like the vehicle (VehicleCover) or the type's icon.
 */
export function VehicleCard({ vehicle, note, preview, due, watched = false, eager = false, density = "few" }: { vehicle: Vehicle; /** What its page's loading screen shows. */ note: VehicleNote; /** The photo's small copy, when it is ready. */ preview?: CoverPreview; due?: OwnerDue; /** It has a date being watched. */ watched?: boolean; eager?: boolean; density?: "few" | "dense"; }) {
  const subtitle = [vehicle.make, vehicle.model, vehicle.year].filter(Boolean).join(" ");
  const type = findVehicleType(appConfig.vehicles.types, vehicle.vehicleType);
  return (
    <li>
      <NoteVehicle path={vehiclePath(vehicle)} note={note} />
      <Link
        href={vehiclePath(vehicle)}
        className="flex h-full flex-col overflow-hidden rounded-[1.25rem] border bg-card text-card-foreground outline-none transition-colors hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-ring"
      >
        <div className="relative">
          <VehicleCover
            vehicle={vehicle}
            preview={preview}
            alt=""
            eager={eager}
            className="vehicle-pic aspect-[16/10] w-full"
            renderClassName="max-w-[42.5rem]"
          />
          {vehicle.registrationNumber ? <GovPlate registration={vehicle.registrationNumber} height={density === "dense" ? 30 : 42} className="absolute bottom-4 left-4 origin-bottom-left max-md:bottom-3 max-md:left-3.5 max-md:scale-[0.905]" /> : null}
        </div>
        <span className={`flex items-center gap-3 ${density === "dense" ? "px-2.5 pt-2.5 pb-3" : "min-h-20 px-5 py-4"}`}>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className={`truncate font-display font-semibold ${density === "dense" ? "text-[0.9375rem]" : "text-xl"}`}>{vehicle.nickname}</span>
            <span className={`truncate font-mono text-label uppercase ${density === "dense" ? "text-[0.625rem]" : "text-xs"}`}>
              {subtitle || type?.label}
              {vehicle.archivedAt ? " · archived" : ""}
            </span>
          </span>
          {due && due.total > 0 ? (
            <span className="flex shrink-0 items-center gap-2">
              <DaysRing days={due.soonest} ofDays={60} size={density === "few" ? 48 : 40} bare label={due.soonest < 0 ? `${-due.soonest} days late` : `${due.soonest} days left`} />
              <span className={`font-mono text-[0.6875rem] ${due.overdue > 0 ? "text-status-overdue" : "text-foreground"}`}>
                {due.overdue > 0 ? `${due.overdue} late` : `${due.total} due`}
              </span>
            </span>
          ) : watched && !vehicle.archivedAt ? (
            <span className="flex shrink-0 items-center gap-2 font-mono text-[0.6875rem] text-muted-foreground">
              <span aria-hidden className="size-2 rounded-full bg-covered" />
              all clear
            </span>
          ) : null}
        </span>
      </Link>
    </li>
  );
}
