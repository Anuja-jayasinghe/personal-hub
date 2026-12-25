"use client";

import type { RefObject } from "react";
import { SheetButton, SheetPanel } from "@/components/shared/sheet-button";
import { BOARD_BUTTON } from "@/components/vehicles/board-button";
import { VehicleForm } from "@/components/vehicles/vehicle-form";
import type { Vehicle } from "@/db/schema";

/** "+ Add vehicle" on the list (C436): the form grows out of the button, like every other form here. */
export function AddVehicleButton() {
  return (
    <SheetButton
      label={
        <span>
          + Add<span className="hidden md:inline"> vehicle</span>
          <span className="sr-only md:hidden"> vehicle</span>
        </span>
      }
      title="Add vehicle"
      crumb="/ Vehicles / New vehicle"
      description="Only the nickname is required."
      bare
      grow
      first
      plus={false}
      variant="default"
      className={BOARD_BUTTON}
    >
      {(close) => <VehicleForm onDone={close} />}
    </SheetButton>
  );
}

/** "Edit details" in a vehicle's Manage menu: the same form, growing out of the Manage button. */
export function EditVehiclePanel({ vehicle, open, onOpenChange, growFrom }: { vehicle: Vehicle; open: boolean; onOpenChange: (open: boolean) => void; growFrom: RefObject<HTMLElement | null> }) {
  return (
    <SheetPanel open={open} onOpenChange={onOpenChange} growFrom={growFrom} title={`Edit ${vehicle.nickname}`} crumb={`/ ${vehicle.id} / Edit`} bare>
      {(close) => <VehicleForm vehicle={vehicle} onDone={close} />}
    </SheetPanel>
  );
}
