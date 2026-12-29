"use client";

import { labelClass, labelTextClass, textareaClass } from "@/components/shared/form-styles";
import { SaveButton } from "@/components/shared/save-button";
import { useSaveForm } from "@/components/shared/use-save-form";
import { Input } from "@/components/ui/input";
import type { ElectricityMeter } from "@/db/schema";
import type { ActionState } from "@/features/shared/types";

type Props = {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  /** Pass an existing meter to edit it. */
  meter?: ElectricityMeter;
  /** Runs once "Saved" has been read: closes the sheet the form is in. */
  onDone?: () => void;
};

/** Add / edit form for a meter (createMeter / updateMeter). */
export function MeterForm({ action, meter, onDone }: Props) {
  const { formRef, formProps, phase, error, ready, finish } = useSaveForm(action, { editing: Boolean(meter), stays: meter ? true : "empty", onSaved: onDone });

  return (
    <form ref={formRef} {...formProps} className="flex flex-col gap-3">
      {meter ? <input type="hidden" name="id" value={meter.id} /> : null}
      <div className="grid gap-3 @sm:grid-cols-2">
        <label className={labelClass}>
          <span className={labelTextClass}>Name</span>
          <Input name="name" required maxLength={60} defaultValue={meter?.name} placeholder="e.g. Main house" />
        </label>
        <label className={labelClass}>
          <span className={labelTextClass}>Account number (optional)</span>
          <Input name="accountNumber" maxLength={40} defaultValue={meter?.accountNumber ?? ""} />
        </label>
      </div>
      <label className={labelClass}>
        <span className={labelTextClass}>Notes (optional)</span>
        <textarea name="notes" maxLength={500} defaultValue={meter?.notes ?? ""} className={textareaClass} />
      </label>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <SaveButton type="submit" phase={phase} disabled={!ready} onSaved={finish}>
        {meter ? "Save changes" : "Add meter"}
      </SaveButton>
    </form>
  );
}
