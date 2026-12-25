"use client";

import { labelClass, labelTextClass } from "@/components/shared/form-styles";
import { SaveButton } from "@/components/shared/save-button";
import { useSaveForm } from "@/components/shared/use-save-form";
import { Input } from "@/components/ui/input";
import type { VehicleOdometerReading } from "@/db/schema";
import type { ActionState } from "@/features/shared/types";

type Props = {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  /** Add: the vehicle the reading belongs to. */
  vehicleId?: string;
  /** Edit: the reading to change. */
  reading?: VehicleOdometerReading;
  /** Add: pre-filled date, usually today in the app time zone. */
  defaultDate?: string;
};

/** Add / edit form for a dated odometer reading (addOdometerReading / updateOdometerReading). */
export function OdometerForm({ action, vehicleId, reading, defaultDate, onDone }: Props & { onDone?: () => void }) {
  const { formRef, formProps, phase, error, ready, finish } = useSaveForm(action, { editing: Boolean(reading), onSaved: onDone });

  return (
    <form ref={formRef} {...formProps} className="flex flex-col gap-3">
      {reading ? <input type="hidden" name="id" value={reading.id} /> : <input type="hidden" name="vehicleId" value={vehicleId} />}
      <div className="grid gap-3 sm:grid-cols-3">
        <label className={labelClass}>
          <span className={labelTextClass}>Date it was read</span>
          <Input type="date" name="readingDate" required defaultValue={reading?.readingDate ?? defaultDate} />
        </label>
        <label className={labelClass}>
          <span className={labelTextClass}>Odometer (km)</span>
          <Input name="km" enterKeyHint="next" required inputMode="numeric" defaultValue={reading?.km ?? ""} placeholder="84000" />
        </label>
        <label className={labelClass}>
          <span className={labelTextClass}>Note (optional)</span>
          <Input name="note" enterKeyHint="done" maxLength={200} defaultValue={reading?.note ?? ""} placeholder="e.g. when I bought it" />
        </label>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <SaveButton type="submit" phase={phase} disabled={!ready} onSaved={finish}>
        {reading ? "Save changes" : "Save reading"}
      </SaveButton>
    </form>
  );
}
