"use client";

import { Archive, Camera, ChevronLeft, Pencil } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { PopoverButton } from "@/components/electricity/popover-button";
import { HoldButton } from "@/components/shared/hold-button";
import { HOLD_SECONDS } from "@/components/shared/hold";
import { SubmitButton } from "@/components/shared/submit-button";
import { Button } from "@/components/ui/button";
import { CoverPhotoForm } from "@/components/vehicles/cover-photo-form";
import type { Vehicle } from "@/db/schema";
import { archiveVehicle, deleteVehicle, removeVehicleCover, unarchiveVehicle } from "@/features/vehicles/actions";
import { vehiclePath } from "@/features/vehicles/plate";

const row = "flex min-h-14 w-full items-center gap-3 rounded-xl px-2 text-left text-sm font-semibold outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring";

/**
 * One menu for a vehicle's rare actions (S.6, C112; C350): the photo, the details, archive or bring back, and
 * delete for good, which says what goes with it, offers Archive instead and must be held (no Undo).
 */
export function VehicleManageMenu({ vehicle }: { vehicle: Vehicle }) {
  return (
    <PopoverButton label="Manage" icon="chevron" align="end" variant="outline" className="h-[46px] rounded-[14px] px-3 text-sm md:h-[42px] md:rounded-xl md:px-4">
      <ManageBody vehicle={vehicle} />
    </PopoverButton>
  );
}

function ManageBody({ vehicle }: { vehicle: Vehicle }) {
  const [view, setView] = useState<"menu" | "photo" | "delete">("menu");
  const [deleting, startTransition] = useTransition();
  const back = (title: string) => (
    <button type="button" onClick={() => setView("menu")} className="flex min-h-11 items-center gap-1 rounded-md text-left font-display text-base font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <ChevronLeft aria-hidden className="size-4" />
      {title}
    </button>
  );
  const archive = (label: React.ReactNode, className: string, variant: "ghost" | "outline") => (
    <form action={archiveVehicle}>
      <input type="hidden" name="id" value={vehicle.id} />
      <SubmitButton variant={variant} className={className}>
        {label}
      </SubmitButton>
    </form>
  );

  if (view === "photo")
    return (
      <div className="flex w-72 flex-col gap-2 p-1.5">
        {back("Photo")}
        <CoverPhotoForm vehicleId={vehicle.id} hasCover={vehicle.coverAttachmentId !== null} />
        {vehicle.coverAttachmentId ? (
          <form action={removeVehicleCover}>
            <input type="hidden" name="id" value={vehicle.id} />
            <SubmitButton variant="ghost" size="sm" confirm="Remove the photo?">
              Remove photo
            </SubmitButton>
          </form>
        ) : null}
      </div>
    );

  if (view === "delete")
    return (
      <div className="flex w-72 flex-col gap-3 p-1.5">
        {back(`Delete ${vehicle.nickname}?`)}
        <p className="text-sm text-muted-foreground">Its papers, services and readings go with it. This can&apos;t be undone.{vehicle.archivedAt ? "" : " If you sold it, archive it instead."}</p>
        <HoldButton
          label="Hold to delete for good"
          seconds={HOLD_SECONDS.forGood}
          disabled={deleting}
          onDone={() =>
            startTransition(async () => {
              const fd = new FormData();
              fd.set("id", vehicle.id);
              await deleteVehicle(fd);
            })
          }
        />
        {vehicle.archivedAt ? null : archive("Archive instead", "h-[52px] w-full rounded-[15px]", "outline")}
      </div>
    );

  return (
    <div className="flex w-72 flex-col gap-1 p-1">
      <p className="px-2 py-1 font-display text-lg font-semibold">{vehicle.nickname}</p>
      <button type="button" onClick={() => setView("photo")} className={row}>
        <Camera aria-hidden className="size-5" />
        {vehicle.coverAttachmentId ? "Change the photo" : "Add a photo"}
      </button>
      <Link href={vehiclePath(vehicle, "/edit")} className={row}>
        <Pencil aria-hidden className="size-5" />
        Edit details
      </Link>
      {vehicle.archivedAt ? (
        <form action={unarchiveVehicle}>
          <input type="hidden" name="id" value={vehicle.id} />
          <SubmitButton variant="ghost" className={`${row} justify-start`}>
            <Archive aria-hidden className="size-5" />
            Bring back from the archive
          </SubmitButton>
        </form>
      ) : (
        archive(
          <>
            <Archive aria-hidden className="size-5" />
            <span className="flex flex-col items-start whitespace-normal">
              Archive
              <span className="text-xs font-normal text-muted-foreground">Sold or no longer yours. Its history is kept.</span>
            </span>
          </>,
          `${row} h-auto justify-start py-2`,
          "ghost",
        )
      )}
      <Button type="button" variant="ghost" className="mt-1 justify-start border-t text-status-overdue" onClick={() => setView("delete")}>
        Delete for good…
      </Button>
    </div>
  );
}
