"use client";

import { Pencil } from "lucide-react";
import { HoldButton } from "@/components/shared/hold-button";
import { HOLD_SECONDS } from "@/components/shared/hold";
import { SheetButton } from "@/components/shared/sheet-button";
import { useDeleteSoon } from "@/components/shared/undo-toast";
import { useCloseItemSheet } from "@/components/vehicles/item-sheet-shell";
import { BOARD_BUTTON_GREY } from "@/components/vehicles/board-button";
import { UploadForm } from "@/components/shared/upload-form";
import { OdometerForm } from "@/components/vehicles/odometer-form";
import type { OdometerPoint } from "@/features/vehicles/odometer";
import { RenewalForm } from "@/components/vehicles/renewal-form";
import { ServiceForm } from "@/components/vehicles/service-form";
import type { VehicleRenewal, VehicleService } from "@/db/schema";
import { addOdometerReading } from "@/features/vehicles/odometer-actions";
import { deleteRenewal, renewRenewal, updateRenewal } from "@/features/vehicles/renewal-actions";
import { createService, deleteService, updateService } from "@/features/vehicles/service-actions";
import type { OilRules } from "@/features/vehicles/service-logic";

/**
 * The vehicle "add" forms as bottom sheets (R.5a; board HVehicleForms). Client wrappers, because a
 * sheet closes itself after saving and the tabs that show these buttons render on the server.
 */

/** "Add the invoice" on a service (V.1a, C147): the record's own upload form in a sheet; the hub names the file `PLATE_service_<date>`. */
export function AddInvoiceSheet({ serviceId, serviceLabel, vehicleName, nameHint }: { serviceId: string; serviceLabel: string; vehicleName: string; nameHint: string }) {
  return (
    <SheetButton label="Add the invoice" title="Add the invoice" crumb={`/ ${vehicleName} / ${serviceLabel}`} bare grow variant="ghost" size="sm">
      {(close) => <UploadForm owner={{ ownerType: "vehicle_service", ownerId: serviceId }} nameHint={nameHint} onDone={close} />}
    </SheetButton>
  );
}

/**
 * "Renew" from the Documents tab (issue #187): the renew form in a sheet, so the renewal
 * record keeps one home (C102). The old record and its papers stay as history.
 */
export function RenewSheet({
  renewal,
  vehicleName,
  types,
  askOdometer = true,
  variant = "outline",
  size = "sm",
  onDone,
}: {
  renewal: VehicleRenewal;
  vehicleName: string;
  types: readonly string[];
  askOdometer?: boolean;
  variant?: "default" | "outline";
  size?: "default" | "sm" | "lg";
  onDone?: () => void;
}) {
  return (
    <SheetButton label="Renew" title={`Renew ${renewal.type.toLowerCase()}`} crumb={`/ ${vehicleName} / ${renewal.type}`} bare grow variant={variant} size={size} plus={false}>
      {(close) => (
        <RenewalForm
          mode="renew"
          action={renewRenewal}
          types={types}
          renewal={renewal}
          askOdometer={askOdometer}
          onDone={() => {
            close();
            onDone?.();
          }}
        />
      )}
    </SheetButton>
  );
}

/** Hold to delete (C350): the record goes from view at once and is deleted when the Undo message has gone. */
function HoldToDelete({ id, text, run, close }: { id: string; text: string; run: (fd: FormData) => Promise<void>; close: () => void }) {
  const deleteSoon = useDeleteSoon();
  const closeItem = useCloseItemSheet();
  return (
    <HoldButton
      label="Hold to delete"
      seconds={HOLD_SECONDS.undoable}
      className="mt-3"
      onDone={() => {
        const fd = new FormData();
        fd.set("id", id);
        deleteSoon(id, text, () => run(fd));
        close();
        closeItem();
      }}
    />
  );
}

/**
 * The renewal's own edit form, with Hold to delete under it: "Edit" in a detail sheet (V.2), or a quiet pencil at
 * the end of a row on the Documents tab (`pencil` is what it edits, for a screen reader; C452).
 */
