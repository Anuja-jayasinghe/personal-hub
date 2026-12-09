import { ChequeManageMenu } from "@/components/cheques/cheque-manage-menu";
import type { Attachment, Cheque } from "@/db/schema";
import { staleLine, viewOf, type ChequeState } from "@/features/cheques/logic";
import { dayMonthIn } from "@/lib/dates";
import { formatMoney } from "@/lib/format";

const CHIP: Partial<Record<ChequeState, string>> = {
  today: "bg-status-soon-soft text-status-soon",
  late: "bg-status-overdue-soft text-status-overdue",
  "going-stale": "bg-status-overdue-soft text-status-overdue",
  stale: "bg-status-overdue-soft text-status-overdue",
  bounced: "bg-status-overdue-soft text-status-overdue",
  unrealised: "bg-status-overdue-soft text-status-overdue",
  discarded: "bg-status-overdue-soft text-status-overdue",
  cleared: "bg-status-ok-soft text-status-ok",
  settled: "bg-status-ok-soft text-status-ok",
};

type Photo = Pick<Attachment, "id" | "fileName" | "mimeType">;

/** A recognisable photo first, then a read-only summary. Changes live in the three-dot menu. */
export function ChequeCard({ cheque, photos, returnDocument, today }: { cheque: Cheque; photos: Photo[]; returnDocument?: Pick<Attachment, "id" | "fileName">; today: string }) {
  const view = viewOf(cheque, today);
  const front = photos[0];
  const previewable = front && ["image/jpeg", "image/png", "image/webp"].includes(front.mimeType);
  const amount = cheque.amount ? formatMoney(Number(cheque.amount)) : "Amount not recorded";
  const discardReason = cheque.status === "discarded" ? cheque.statusHistory.findLast((event) => event.to === "discarded")?.discardReason : null;
  const status = discardReason ? `Discarded · ${discardReason}` : cheque.kind === "blank" && cheque.status === "waiting" ? "Blank · held as security" : view.chip;

  return (
    <li id={`cheque-${cheque.id}`} className="scroll-mt-20 overflow-hidden rounded-[22px] border bg-card text-card-foreground shadow-sm transition-colors hover:border-primary/40">
      {front ? (
        <a href={`/files/${front.id}`} target="_blank" rel="noreferrer" aria-label="Open the front photo of this cheque" className="block overflow-hidden border-b bg-[#ede8db] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
          {previewable ? (
            // The private file route redirects to a short-lived signed URL; Next's image optimiser cannot follow it.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/files/${front.id}`} alt="Front of the cheque" loading="lazy" className="aspect-[2.05/1] w-full object-contain" />
          ) : (
            <span className="flex aspect-[2.05/1] items-center justify-center font-mono text-xs tracking-wider text-slate-700 uppercase">Open front photo</span>
          )}
          <span className="block px-3 py-1.5 font-mono text-[10px] tracking-wide text-slate-700">{photos.length === 2 ? "Front · back also saved" : "Front photo · view full size"}</span>
        </a>
      ) : (
        <div className="relative flex aspect-[2.05/1] flex-col justify-between overflow-hidden border-b border-amber-950/10 bg-[#f4f0e5] p-4 text-slate-800 sm:p-5">
          <div className="flex items-start justify-between gap-2 border-b border-slate-500/30 pb-2">
            <span className="max-w-[65%] truncate font-display text-base font-semibold">{cheque.bank ?? "Bank not recorded"}</span>
            <span className="font-mono text-[10px] tracking-[0.2em] uppercase">Cheque</span>
          </div>
          <div className="space-y-2 font-mono text-[11px] sm:text-xs">
            <p className="border-b border-slate-500/30 pb-1">Issued by <span className="font-semibold">{cheque.fromParty ?? "Not recorded"}</span></p>
            <div className="flex justify-between gap-3 border-b border-slate-500/30 pb-1"><span>{amount}</span><span>{cheque.chequeDate ?? "Undated"}</span></div>
          </div>
          <span className="absolute right-4 bottom-1 font-mono text-[9px] text-slate-500">No front photo</span>
        </div>
      )}

      <div className="flex flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-[10px] tracking-[0.12em] text-muted-foreground uppercase">Received from</p>
            <h3 className="mt-0.5 font-display text-lg leading-tight font-semibold break-words">{cheque.fromParty ?? "Issuer not recorded"}</h3>
            <p className="mt-1 text-xs text-muted-foreground">{cheque.bank ?? "Bank not recorded"}</p>
          </div>
          <ChequeManageMenu cheque={cheque} photos={photos} returnDocument={returnDocument} today={today} />
        </div>
        <div className="flex items-end justify-between gap-3 border-t border-dashed pt-3">
          <div className="min-w-0">
            <p className="font-mono text-[10px] tracking-[0.1em] text-muted-foreground uppercase">Amount</p>
            <p className="font-display text-xl font-semibold tabular-nums">{amount}</p>
          </div>
          <div className="shrink-0 text-right">
            <p className="font-mono text-[10px] tracking-[0.1em] text-muted-foreground uppercase">Cheque date</p>
            <p className="font-mono text-xs">{cheque.chequeDate ? dayMonthIn(cheque.chequeDate, today) : "Undated"}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${CHIP[view.state] ?? "bg-raised text-foreground"}`}>{status}</span>
          {cheque.status === "waiting" && view.staleOn ? <span className="text-xs text-muted-foreground">{staleLine(view.staleOn, today)}</span> : null}
          {cheque.status === "deposited" && cheque.depositedOn ? <span className="text-xs text-muted-foreground">Deposited {dayMonthIn(cheque.depositedOn, today)} · awaiting result</span> : null}
        </div>
        {cheque.note ? <p className="line-clamp-2 text-xs text-muted-foreground">{cheque.note}</p> : null}
      </div>
    </li>
  );
}
