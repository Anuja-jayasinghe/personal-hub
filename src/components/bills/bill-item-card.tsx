import { Trash2 } from "lucide-react";
import { BillItemForm } from "@/components/bills/bill-item-form";
import { PaymentForm } from "@/components/bills/payment-form";
import { AttachmentsPanel } from "@/components/shared/attachments-panel";
import { SubmitButton } from "@/components/shared/submit-button";
import type { Attachment, BillItem, BillPayment } from "@/db/schema";
import { archiveBillItem, deleteBillItem, deleteBillPayment, markBillItemPaid, unarchiveBillItem, updateBillItem, updateBillPayment } from "@/features/bills/actions";
import { sortPayments } from "@/features/bills/payments";
import { billDayWording, FREQUENCY_LABELS, markPaidHelp, paymentFor, rollForward } from "@/features/bills/schedule";
import { describeDays } from "@/features/reminders/engine";
import { dayMonthIn, daysBetween } from "@/lib/dates";
import { formatMoney } from "@/lib/format";

/** A compact bill row; payment is the primary action and maintenance stays in Details. */
export function BillItemCard({
  item,
  files,
  payments,
  receipts,
  today,
  can,
}: {
  item: BillItem;
  files: Attachment[];
  /** This item's payments, any order. */
  payments: BillPayment[];
  /** Receipts attached to payments, by payment id. */
  receipts: Map<string, Attachment[]>;
  today: string;
  can: { add: boolean; edit: boolean };
}) {
  const history = sortPayments(payments);
  const lastPaid = history[0];
  const shownDue = item.autopay ? rollForward(item, today) : item.nextDueDate;
  const days = shownDue ? daysBetween(today, shownDue) : null;
  const long = (ymd: string) => dayMonthIn(ymd, today);
  const billDay = item.nextDueDate ? billDayWording(item, item.nextDueDate, today) : null;
  const tone = days === null ? "text-muted-foreground" : days < 0 ? "font-medium text-status-overdue" : days <= 7 ? "text-status-soon" : "text-muted-foreground";

  return (
    <li id={`item-${item.id}`} className="scroll-mt-20 py-4 first:pt-3 last:pb-3">
      <div className="grid gap-x-4 gap-y-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <h3 className="text-base font-semibold leading-snug">{item.name}</h3>
            <span className="text-xs text-muted-foreground">
              {item.kind === "subscription" ? "Subscription" : "Bill"} · {FREQUENCY_LABELS[item.frequency]}
              {item.autopay ? " · Autopay" : ""}
            </span>
          </div>
          <p className="mt-1 flex flex-wrap items-baseline gap-x-2 text-sm">
            {shownDue && billDay && !billDay.payable ? (
              <>
                <span>Next bill {billDay.nextBill}</span>
                <span className="text-muted-foreground">Payable from {billDay.payableFrom}</span>
              </>
            ) : shownDue && billDay?.payable ? (
              <>
                <span>Bill of {billDay.billOf} · pay by {billDay.payBy}</span>
                {days !== null ? <span className={tone}>{describeDays(days)}</span> : null}
              </>
            ) : shownDue ? (
              <>
                <span>{item.autopay ? "Next charge" : "Due"} {dayMonthIn(shownDue, today)}</span>
                {days !== null ? <span className={tone}>{describeDays(days)}</span> : null}
              </>
            ) : <span className="text-muted-foreground">No upcoming due date</span>}
            {item.amount !== null ? <span className="font-medium tabular-nums">Usually {formatMoney(Number(item.amount))}</span> : null}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:col-span-2 sm:justify-end">
          {can.add && !item.archivedAt && item.nextDueDate && !(billDay && !billDay.payable) ? (
            <details className="group w-full">
              <summary className="inline-flex min-h-9 cursor-pointer list-none items-center rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground outline-none transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden sm:ml-auto">
                Mark paid
              </summary>
              <div className="mt-3 w-full rounded-lg border border-border bg-background p-3">
                <p className="mb-3 text-sm text-muted-foreground">{markPaidHelp({ ...item, nextDueDate: item.nextDueDate }, long, today)}</p>
                <PaymentForm action={markBillItemPaid} itemId={item.id} defaultDate={today} defaultAmount={item.amount} />
              </div>
            </details>
          ) : null}
        </div>
        <details className="group/details sm:col-span-2">
            <summary className="inline-flex min-h-9 cursor-pointer list-none items-center rounded-lg px-3 text-sm font-medium text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
              Details
            </summary>
            <div className="mt-3 grid gap-3 border-t border-border pt-3 text-sm">
              {lastPaid ? <p className="text-muted-foreground">
                Last paid {dayMonthIn(lastPaid.paidDate, today)}{lastPaid.amount !== null ? ` · ${formatMoney(Number(lastPaid.amount))}` : ""}
              </p> : null}
              {item.paymentMethod ? <p><span className="text-muted-foreground">Payment method:</span> {item.paymentMethod}</p> : null}
              {item.notes ? <p className="whitespace-pre-wrap"><span className="text-muted-foreground">Notes:</span> {item.notes}</p> : null}

              <details>
                <summary className="cursor-pointer py-1 text-muted-foreground hover:text-foreground">Payment history ({history.length})</summary>
                {history.length === 0 ? (
                  <p className="border-t border-border py-2 text-muted-foreground">No payments recorded yet.</p>
                ) : (
                  <ul className="mt-2 divide-y divide-border border-y border-border">
                    {history.map((p) => (
                      <li key={p.id} className="py-3">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className="font-medium">{dayMonthIn(p.paidDate, today)}</span>
                          {p.amount !== null ? <span>{formatMoney(Number(p.amount))}</span> : null}
                          <span className="text-muted-foreground">for {paymentFor(item, p.dueDate, long, today)}</span>
                          {p.note ? <span className="text-muted-foreground">{p.note}</span> : null}
                          {can.edit ? <form action={deleteBillPayment} className="ml-auto">
                            <input type="hidden" name="id" value={p.id} />
                            <SubmitButton variant="ghost" size="icon-sm" aria-label={`Delete payment from ${dayMonthIn(p.paidDate, today)}`} confirm="Delete this payment and its receipts? If it is the latest one, the item goes back to being due on the date it settled.">
                              <Trash2 aria-hidden />
                            </SubmitButton>
                          </form> : null}
                        </div>
                        {can.edit ? <details className="mt-2">
                          <summary className="cursor-pointer py-1 text-xs text-muted-foreground">Edit payment</summary>
                          <div className="border-t border-border pt-3"><PaymentForm action={updateBillPayment} payment={p} /></div>
                        </details> : null}
                        {(receipts.get(p.id) ?? []).length > 0 || can.add ? <details className="mt-2">
                          <summary className="cursor-pointer py-1 text-xs text-muted-foreground">Receipts ({(receipts.get(p.id) ?? []).length})</summary>
                          <div className="border-t border-border pt-3"><AttachmentsPanel owner={{ ownerType: "bill_payment", ownerId: p.id }} items={receipts.get(p.id) ?? []} canAdd={can.add} canEdit={can.edit} /></div>
                        </details> : null}
                      </li>
                    ))}
                  </ul>
                )}
              </details>

              {can.edit ? <details>
                <summary className="cursor-pointer py-1 text-muted-foreground hover:text-foreground">Edit bill details</summary>
                <div className="border-t border-border pt-3"><BillItemForm action={updateBillItem} item={item} /></div>
              </details> : null}
              {files.length > 0 || can.add ? <details>
                <summary className="cursor-pointer py-1 text-muted-foreground hover:text-foreground">Documents ({files.length})</summary>
                <div className="border-t border-border pt-3"><AttachmentsPanel owner={{ ownerType: "bill_item", ownerId: item.id }} items={files} canAdd={can.add} canEdit={can.edit} /></div>
              </details> : null}

              {can.edit ? <div className="flex flex-wrap gap-3 border-t border-border pt-3">
                <form action={item.archivedAt ? unarchiveBillItem : archiveBillItem}>
                  <input type="hidden" name="id" value={item.id} />
                  <SubmitButton variant="outline" size="sm" confirm={item.archivedAt ? undefined : `Archive "${item.name}"? It stops reminding and is kept.`}>
                    {item.archivedAt ? "Unarchive" : "Archive"}
                  </SubmitButton>
                </form>
                <form action={deleteBillItem}>
                  <input type="hidden" name="id" value={item.id} />
                  <SubmitButton variant="ghost" size="sm" confirm={`Permanently delete "${item.name}", its payment history and all its documents? This cannot be undone.`}>
                    <Trash2 aria-hidden /> Delete permanently
                  </SubmitButton>
                </form>
              </div> : null}
            </div>
          </details>
      </div>
    </li>
  );
}
