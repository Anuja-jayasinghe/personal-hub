"use client";

import { usePathname, useRouter } from "next/navigation";
import { labelClass, labelTextClass, selectClass } from "@/components/shared/form-styles";
import { SaveButton } from "@/components/shared/save-button";
import { useSaveForm } from "@/components/shared/use-save-form";
import { Input } from "@/components/ui/input";
import { appConfig } from "@/config/app.config";
import type { Vehicle } from "@/db/schema";
import { createVehicle, updateVehicle } from "@/features/vehicles/actions";

/** Add / edit form for a vehicle, in a sheet. A new vehicle's page opens once "Saved" has been read. */
export function VehicleForm({ vehicle, onDone }: { /** Pass an existing vehicle to edit it. */ vehicle?: Vehicle; onDone: () => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const { formRef, formProps, phase, error, ready, finish } = useSaveForm(vehicle ? updateVehicle : createVehicle, {
    editing: Boolean(vehicle),
    onSaved: ({ path }) => {
      onDone();
      if (!path) return;
      if (!vehicle) router.push(path);
      // A new plate number is a new address. The action itself must not refresh: the old one is gone by then.
      else if (path !== pathname) router.replace(path);
      router.refresh();
    },
  });

  return (
    <form ref={formRef} {...formProps} className="flex flex-col gap-3">
      {vehicle ? <input type="hidden" name="id" value={vehicle.id} /> : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className={labelClass}>
          <span className={labelTextClass}>Nickname</span>
          <Input name="nickname" required maxLength={60} defaultValue={vehicle?.nickname} placeholder="e.g. Corolla" />
        </label>
        <label className={labelClass}>
          <span className={labelTextClass}>Registration number (optional)</span>
          <Input name="registrationNumber" maxLength={20} autoCapitalize="characters" autoCorrect="off" spellCheck={false} defaultValue={vehicle?.registrationNumber ?? ""} placeholder="e.g. CAB 1234" />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className={labelClass}>
          <span className={labelTextClass}>Type</span>
          <select name="vehicleType" defaultValue={vehicle?.vehicleType ?? ""} className={selectClass}>
            <option value="">—</option>
            {appConfig.vehicles.types.map((t) => (
              <option key={t.key} value={t.key}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          <span className={labelTextClass}>Fuel</span>
          <select name="fuelType" defaultValue={vehicle?.fuelType ?? ""} className={selectClass}>
            <option value="">—</option>
            {appConfig.vehicles.fuelTypes.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          <span className={labelTextClass}>Make (optional)</span>
          <Input name="make" maxLength={60} defaultValue={vehicle?.make ?? ""} placeholder="e.g. Toyota" />
        </label>
        <label className={labelClass}>
          <span className={labelTextClass}>Model (optional)</span>
          <Input name="model" maxLength={60} defaultValue={vehicle?.model ?? ""} placeholder="e.g. Corolla" />
        </label>
        <label className={labelClass}>
          <span className={labelTextClass}>Year</span>
          <Input name="year" inputMode="numeric" maxLength={4} defaultValue={vehicle?.year ?? ""} placeholder="2018" />
        </label>
        {vehicle ? null : (
          <label className={labelClass}>
            <span className={labelTextClass}>Odometer today (km)</span>
            <Input name="odometerKm" inputMode="numeric" placeholder="45200" />
          </label>
        )}
      </div>
      <p className="-mt-1 text-xs text-muted-foreground">
        {vehicle ? "Odometer readings are on the vehicle's Overview page." : "The odometer is saved as a reading dated today."}
      </p>

      <label className="flex items-start gap-2 text-sm pointer-coarse:min-h-11">
        <input type="checkbox" name="ignoreEmissionOdometer" defaultChecked={vehicle?.ignoreEmissionOdometer ?? false} className="mt-0.5 size-4" />
        <span>
          Emission test odometers aren&apos;t accurate
          <span className="block text-xs text-muted-foreground">Mileage then comes only from services and readings; emission tests don&apos;t ask for the odometer.</span>
        </span>
      </label>

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <SaveButton type="submit" phase={phase} disabled={!ready} onSaved={finish}>
        {vehicle ? "Save changes" : "Add vehicle"}
      </SaveButton>
    </form>
  );
}
