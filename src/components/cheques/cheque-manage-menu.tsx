"use client";

import { Trash2 } from "lucide-react";
import { ChequeForm } from "@/components/cheques/cheque-form";
import { ChequePhotos } from "@/components/cheques/cheque-photos";
import { ChequeReturn } from "@/components/cheques/cheque-return";
import { WriteAndDepositForm } from "@/components/cheques/write-and-deposit-form";
import { PopoverButton } from "@/components/electricity/popover-button";
import { StatusForm } from "@/components/cheques/status-form";
import { SubmitButton } from "@/components/shared/submit-button";
import type { Attachment, Cheque } from "@/db/schema";
import { deleteCheque } from "@/features/cheques/actions";
import { STATUS_LABELS } from "@/features/cheques/logic";

type Photo = Pick<Attachment, "id" | "fileName" | "mimeType">;
const row = "flex min-h-11 cursor-pointer items-center justify-between gap-3 py-1 text-sm";

/** Keeps controls off the read-only cheque face; every change to a cheque starts here. */
export function ChequeManageMenu({ cheque, photos, returnDocument, today }: { cheque: Cheque; photos: Photo[]; returnDocument?: Pick<Attachment, "id" | "fileName">; today: string }) {
  const waiting = cheque.status === "waiting";
  const blank = cheque.kind === "blank";
  const returned = cheque.status === "bounced" || cheque.status === "unrealised";
  return (
    <PopoverButton ariaLabel={`Manage cheque from ${cheque.fromParty ?? "unknown issuer"}`} icon="more" align="end" variant="ghost" className="size-9 shrink-0 rounded-full border bg-background/70">
      {(close) => (
        <div className="flex flex-col divide-y px-1">
          <div className="flex flex-col gap-2 pb-3">
            <p className="font-mono text-[10px] tracking-[0.12em] text-muted-foreground uppercase">Next step</p>
            {waiting && blank ? (
              <>
                <details>
                  <summary className={row}>Write and deposit</summary>
                  <WriteAndDepositForm id={cheque.id} today={today} onDone={close} />
                </details>
                <StatusForm id={cheque.id} to="returned_to_issuer" label="Returned to issuer" confirm="Mark this blank cheque as returned to its issuer?" onDone={close} />
                <details>
                  <summary className={row}>Discard or mark lost</summary>
                  <StatusForm id={cheque.id} to="discarded" label="Save outcome" confirm="Record this blank cheque as damaged or lost?" onDone={close} />
                </details>
              </>
            ) : null}
            {waiting && !blank && cheque.chequeDate && cheque.chequeDate <= today ? (
              <details>
                <summary className={row}>Mark deposited</summary>
                <StatusForm id={cheque.id} to="deposited" label="Save as deposited" depositDate={today} depositMin={cheque.chequeDate} depositMax={today} onDone={close} />
              </details>
            ) : null}
            {cheque.status === "deposited" ? (
              <>
                <StatusForm id={cheque.id} to="cleared" label="Mark realised" completedDate={today} onDone={close} />
                <StatusForm id={cheque.id} to="bounced" label="It bounced" confirm="Mark this cheque as bounced?" onDone={close} />
                <StatusForm id={cheque.id} to="unrealised" label="It was unrealised" confirm="Mark this cheque as unrealised?" onDone={close} />
              </>
            ) : null}
            {returned ? (
              <>
                <StatusForm id={cheque.id} to="settled" label="Mark settled" completedDate={today} onDone={close} />
                {cheque.chequeDate ? (
                  <details><summary className={row}>Restore deposited</summary><StatusForm id={cheque.id} to="deposited" label="Save as deposited" depositDate={cheque.depositedOn ?? today} depositMin={cheque.chequeDate} depositMax={today} onDone={close} /></details>
                ) : null}
              </>
            ) : null}
            {waiting && !blank ? <StatusForm id={cheque.id} to="cancelled" label="Cancel this cheque" confirm="Cancel this cheque? It stops reminding." onDone={close} /> : null}
            {cheque.status === "deposited" ? <StatusForm id={cheque.id} to="cancelled" label="Cancel this cheque" confirm="Cancel this cheque? It stops reminding." onDone={close} /> : null}
            {!waiting ? <StatusForm id={cheque.id} to="waiting" label={blank ? "Restore blank cheque" : "Put back to waiting"} variant="ghost" confirm="Put this cheque back to waiting? Any deposit date is cleared and date-based reminders resume." onDone={close} /> : null}
            {waiting && !blank && !cheque.chequeDate ? <p className="text-xs text-muted-foreground">Add the written date before recording a deposit.</p> : null}
          </div>
          <div className="py-1">
            <details><summary className={row}>Edit details</summary><div className="pb-3"><ChequeForm cheque={cheque} today={today} onDone={close} /></div></details>
            <details><summary className={row}><span>Photos</span><span className="font-mono text-xs text-muted-foreground">{photos.length} of 2</span></summary><div className="pb-3"><ChequePhotos chequeId={cheque.id} chequeDate={cheque.chequeDate} photos={photos} /></div></details>
            {(returned || cheque.status === "settled" || returnDocument) ? <details><summary className={row}>Return CRN {returnDocument ? "· attached" : "· add document"}</summary><div className="pb-3"><ChequeReturn chequeId={cheque.id} document={returnDocument} /></div></details> : null}
            {cheque.statusHistory.length > 0 ? <details><summary className={row}>History · {cheque.statusHistory.length} changes</summary><ol className="space-y-1 pb-3 text-xs text-muted-foreground">{cheque.statusHistory.map((event, index) => <li key={index}>{STATUS_LABELS[event.from]} → {STATUS_LABELS[event.to]} · {new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Colombo", dateStyle: "medium" }).format(new Date(event.at))}{event.kindFrom ? " · filled in" : ""}{event.depositedOn ? ` · deposited ${event.depositedOn}` : ""}{event.completedOn ? ` · completed ${event.completedOn}` : ""}{event.discardReason ? ` · ${event.discardReason}` : ""}{event.settlementNote ? ` · ${event.settlementNote}` : ""}</li>)}</ol></details> : null}
            {cheque.settlementNote ? <p className="py-2 text-sm text-muted-foreground">Settlement: {cheque.settlementNote}</p> : null}
          </div>
          <form action={deleteCheque} className="pt-2">
            <input type="hidden" name="id" value={cheque.id} />
            <SubmitButton variant="ghost" size="sm" className="text-destructive" confirm="Permanently delete this cheque and its private files? This cannot be undone."><Trash2 aria-hidden /> Delete permanently</SubmitButton>
          </form>
        </div>
      )}
    </PopoverButton>
  );
}
