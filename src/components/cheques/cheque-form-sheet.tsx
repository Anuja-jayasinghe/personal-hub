"use client";

import { Pencil, Plus } from "lucide-react";
import { ChequeForm } from "@/components/cheques/cheque-form";
import type { WallCheque } from "@/components/cheques/cheque-wall";
import { SheetButton } from "@/components/shared/sheet-button";

/** "+ Add" on the list (C436, C456): the form grows out of the button, like every other form here. */
export function AddCheque() {
  return (
    <SheetButton
      label={
        <>
          <Plus aria-hidden className="size-4" /> Add<span className="sr-only"> a cheque</span>
        </>
      }
      title="Add a cheque"
      crumb="/ Cheques / New cheque"
      bare
      grow
      first
      wide
      plus={false}
      variant="default"
      className="min-h-11 rounded-[0.875rem]"
    >
      {(close) => <ChequeForm initial={{ kind: "regular", fromParty: "", bank: "", amount: "", chequeDate: "", note: "", status: "waiting" }} onDone={close} />}
    </SheetButton>
  );
}

/** The same form for a cheque that is kept: "Edit" at the top of its page, or `children` for the button that asks for its date. */
export function EditCheque({ cheque, children }: { cheque: Pick<WallCheque, "id" | "kind" | "status" | "fromParty" | "bank" | "amount" | "chequeDate" | "note">; children?: string }) {
  const { id, kind, status, fromParty, bank, amount, chequeDate, note } = cheque;
  return (
    <SheetButton
      label={
        children ?? (
          <>
            <Pencil aria-hidden className="size-4" /> Edit
          </>
        )
      }
      title="Edit cheque"
      crumb={`/ ${id} / Edit`}
      bare
      grow
      wide
      plus={false}
      variant={children ? "default" : "outline"}
      className={children ? "min-h-11 flex-auto rounded-[0.875rem]" : "min-h-11 rounded-[0.875rem]"}
    >
      {(close) => (
        <ChequeForm initial={{ id, kind, status, fromParty: fromParty ?? "", bank: bank ?? "", amount: amount?.replace(/\.00$/, "") ?? "", chequeDate: chequeDate ?? "", note: note ?? "" }} onDone={close} />
      )}
    </SheetButton>
  );
}
