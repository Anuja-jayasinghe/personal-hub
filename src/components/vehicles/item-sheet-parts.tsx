"use client";

import { useTransition } from "react";
import { PopoverButton } from "@/components/electricity/popover-button";
import { HoldButton } from "@/components/shared/hold-button";
import { HOLD_SECONDS } from "@/components/shared/hold";
import { ReplaceFileForm } from "@/components/vehicles/document-forms";
import { useCloseItemSheet } from "@/components/vehicles/item-sheet-shell";
import { RenewSheet } from "@/components/vehicles/vehicle-sheets";
import type { VehicleRenewal } from "@/db/schema";
import { deleteAttachment } from "@/features/shared/actions";

/**
 * The client pieces inside a detail sheet (V.2, C149): the Renew button and the ⋯ menus. They sit apart from the
 * server-rendered sheet because they close it when the record goes away. Which of them show is decided on the
 * server from the person's access; the actions check again.
 */

/** "Renew", full width, closing the sheet once saved (the record shown is then an earlier one). */
export function RenewFromSheet({ renewal, vehicleName, types, askOdometer }: { renewal: VehicleRenewal; vehicleName: string; types: readonly string[]; askOdometer: boolean }) {
  const close = useCloseItemSheet();
  return (
    <div className="[&>button]:w-full">
      <RenewSheet renewal={renewal} vehicleName={vehicleName} types={types} askOdometer={askOdometer} variant="default" size="lg" onDone={close} />
    </div>
  );
}

const rare = "font-mono text-[0.625rem] tracking-[0.14em] text-label uppercase";

/** The rare thing on a renewal behind ⋯: replace its file. Deleting is in Edit, held (C350). */
export function RenewalMenu({ renewalId, replaceFileId }: { renewalId: string; replaceFileId: string }) {
  return (
    <PopoverButton icon="more" ariaLabel="More: replace file" align="end" variant="outline" className="size-12 rounded-xl">
      {(close) => (
        <div className="flex w-72 flex-col gap-2 p-1.5">
          <span className={rare}>Replace the file</span>
          <ReplaceFileForm id={replaceFileId} owner={{ ownerType: "vehicle_renewal", ownerId: renewalId }} onDone={close} />
        </div>
      )}
    </PopoverButton>
  );
}

/** The rare thing on a service behind ⋯: delete its invoice. Deleting the record is in Edit, held (C350). */
export function ServiceMenu({ deleteFileId }: { deleteFileId: string }) {
  const [busy, startTransition] = useTransition();
  return (
    <PopoverButton icon="more" ariaLabel="More: delete the invoice" align="end" variant="outline" className="size-12 rounded-xl">
      {(close) => (
        <div className="p-1.5">
          <HoldButton
            label="Hold to delete the invoice"
            seconds={HOLD_SECONDS.forGood}
            disabled={busy}
            onDone={() => {
              const fd = new FormData();
              fd.set("id", deleteFileId);
              startTransition(async () => {
                await deleteAttachment(fd);
                close();
              });
            }}
          />
        </div>
      )}
    </PopoverButton>
  );
}
