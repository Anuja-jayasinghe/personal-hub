import Link from "next/link";
import { DaysRing } from "@/components/shared/days-ring";
import { Slot, soft, told } from "@/components/shared/slot";
import { CARD, PICTURE, type Density } from "@/components/vehicles/grid-shape";
import { NoteVehicle } from "@/components/vehicles/kept-photo";
import type { VehicleNote, VehicleTile } from "@/components/vehicles/photo-memory";
import { VehicleCover } from "@/components/vehicles/vehicle-cover";
import { VehicleFace } from "@/components/vehicles/vehicle-face";
import type { OwnerDue } from "@/features/reminders/by-owner";
import type { Vehicle } from "@/db/schema";
import type { CoverPreview } from "@/features/vehicles/cover-images";
import { vehiclePath } from "@/features/vehicles/plate";

/**
 * One vehicle in the list (S.6, C112; design board "Vehicles"): photo first, since most vehicles will
 * have a real photo; the government-style Sri Lankan plate (C130) sits on the photo; then the name, make / model / year and what
 * is due. Without a photo, a drawing that looks like the vehicle (VehicleCover) or the type's icon.
 */
export function VehicleCard({ vehicle, tile, note, preview, due, watched = false, eager = false, density = "few", i }: { vehicle: Vehicle; /** What the card says, which the list's loading screen says too. */ tile: VehicleTile; /** What its page's loading screen shows. */ note: VehicleNote; /** The photo's small copy, when it is ready. */ preview?: CoverPreview; due?: OwnerDue; /** It has a date being watched. */ watched?: boolean; eager?: boolean; density?: Density; /** Its place in the list. */ i: number }) {
  return (
    <li>
      <NoteVehicle path={vehiclePath(vehicle)} note={note} />
      <Link href={vehiclePath(vehicle)} className={`${CARD} outline-none transition-colors hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-ring`}>
        <VehicleFace
          tile={tile}
          density={density}
          i={i}
          picture={<VehicleCover vehicle={vehicle} preview={preview} alt="" eager={eager} className={`${PICTURE} ${soft} ${told}`} renderClassName="max-w-[42.5rem]" />}
          status={
            due && due.total > 0 ? (
              <span className="flex shrink-0 items-center gap-2">
                <DaysRing days={due.soonest} ofDays={60} size={density === "few" ? 48 : 40} bare i={i} className={soft} label={due.soonest < 0 ? `${-due.soonest} days late` : `${due.soonest} days left`} />
                <span className={`font-mono text-[0.6875rem] ${due.overdue > 0 ? "text-status-overdue" : "text-foreground"}`}>
                  <Slot w={3.5} end i={i}>
                    {due.overdue > 0 ? `${due.overdue} late` : `${due.total} due`}
                  </Slot>
                </span>
              </span>
            ) : watched && !vehicle.archivedAt ? (
              <span className="shrink-0 font-mono text-[0.6875rem] text-muted-foreground">
                <Slot w={3.5} end i={i} className="flex items-center gap-2">
                  <span aria-hidden className="size-2 rounded-full bg-covered" />
                  all clear
                </Slot>
              </span>
            ) : null
          }
        />
      </Link>
    </li>
  );
}
