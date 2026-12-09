"use client";

import { useState } from "react";
import { MoreHorizontal, Trash2 } from "lucide-react";
import { ChequeForm } from "@/components/cheques/cheque-form";
import { ChequePhotos } from "@/components/cheques/cheque-photos";
import { ChequeReturn } from "@/components/cheques/cheque-return";
import { WriteAndDepositForm } from "@/components/cheques/write-and-deposit-form";
import { StatusForm } from "@/components/cheques/status-form";
import { SheetPanel } from "@/components/shared/sheet-button";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/shared/submit-button";
import type { Attachment, Cheque } from "@/db/schema";
import { deleteCheque } from "@/features/cheques/actions";
import { STATUS_LABELS } from "@/features/cheques/logic";

type Photo = Pick<Attachment, "id" | "fileName" | "mimeType">;
const row = "flex min-h-11 flex-col gap-3 rounded-xl border bg-background/40 p-3";

/** Keeps controls off the read-only cheque face; its overflow button opens a structured action sheet. */
export function ChequeManageMenu({ cheque, photos, returnDocument, today }: { cheque: Cheque; photos: Photo[]; returnDocument?: Pick<Attachment, "id" | "fileName">; today: string }) {
  const [open, setOpen] = useState(false);
  const waiting = cheque.status === "waiting";
  const blank = cheque.kind === "blank";
  const returned = cheque.status === "bounced" || cheque.status === "unrealised";
  const section = "space-y-3 border-b py-4 first:pt-0 last:border-b-0";
  const heading = "font-mono text-[10px] font-medium tracking-[0.12em] text-muted-foreground uppercase";
  return (
    <>
      <Button type="button" variant="ghost" size="icon" aria-label={`Manage cheque from ${cheque.fromParty ?? "unknown issuer"}`} onClick={() => setOpen(true)} className="size-9 shrink-0 rounded-full border bg-background/70">
        <MoreHorizontal aria-hidden />
      </Button>
      <SheetPanel open={open} onOpenChange={setOpen} title="Manage cheque" crumb={blank ? "Cheques / Blank security" : "Cheques / Deposit"} description={`${cheque.fromParty || "Unknown issuer"}${cheque.bank ? ` · ${cheque.bank}` : ""}`}>
        {(close) => <div className="divide-y">
          <section className={section} aria-label="Next step">
            <h3 className={heading}>{blank && waiting ? "Blank cheque options" : "Next step"}</h3>
            <div className="flex flex-col gap-2">
              {waiting && blank ? <WriteAndDepositForm id={cheque.id} today={today} onDone={close} /> : null}
              {waiting && blank ? <StatusForm id={cheque.id} to="returned_to_issuer" label="Return to issuer" confirm="Mark this blank cheque as returned to its issuer?" onDone={close} /> : null}
              {waiting && blank ? <StatusForm id={cheque.id} to="discarded" label="Discard or mark lost" confirm="Record this blank cheque as damaged or lost?" onDone={close} /> : null}
              {waiting && !blank && cheque.chequeDate && cheque.chequeDate <= today ? <StatusForm id={cheque.id} to="deposited" label="Mark deposited" depositDate={today} depositMin={cheque.chequeDate} depositMax={today} onDone={close} /> : null}
              {cheque.status === "deposited" ? <><StatusForm id={cheque.id} to="cleared" label="Mark realised" completedDate={today} onDone={close} /><StatusForm id={cheque.id} to="bounced" label="Mark bounced" confirm="Mark this cheque as bounced?" onDone={close} /><StatusForm id={cheque.id} to="unrealised" label="Mark unrealised" confirm="Mark this cheque as unrealised?" onDone={close} /></> : null}
              {returned ? <><StatusForm id={cheque.id} to="settled" label="Mark settled" completedDate={today} onDone={close} />{cheque.chequeDate ? <details className={row}><summary className="cursor-pointer text-sm font-medium">Restore deposited</summary><StatusForm id={cheque.id} to="deposited" label="Save as deposited" depositDate={cheque.depositedOn ?? today} depositMin={cheque.chequeDate} depositMax={today} onDone={close} /></details> : null}</> : null}
              {waiting && !blank && !cheque.chequeDate ? <p className="text-sm text-muted-foreground">Add the written date before recording a deposit.</p> : null}
              {(waiting && !blank) || cheque.status === "deposited" ? <StatusForm id={cheque.id} to="cancelled" label="Cancel cheque" variant="ghost" confirm="Cancel this cheque? It stops reminding." onDone={close} /> : null}
              {!waiting ? <StatusForm id={cheque.id} to="waiting" label={blank ? "Restore blank cheque" : "Put back to waiting"} variant="ghost" confirm="Put this cheque back to waiting? Any deposit date is cleared and date-based reminders resume." onDone={close} /> : null}
            </div>
          </section>

          <section className={section} aria-label="Cheque details">
            <h3 className={heading}>Details and documents</h3>
            <details className={row}><summary className="cursor-pointer text-sm font-medium">Edit details</summary><ChequeForm cheque={cheque} today={today} onDone={close} /></details>
            <details className={row}><summary className="cursor-pointer text-sm font-medium">Manage photos <span className="ml-1 text-muted-foreground">{photos.length} of 2</span></summary><ChequePhotos chequeId={cheque.id} chequeDate={cheque.chequeDate} photos={photos} /></details>
            {(returned || cheque.status === "settled" || returnDocument) ? <details className={row}><summary className="cursor-pointer text-sm font-medium">Return CRN {returnDocument ? "· attached" : "· add document"}</summary><ChequeReturn chequeId={cheque.id} document={returnDocument} /></details> : null}
          </section>

          {cheque.statusHistory.length > 0 ? <section className={section}><h3 className={heading}>History · {cheque.statusHistory.length} changes</h3><ol className="space-y-1 text-xs text-muted-foreground">{cheque.statusHistory.map((event, index) => <li key={index}>{STATUS_LABELS[event.from]} → {STATUS_LABELS[event.to]} · {new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Colombo", dateStyle: "medium" }).format(new Date(event.at))}{event.kindFrom ? " · filled in" : ""}{event.depositedOn ? ` · deposited ${event.depositedOn}` : ""}{event.completedOn ? ` · completed ${event.completedOn}` : ""}{event.discardReason ? ` · ${event.discardReason}` : ""}{event.settlementNote ? ` · ${event.settlementNote}` : ""}</li>)}</ol>{cheque.settlementNote ? <p className="pt-2 text-sm text-muted-foreground">Settlement: {cheque.settlementNote}</p> : null}</section> : null}

          <form action={deleteCheque} className="pt-4"><input type="hidden" name="id" value={cheque.id} /><SubmitButton variant="ghost" size="sm" className="text-destructive" confirm="Permanently delete this cheque and its private files? This cannot be undone."><Trash2 aria-hidden /> Delete permanently</SubmitButton></form>
        </div>}
      </SheetPanel>
    </>
  );
}