export function EditRenewalSheet({ renewal, vehicleName, types, askOdometer = true, canDelete = false, pencil }: { renewal: VehicleRenewal; vehicleName: string; types: readonly string[]; askOdometer?: boolean; canDelete?: boolean; pencil?: string }) {
  const look = pencil
    ? ({ label: <><Pencil aria-hidden /><span className="sr-only">{pencil}</span></>, variant: "ghost", size: "default", className: "size-11 shrink-0 px-0 text-muted-foreground md:size-9" } as const)
    : ({ label: "Edit", variant: "outline", size: "lg" } as const);
  return (
    <SheetButton {...look} title={`Edit ${renewal.type.toLowerCase()}`} crumb={`/ ${vehicleName} / ${renewal.type}`} bare grow plus={false}>
      {(close) => (
        <>
          <RenewalForm mode="edit" action={updateRenewal} types={types} renewal={renewal} askOdometer={askOdometer} onDone={close} />
          {canDelete ? <HoldToDelete id={renewal.id} text={`${renewal.type} deleted.`} run={deleteRenewal} close={close} /> : null}
        </>
      )}
    </SheetButton>
  );
}

/** "Edit" in a detail sheet (V.2): the service's own edit form in a sheet on top of it. */
export function EditServiceSheet({ service, vehicleName, serviceTypes, canDelete = false }: { service: VehicleService; vehicleName: string; serviceTypes: readonly string[]; canDelete?: boolean }) {
  return (
    <SheetButton label="Edit" title={`Edit ${service.serviceType.toLowerCase()}`} crumb={`/ ${vehicleName} / Service`} bare grow variant="outline" size="lg" plus={false}>
      {(close) => (
        <>
          <ServiceForm action={updateService} serviceTypes={serviceTypes} service={service} onDone={close} />
          {canDelete ? <HoldToDelete id={service.id} text={`${service.serviceType} deleted.`} run={deleteService} close={close} /> : null}
        </>
      )}
    </SheetButton>
  );
}

/** A renewal with no scan yet: the record's own upload form in a sheet; the hub names the file from the renewal (C134). */
export function AddScanSheet({ renewalId, renewalType, vehicleName, nameHint }: { renewalId: string; renewalType: string; vehicleName: string; nameHint: string }) {
  return (
    <SheetButton label="Add the scan" title={`Add the ${renewalType.toLowerCase()} scan`} crumb={`/ ${vehicleName} / ${renewalType}`} bare grow size="sm">
      {(close) => <UploadForm owner={{ ownerType: "vehicle_renewal", ownerId: renewalId }} nameHint={nameHint} onDone={close} />}
    </SheetButton>
  );
}

/** The first service, from the empty Services tile (C442): the same form as "+ Add". */
export function AddServiceSheet({ vehicleId, vehicleName, serviceTypes, defaultDate, oil, canAttach }: { vehicleId: string; vehicleName: string; serviceTypes: readonly string[]; defaultDate: string; oil: OilRules; canAttach: boolean }) {
  return (
    <SheetButton label="+ Add a service" plus={false} className={BOARD_BUTTON_GREY} title="Add a service" crumb={`/ ${vehicleName} / New service`} bare grow>
      {(close) => <ServiceForm action={createService} serviceTypes={serviceTypes} vehicleId={vehicleId} defaultDate={defaultDate} oil={oil} canAttach={canAttach} onDone={close} />}
    </SheetButton>
  );
}

export function AddOdometerSheet({ vehicleId, vehicleName, points, today }: { vehicleId: string; vehicleName: string; points: readonly OdometerPoint[]; today: string }) {
  return (
    <SheetButton label={<span>+<span className="sr-only"> Add</span> km</span>} plus={false} className={BOARD_BUTTON_GREY} title="Odometer reading" crumb={`/ ${vehicleName} / Odometer`} bare grow>
      {(close) => <OdometerForm action={addOdometerReading} vehicleId={vehicleId} points={points} today={today} onDone={close} />}
    </SheetButton>
  );
}
