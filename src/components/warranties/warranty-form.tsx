"use client";

import { useActionState, useEffect } from "react";
import { labelClass, labelTextClass, selectClass, textareaClass } from "@/components/shared/form-styles";
import { SubmitButton } from "@/components/shared/submit-button";
import { useKeepValuesOnError } from "@/components/shared/use-keep-values-on-error";
import { Input } from "@/components/ui/input";
import type { WarrantyItem } from "@/db/schema";
import { createWarranty, updateWarranty } from "@/features/warranties/actions";
import { ITEM_STATUSES } from "@/features/warranties/validate";
import { initialActionState } from "@/features/shared/types";

const STATUS_LABEL: Record<(typeof ITEM_STATUSES)[number], string> = { active: "In use", replaced: "Replaced", sold: "Sold", discarded: "Thrown away" };

/** Add or edit an item. `chooseVisibility` is for owners only; the action decides again (WARR-003). */
export function WarrantyForm({ item, chooseVisibility, onDone }: { item?: WarrantyItem; chooseVisibility: boolean; onDone?: () => void }) {
  const [state, formAction] = useActionState(item ? updateWarranty : createWarranty, initialActionState);
  const { formRef, onSubmit } = useKeepValuesOnError(state);

  useEffect(() => {
    if (state.ok) onDone?.();
  }, [state, onDone]);

  const field = (name: keyof WarrantyItem, label: string, props: React.ComponentProps<typeof Input> = {}) => (
    <label className={labelClass}>
      <span className={labelTextClass}>{label}</span>
      <Input name={name} defaultValue={(item?.[name] as string | null) ?? ""} {...props} />
    </label>
  );

  return (
    <form ref={formRef} action={formAction} onSubmit={onSubmit} className="flex flex-col gap-3">
      {item ? <input type="hidden" name="id" value={item.id} /> : null}
      {field("name", "Name", { required: true, maxLength: 120, placeholder: "Living room TV" })}
      <div className="grid gap-3 @sm:grid-cols-2">
        {field("purchasedOn", "Bought on", { type: "date" })}
        {item ? null : (
          <label className={labelClass}>
            <span className={labelTextClass}>Warranty length (months)</span>
            <Input name="months" inputMode="numeric" placeholder="24" />
          </label>
        )}
        {item ? null : (
          <label className={labelClass}>
            <span className={labelTextClass}>Or the end date on the card</span>
            <Input type="date" name="endsOn" />
          </label>
        )}
        {field("seller", "Seller", { maxLength: 120 })}
        {field("sellerPhone", "Seller phone", { type: "tel", maxLength: 40 })}
      </div>

      {chooseVisibility ? (
        <fieldset className="flex flex-col gap-2 rounded-xl border p-3">
          <legend className="px-1 text-sm font-medium">Who can see it</legend>
          {([["private", "Only owners"], ["shared", "Everyone with Warranties access"]] as const).map(([value, label]) => (
            <label key={value} className="flex min-h-11 items-center gap-3 text-sm">
              <input type="radio" name="visibility" value={value} defaultChecked={(item?.visibility ?? "private") === value} className="size-4 accent-primary" />
              {label}
            </label>
          ))}
        </fieldset>
      ) : null}

      <details className="rounded-md border px-3 py-2 text-sm" open={Boolean(item)}>
        <summary className="cursor-pointer text-muted-foreground">More details</summary>
        <div className="mt-2 grid gap-3 @sm:grid-cols-2">
          {field("brand", "Brand", { maxLength: 80 })}
          {field("model", "Model", { maxLength: 80 })}
          {field("serialNumber", "Serial number", { maxLength: 80, autoCapitalize: "characters" })}
          {field("price", "Price (LKR)", { inputMode: "decimal" })}
          {field("category", "Category", { maxLength: 60, placeholder: "Appliance" })}
          {field("room", "Room", { maxLength: 60 })}
          {field("paperLocation", "Where the paper is kept", { maxLength: 120 })}
          <label className={labelClass}>
            <span className={labelTextClass}>Status</span>
            <select name="status" defaultValue={item?.status ?? "active"} className={selectClass}>
              {ITEM_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
            </select>
          </label>
          <label className={`${labelClass} @sm:col-span-2`}>
            <span className={labelTextClass}>Notes</span>
            <textarea name="notes" maxLength={2000} defaultValue={item?.notes ?? ""} className={textareaClass} />
          </label>
        </div>
      </details>

      {state.error ? <p role="alert" className="text-sm text-destructive">{state.error}</p> : null}
      <SubmitButton size="lg" pendingLabel="Saving…">{item ? "Save changes" : "Save the item"}</SubmitButton>
    </form>
  );
}
