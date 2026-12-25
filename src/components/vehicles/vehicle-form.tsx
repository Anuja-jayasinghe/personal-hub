"use client";

import Link from "next/link";
import { vehiclePath } from "@/features/vehicles/plate";
import { useRouter } from "next/navigation";
import { labelClass, labelTextClass, selectClass } from "@/components/shared/form-styles";
import { SaveButton } from "@/components/shared/save-button";
import { useSaveForm } from "@/components/shared/use-save-form";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Vehicle } from "@/db/schema";
import type { ActionState } from "@/features/shared/types";

type Props = {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  fuelTypes: readonly string[];
  /** The kinds of vehicle to pick from (appConfig.vehicles.types). */
  vehicleTypes: readonly { key: string; label: string }[];
  /** Pass an existing vehicle to edit it. */
  vehicle?: Vehicle;
};

/** Add / edit form for a vehicle. Once "Saved" has been read it opens the vehicle's page. */
export function VehicleForm(props: Props) {
  // A new visit starts with a new form: Next keeps the state of a page that was left.
  const { bfcacheId } = useRouter();
  return <Form key={bfcacheId} {...props} />;
}

function Form({ action, fuelTypes, vehicleTypes, vehicle }: Props) {
  const router = useRouter();
  const { formRef, formProps, phase, error, ready, finish } = useSaveForm(action, {
    editing: Boolean(vehicle),
    onSaved: ({ path }) => {
      if (!path) return;
      // In place of the form, so Back does not return to it. The action itself must not refresh: with a new
      // plate number this page's own address is gone.
      router.replace(path);
      router.refresh();
    },
  });

  return (
    <form ref={formRef} {...formProps} className="flex max-w-xl flex-col gap-4">
      {vehicle ? <input type="hidden" name="id" value={vehicle.id} /> : null}

      <label className={labelClass}>
        <span className={labelTextClass}>Nickname</span>
        <Input name="nickname" required maxLength={60} defaultValue={vehicle?.nickname} placeholder="e.g. Corolla" />
      </label>

      <label className={labelClass}>
        <span className={labelTextClass}>Type</span>
        <select name="vehicleType" defaultValue={vehicle?.vehicleType ?? ""} className={selectClass}>
          <option value="">—</option>
          {vehicleTypes.map((t) => (
            <option key={t.key} value={t.key}>
              {t.label}
            </option>
          ))}
        </select>
      </label>

      <label className={labelClass}>
        <span className={labelTextClass}>Registration number (optional)</span>
        <Input name="registrationNumber" maxLength={20} autoCapitalize="characters" autoCorrect="off" spellCheck={false} defaultValue={vehicle?.registrationNumber ?? ""} placeholder="e.g. CAB 1234" />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className={labelClass}>
          <span className={labelTextClass}>Make (optional)</span>
          <Input name="make" maxLength={60} defaultValue={vehicle?.make ?? ""} placeholder="e.g. Toyota" />
        </label>
        <label className={labelClass}>
          <span className={labelTextClass}>Model (optional)</span>
          <Input name="model" maxLength={60} defaultValue={vehicle?.model ?? ""} placeholder="e.g. Corolla" />
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className={labelClass}>
          <span className={labelTextClass}>Year</span>
          <Input name="year" inputMode="numeric" maxLength={4} defaultValue={vehicle?.year ?? ""} placeholder="2018" />
        </label>
        <label className={labelClass}>
          <span className={labelTextClass}>Fuel</span>
          <select name="fuelType" defaultValue={vehicle?.fuelType ?? ""} className={selectClass}>
            <option value="">—</option>
            {fuelTypes.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </label>
        {vehicle ? null : (
          <label className={labelClass}>
            <span className={labelTextClass}>Odometer today (km)</span>
            <Input name="odometerKm" inputMode="numeric" placeholder="45200" />
          </label>
        )}
      </div>
      <p className="-mt-2 text-xs text-muted-foreground">
        {vehicle
          ? "Odometer readings, each with the date it was read, are on the vehicle's Overview page."
          : "Optional. It is saved as a reading dated today; add later readings on the vehicle's Overview page. Nothing reminds you by distance."}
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

      <div className="grid grid-cols-[3fr_2fr] gap-2">
        <SaveButton type="submit" phase={phase} disabled={!ready} onSaved={finish}>
          {vehicle ? "Save changes" : "Add vehicle"}
        </SaveButton>
        <Link href={vehicle ? vehiclePath(vehicle) : "/vehicles"} className={buttonVariants({ variant: "outline", size: "lg" })}>
          Cancel
        </Link>
      </div>
    </form>
  );
}
