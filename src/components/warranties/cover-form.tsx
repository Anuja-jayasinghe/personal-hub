"use client";

import { useActionState, useEffect } from "react";
import { labelClass, labelTextClass, textareaClass } from "@/components/shared/form-styles";
import { SubmitButton } from "@/components/shared/submit-button";
import { useKeepValuesOnError } from "@/components/shared/use-keep-values-on-error";
import { Input } from "@/components/ui/input";
import type { WarrantyCover } from "@/db/schema";
import { createCover, updateCover } from "@/features/warranties/actions";
import { initialActionState } from "@/features/shared/types";

/** Add or edit one cover: what is covered, by whom and until when. */
export function CoverForm({ itemId, cover, onDone }: { itemId: string; cover?: WarrantyCover; onDone?: () => void }) {
  const [state, formAction] = useActionState(cover ? updateCover : createCover, initialActionState);
  const { formRef, onSubmit } = useKeepValuesOnError(state);

  useEffect(() => {
    if (state.ok) onDone?.();
  }, [state, onDone]);

  return (
    <form ref={formRef} action={formAction} onSubmit={onSubmit} className="flex flex-col gap-3">
      {cover ? <input type="hidden" name="id" value={cover.id} /> : <input type="hidden" name="itemId" value={itemId} />}
      <label className={labelClass}>
        <span className={labelTextClass}>What is covered</span>
        <Input name="label" maxLength={80} defaultValue={cover?.label ?? ""} placeholder="Whole item, compressor, motor…" />
      </label>
      <div className="grid gap-3 @sm:grid-cols-2">
        <label className={labelClass}>
          <span className={labelTextClass}>Starts on (defaults to the purchase date)</span>
          <Input type="date" name="startsOn" defaultValue={cover?.startsOn ?? ""} />
        </label>
        <label className={labelClass}>
          <span className={labelTextClass}>Length (months)</span>
          <Input name="months" inputMode="numeric" defaultValue={cover?.months ?? ""} />
        </label>
        <label className={labelClass}>
          <span className={labelTextClass}>End date (overrides the length)</span>
          {/* Left empty when the saved end came from the length, so changing the length moves it. */}
          <Input type="date" name="endsOn" defaultValue={cover?.months ? "" : (cover?.endsOn ?? "")} />
        </label>
        <label className={labelClass}>
          <span className={labelTextClass}>Provider</span>
          <Input name="provider" maxLength={120} defaultValue={cover?.provider ?? ""} />
        </label>
      </div>
      <label className={labelClass}>
        <span className={labelTextClass}>Conditions (registration, servicing…)</span>
        <textarea name="conditions" maxLength={1000} defaultValue={cover?.conditions ?? ""} className={textareaClass} />
      </label>
      {state.error ? <p role="alert" className="text-sm text-destructive">{state.error}</p> : null}
      <SubmitButton size="lg" pendingLabel="Saving…">{cover ? "Save changes" : "Save the cover"}</SubmitButton>
    </form>
  );
}
