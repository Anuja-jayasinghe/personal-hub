"use client";

import { Archive, Camera, ChevronLeft, Pencil } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { HoldButton } from "@/components/shared/hold-button";
import { HOLD_SECONDS } from "@/components/shared/hold";
import { SheetBody } from "@/components/shared/sheet-button";
import { useUndoToast } from "@/components/shared/undo-toast";
import { BOARD_BUTTON_GREY } from "@/components/vehicles/board-button";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetTrigger } from "@/components/ui/sheet";
import { CoverPhotoForm } from "@/components/vehicles/cover-photo-form";
import { EditVehiclePanel } from "@/components/vehicles/vehicle-form-sheet";
import type { Vehicle } from "@/db/schema";
import { archiveVehicle, deleteVehicle, removeVehicleCover, unarchiveVehicle } from "@/features/vehicles/actions";

const row = "flex min-h-[3.875rem] w-full items-center gap-3.5 rounded-2xl px-3 text-left text-sm font-semibold outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring";

/**
 * One menu for a vehicle's rare actions (S.6, C112; C350): the photo, the details, archive (with Undo) or bring
 * back, and delete for good, which says what goes with it, offers Archive instead and must be held. A sheet on
 * a phone, a popover on a wide screen.
 */
export function VehicleManageMenu({ vehicle }: { vehicle: Vehicle }) {
  // Two menus sit in the page and CSS shows one; each has its own open state.
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [wideOpen, setWideOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const phoneButton = useRef<HTMLButtonElement>(null);
  const wideButton = useRef<HTMLButtonElement>(null);
  const pressed = useRef<HTMLElement>(null);
  const edit = () => {
    pressed.current = phoneOpen ? phoneButton.current : wideButton.current;
    setPhoneOpen(false);
    setWideOpen(false);
    setEditing(true);
  };
  return (
    <>
      <div className="contents md:hidden">
        <Sheet open={phoneOpen} onOpenChange={setPhoneOpen}>
          <SheetTrigger ref={phoneButton} render={<Button type="button" variant="outline" className={BOARD_BUTTON_GREY} />}>Manage</SheetTrigger>
          <SheetBody title={vehicle.nickname} crumb={`/ ${vehicle.nickname} / Manage`} bare close={() => setPhoneOpen(false)}>
            <ManageBody vehicle={vehicle} done={() => setPhoneOpen(false)} edit={edit} />
          </SheetBody>
        </Sheet>
      </div>
      <div className="hidden md:contents">
        <Popover open={wideOpen} onOpenChange={setWideOpen}>
          <PopoverTrigger ref={wideButton} render={<Button type="button" variant="outline" className={BOARD_BUTTON_GREY} />}>Manage</PopoverTrigger>
          <PopoverContent align="end" aria-label={`Manage ${vehicle.nickname}`}>
            <div className="flex w-full min-w-72 flex-col gap-1 p-1">
              <p className="px-2 pt-1 font-display text-lg font-semibold">{vehicle.nickname}</p>
              <ManageBody vehicle={vehicle} done={() => setWideOpen(false)} edit={edit} />
            </div>
          </PopoverContent>
        </Popover>
      </div>
      <EditVehiclePanel vehicle={vehicle} open={editing} onOpenChange={setEditing} growFrom={pressed} />
    </>
  );
}

function ManageBody({ vehicle, done, edit }: { vehicle: Vehicle; done: () => void; edit: () => void }) {
  const [view, setView] = useState<"menu" | "photo" | "delete">("menu");
  const [busy, startTransition] = useTransition();
  const showUndo = useUndoToast();
  const data = () => {
    const fd = new FormData();
    fd.set("id", vehicle.id);
    return fd;
  };
  const archive = () => {
    done();
    // Shown first: archiving moves to the list, and the message stays with the app.
    showUndo(`${vehicle.nickname} archived.`, () => unarchiveVehicle(data()));
    startTransition(() => archiveVehicle(data()));
  };
  const back = (title: string) => (
    <button type="button" onClick={() => setView("menu")} className="flex min-h-11 items-center gap-1 rounded-md text-left font-display text-base font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <ChevronLeft aria-hidden className="size-4" />
      {title}
    </button>
  );

  if (view === "photo")
    return (
      <div className="flex w-full flex-col gap-2">
        {back("Photo")}
        <CoverPhotoForm vehicleId={vehicle.id} hasCover={vehicle.coverAttachmentId !== null} onDone={done} />
        {vehicle.coverAttachmentId ? (
          <HoldButton
            label="Hold to remove the photo"
            doneLabel="Removed"
            seconds={HOLD_SECONDS.forGood}
            disabled={busy}
            className="mt-1"
            onDone={() => startTransition(async () => {
              await removeVehicleCover(data());
              done();
            })}
          />
        ) : null}
      </div>
    );

  if (view === "delete")
    return (
      <div className="flex w-full flex-col gap-3">
        {back(`Delete ${vehicle.nickname}?`)}
        <p className="text-sm text-muted-foreground">Its papers, services and readings go with it. This can&apos;t be undone.{vehicle.archivedAt ? "" : " If you sold it, archive it instead."}</p>
        <HoldButton label="Hold to delete for good" seconds={HOLD_SECONDS.forGood} disabled={busy} onDone={() => startTransition(() => deleteVehicle(data()))} />
        {vehicle.archivedAt ? null : (
          <HoldButton label="Archive instead" doneLabel="Archived" seconds={HOLD_SECONDS.undoable} disabled={busy} onDone={archive}>
            <span className="w-full text-center">Archive instead</span>
          </HoldButton>
        )}
      </div>
    );

  return (
    <div className="flex w-full flex-col gap-1">
      <button type="button" onClick={() => setView("photo")} className={row}>
        <Camera aria-hidden className="size-5" />
        {vehicle.coverAttachmentId ? "Change the photo" : "Add a photo"}
      </button>
      <button type="button" onClick={edit} className={row}>
        <Pencil aria-hidden className="size-5" />
        Edit details
      </button>
      {vehicle.archivedAt ? (
        <button type="button" disabled={busy} onClick={() => startTransition(() => unarchiveVehicle(data()))} className={row}>
          <Archive aria-hidden className="size-5" />
          Bring back from the archive
        </button>
      ) : (
        // Held, like deleting, but it looks and reads like the rows above it (C446).
        <HoldButton label="Archive" doneLabel="Archived" seconds={HOLD_SECONDS.undoable} disabled={busy} onDone={archive} className={`${row} border-transparent p-0`}>
          <span className="flex items-center gap-3.5 px-[calc(0.75rem-1px)]">
            <Archive aria-hidden className="size-5" />
            <span className="flex flex-col">
              Archive
              <span className="text-xs font-normal text-muted-foreground">Sold or no longer yours. Its history is kept.</span>
            </span>
          </span>
        </HoldButton>
      )}
      {/* The look of every other delete button (C445); it only opens the step where you hold to delete. */}
      <div className="mt-1 border-t pt-3">
        <Button type="button" variant="outline" className="h-[3.25rem] w-full rounded-[0.9375rem] border-status-overdue/45 text-base font-semibold dark:border-status-overdue/45" onClick={() => setView("delete")}>
          Delete for good…
        </Button>
      </div>
    </div>
  );
}
