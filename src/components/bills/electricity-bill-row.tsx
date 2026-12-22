import { Trash2 } from "lucide-react";
import { BillChip } from "@/components/electricity/bill-chip";
import { BillForm } from "@/components/electricity/bill-form";
import { MarkPaidButton, PaidStamp } from "@/components/electricity/mark-paid";
import { PopoverButton } from "@/components/electricity/popover-button";
import { SubmitButton } from "@/components/shared/submit-button";
import type { ElectricityBill } from "@/db/schema";
import { deleteBill, markBillUnpaid, updateBill } from "@/features/electricity/actions";
import { billStatus } from "@/features/electricity/bill-logic";
import { formatKwh } from "@/features/electricity/usage";
import { toCents } from "@/lib/decimal";
import { dayMonthIn, monthOf } from "@/lib/dates";
import { formatMoney, formatMonth } from "@/lib/format";

/** One electricity bill with everything you can do to it: mark paid or unpaid, edit, delete. */
export function BillRow({ bill, today, meterName, canEdit }: { bill: ElectricityBill; today: string; meterName: string; canEdit: boolean }) {
  const status = billStatus(bill, today);
  const month = formatMonth(monthOf(bill.readingDate));
  const showDue = bill.dueDate !== null && status.state !== "paid";
  const amount = bill.amount !== null ? formatMoney(Number(bill.amount)) : null;
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-raised py-2.5 text-sm">
      {/* On a phone the amount sits under the month, and an unpaid bill's "More" button moves up beside the info with the
          status and Mark paid on the line below it (`max-sm:order-*`): squeezed into one row, "due 29 Nov" broke over
          three lines, the kWh ran into the amount and the "…" was left alone on a line of its own (issue #42). */}
      <span className="min-w-0 flex-1 max-sm:basis-44">
        <span className="block">
          <span className="font-mono text-xs font-semibold uppercase">{month}</span>
          <span className="text-muted-foreground"> · {formatKwh(toCents(bill.units))}</span>
        </span>
        {amount ? <span className="block font-mono text-xs whitespace-nowrap text-muted-foreground tabular-nums sm:hidden">{amount}</span> : null}
        {showDue ? <span className="block text-xs text-muted-foreground">due {dayMonthIn(bill.dueDate!, today)}</span> : null}
      </span>
      {amount ? <span className="hidden font-mono text-xs whitespace-nowrap text-muted-foreground tabular-nums sm:inline">{amount}</span> : null}
      {status.state === "paid" ? (
        <PaidStamp billId={bill.id} />
      ) : (
        <span className="max-sm:order-2">
          <BillChip status={status} />
        </span>
      )}
      {canEdit && status.state !== "paid" ? (
        <span className="max-sm:order-2">
          <MarkPaidButton billId={bill.id} what={`${meterName}'s ${month} bill`} amount={amount} today={today} size="sm" />
        </span>
      ) : null}
      {canEdit ? (
      <span className={`ml-auto ${status.state === "paid" ? "" : "max-sm:order-1"}`}>
        <PopoverButton variant="ghost" icon="more" ariaLabel={`More for the ${month} bill`} align="end">
          <div className="flex flex-col gap-2 p-1">
            {status.state === "paid" ? (
              <form action={markBillUnpaid}>
                <input type="hidden" name="id" value={bill.id} />
                <SubmitButton variant="outline" size="sm">
                  Mark unpaid
                </SubmitButton>
              </form>
            ) : null}
            <details className="rounded-md border">
              <summary className="cursor-pointer px-3 py-1.5 text-sm">Edit this bill</summary>
              <div className="border-t p-3">
                <BillForm action={updateBill} bill={bill} />
              </div>
            </details>
            <form action={deleteBill}>
              <input type="hidden" name="id" value={bill.id} />
              <SubmitButton variant="ghost" size="sm" confirm="Delete this bill? This cannot be undone.">
                <Trash2 aria-hidden /> Delete bill
              </SubmitButton>
            </form>
          </div>
        </PopoverButton>
      </span>
      ) : null}
    </li>
  );
}
