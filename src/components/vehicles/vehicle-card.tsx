import Link from "next/link";
import { DaysRing } from "@/components/shared/days-ring";
import { GovPlate } from "@/components/vehicles/gov-plate";
import { VehicleCover } from "@/components/vehicles/vehicle-cover";
import { appConfig } from "@/config/app.config";
import type { OwnerDue } from "@/features/reminders/by-owner";
import type { Vehicle } from "@/db/schema";
import { vehiclePath } from "@/features/vehicles/plate";
import { findVehicleType } from "@/features/vehicles/vehicle-type";

/**
 * One vehicle in the list (S.6, C112; design board "Vehicles"): photo first, since most vehicles will
 * have a real photo; the government-style Sri Lankan plate (C130) sits on the photo; then the name, make / model / year and what
 * is due. Without a photo, a drawing that looks like the vehicle (VehicleCover) or the type's icon.
 */
export function VehicleCard({ vehicle, due, watched = false, eager = false, density = "few" }: { vehicle: Vehicle; due?: OwnerDue; /** It has a date being watched. */ watched?: boolean; eager?: boolean; density?: "few" | "balanced" | "dense" }) {
  const subtitle = [vehicle.make, vehicle.model, vehicle.year].filter(Boolean).join(" ");
  const type = findVehicleType(appConfig.vehicles.types, vehicle.vehicleType);
  return (
    <li>
      <Link
        href={vehiclePath(vehicle)}
        className="flex h-full flex-col overflow-hidden rounded-xl border bg-card text-card-foreground outline-none transition-colors hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-ring"
      >
        <div className="relative">
          <VehicleCover
            vehicle={vehicle}
            alt=""
            eager={eager}
            className={`aspect-[16/10] w-full ${density === "few" ? "md:aspect-[2/1]" : ""}`}
          />
          {vehicle.registrationNumber ? <GovPlate registration={vehicle.registrationNumber} height={density === "dense" ? 30 : density === "balanced" ? 36 : 44} className="absolute bottom-2.5 left-2.5 sm:bottom-3 sm:left-3" /> : null}
        </div>
        <span className={`flex items-center gap-3 ${density === "dense" ? "px-2.5 pt-2.5 pb-3" : density === "balanced" ? "px-3 pt-3 pb-3.5" : "px-4 pt-3.5 pb-4"}`}>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className={`truncate font-display font-semibold tracking-tight ${density === "dense" ? "text-base" : density === "balanced" ? "text-lg" : "text-xl"}`}>{vehicle.nickname}</span>
            <span className={`truncate font-mono tracking-wide text-label uppercase ${density === "dense" ? "text-[9px]" : "text-[10.5px]"}`}>
              {[subtitle, type?.label].filter(Boolean).join(" · ")}
              {vehicle.archivedAt ? " · archived" : ""}
            </span>
          </span>
          {due && due.total > 0 ? (
            <span className="flex shrink-0 items-center gap-2">
              <DaysRing days={due.soonest} ofDays={60} size={44} bare label={due.soonest < 0 ? `${-due.soonest} days late` : `${due.soonest} days left`} />
              <span className={`font-mono text-[11px] ${due.overdue > 0 ? "text-status-overdue" : "text-foreground"}`}>
                {due.overdue > 0 ? `${due.overdue} late` : `${due.total} due`}
              </span>
            </span>
          ) : watched && !vehicle.archivedAt ? (
            <span className="shrink-0 font-mono text-[11px] text-muted-foreground">all clear</span>
          ) : null}
        </span>
      </Link>
    </li>
  );
}
