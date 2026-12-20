"use client";

import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/shared/submit-button";
import { writeAndDepositCheque } from "@/features/cheques/actions";
import { initialActionState } from "@/features/shared/types";

/** Fill a signed blank cheque and record the day it actually went to the bank. */
export function WriteAndDepositForm({ id, today, onDone }: { id: string; today: string; onDone?: () => void }) {
  const [state, action] = useActionState(async (prev: typeof initialActionState, fd: FormData) => {
    const result = await writeAndDepositCheque(prev, fd);
    if (result.ok) onDone?.();
    return result;
  }, initialActionState);

  return (
    <form action={action} className="flex flex-col gap-3 py-2">
      <input type="hidden" name="id" value={id} />
      <p className="text-xs text-muted-foreground">Enter what was written on the cheque, then the day you deposited it. Its photo and history stay with this record.</p>
      <label className="flex flex-col gap-1 text-sm">
        <span>Written amount (LKR)</span>
        <Input name="amount" inputMode="decimal" required placeholder="e.g. 25000" />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span>Cheque date</span>
        <Input name="chequeDate" type="date" required max={today} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span>Deposited on</span>
        <Input name="depositedOn" type="date" required defaultValue={today} max={today} />
      </label>
      <SubmitButton pendingLabel="Saving…" size="sm" variant="default">Write and deposit</SubmitButton>
      {state.error ? <p role="alert" className="text-sm text-destructive">{state.error}</p> : null}
    </form>
  );
}
