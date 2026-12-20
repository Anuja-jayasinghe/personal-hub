"use client";

import { useActionState, useEffect } from "react";
import { labelClass, labelTextClass, selectClass, textareaClass } from "@/components/shared/form-styles";
import { SubmitButton } from "@/components/shared/submit-button";
import { useKeepValuesOnError } from "@/components/shared/use-keep-values-on-error";
import { Input } from "@/components/ui/input";
import type { WarrantyClaim } from "@/db/schema";
import { createClaim, updateClaim } from "@/features/warranties/actions";
import { CLAIM_OUTCOMES } from "@/features/warranties/validate";
import { initialActionState } from "@/features/shared/types";

export const OUTCOME_LABEL: Record<(typeof CLAIM_OUTCOMES)[number], string> = { open: "Still open", repaired: "Repaired", replaced: "Replaced", refunded: "Refunded", rejected: "Rejected" };

export function ClaimForm({ itemId, claim, today, onDone }: { itemId: string; claim?: WarrantyClaim; today: string; onDone?: () => void }) {
  const [state, formAction] = useActionState(claim ? updateClaim : createClaim, initialActionState);
  const { formRef, onSubmit } = useKeepValuesOnError(state);

  useEffect(() => {
    if (state.ok) onDone?.();
  }, [state, onDone]);

  return (
    <form ref={formRef} action={formAction} onSubmit={onSubmit} className="flex flex-col gap-3">
      {claim ? <input type="hidden" name="id" value={claim.id} /> : <input type="hidden" name="itemId" value={itemId} />}
      <label className={labelClass}>
        <span className={labelTextClass}>Problem</span>
        <textarea name="problem" required maxLength={1000} defaultValue={claim?.problem ?? ""} className={textareaClass} />
      </label>
      <div className="grid gap-3 @sm:grid-cols-2">
        <label className={labelClass}>
          <span className={labelTextClass}>Reported on</span>
          <Input type="date" name="claimedOn" required max={today} defaultValue={claim?.claimedOn ?? today} />
        </label>
        <label className={labelClass}>
          <span className={labelTextClass}>Outcome</span>
          <select name="outcome" defaultValue={claim?.outcome ?? "open"} className={selectClass}>
            {CLAIM_OUTCOMES.map((o) => <option key={o} value={o}>{OUTCOME_LABEL[o]}</option>)}
          </select>
        </label>
        <label className={labelClass}>
          <span className={labelTextClass}>Who was contacted</span>
          <Input name="contact" maxLength={120} defaultValue={claim?.contact ?? ""} />
        </label>
        <label className={labelClass}>
          <span className={labelTextClass}>Reference number</span>
          <Input name="reference" maxLength={80} defaultValue={claim?.reference ?? ""} />
        </label>
        <label className={labelClass}>
          <span className={labelTextClass}>Cost to you (LKR)</span>
          <Input name="cost" inputMode="decimal" defaultValue={claim?.cost ?? ""} />
        </label>
      </div>
      {state.error ? <p role="alert" className="text-sm text-destructive">{state.error}</p> : null}
      <SubmitButton size="lg" pendingLabel="Saving…">{claim ? "Save changes" : "Save the claim"}</SubmitButton>
    </form>
  );
}
