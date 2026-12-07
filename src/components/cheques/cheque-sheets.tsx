"use client";

import { ChequeForm } from "@/components/cheques/cheque-form";
import { StatusForm } from "@/components/cheques/status-form";
import { SheetButton } from "@/components/shared/sheet-button";
import { staleDate } from "@/features/cheques/logic";

/** "Add a cheque" as a bottom sheet (a window on a wide screen), like the other add forms. */
export function AddChequeSheet({ today }: { today: string }) {
  return (
    <SheetButton label="Add a cheque" title="A cheque you received" crumb="/ Cheques / New" variant="default">
      {(close) => <ChequeForm today={today} onDone={close} />}
    </SheetButton>
  );
}

/** "Mark deposited" for a waiting cheque: asks the day it went to the bank (today to begin with). */
export function DepositSheet({ id, today, chequeDate }: { id: string; today: string; chequeDate: string }) {
  const lastDepositDay = staleDate(chequeDate);
  const stale = lastDepositDay < today;
  const max = stale ? lastDepositDay : today;
  return (
    <SheetButton label={stale ? "Record past deposit" : "Mark deposited"} title="Deposited at the bank" crumb="/ Cheques / Deposit" variant="default" plus={false}>
      {(close) => <StatusForm id={id} to="deposited" label="Save as deposited" size="lg" variant="default" depositDate={max} depositMin={chequeDate} depositMax={max} onDone={close} />}
    </SheetButton>
  );
}
