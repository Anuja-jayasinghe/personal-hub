import { allows } from "@/features/people/access";
import { requirePage } from "@/lib/auth";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BillItemCard } from "@/components/bills/bill-item-card";
import { BillsCalendar, type PaidMark } from "@/components/bills/bills-calendar";
import { CommitmentsCard } from "@/components/bills/commitments-card";
import { ElectricityBills } from "@/components/bills/electricity-bills";
import { UpcomingList } from "@/components/bills/upcoming-list";
import { AddBillItemSheet } from "@/components/shared/add-sheets";
import { EmptyState, PageHeader } from "@/components/shell/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { appConfig, isModuleEnabled } from "@/config/app.config";
import { electricityOccurrences } from "@/features/bills/electricity";
import { listBillItems, listPayments } from "@/features/bills/queries";
import { commitments, lastDayOf, occurrencesOf, toBillLike, upcoming } from "@/features/bills/upcoming";
import { listAllBills, listMeters, listUnpaidBillsWithDueDate } from "@/features/electricity/queries";
import { attachmentsByOwner } from "@/features/shared/queries";
import { toPay, toPayNow } from "@/features/bills/line";
import { addMonths, monthOf } from "@/lib/dates";
import { toCents } from "@/lib/decimal";
import { electricityBillHref, meterBillLabel } from "@/features/electricity/links";
import { formatMoney, todayInAppTz } from "@/lib/format";
import { unpaidTotal } from "@/features/electricity/overview";

export const metadata: Metadata = { title: "Bills & subscriptions" };

async function BillsContent({ searchParams }: { searchParams: Promise<{ archived?: string; month?: string }> }) {
  // Bills holds two sections (S.8, C114): bills & subscriptions, and electricity bills. A person sees
  // the page when they may see either, and only the parts they may see.
  const access = await requirePage("signed-in");
  const seeItems = allows(access, "bills", "see");
  const seeElectricity = allows(access, "electricity_bills", "see");
  if (!seeItems && !seeElectricity) notFound();
  const params = await searchParams;
  const showArchived = params.archived === "1";
  const electricityOn = !showArchived && isModuleEnabled("electricity") && seeElectricity;
  const canAddItems = allows(access, "bills", "add");
  const canAddElectricity = electricityOn && allows(access, "electricity_bills", "add");
  const [items, archivedItems, unpaidElectricityWithDueDate, electricityMeters, archivedElectricityMeters, electricityBills] = await Promise.all([
    seeItems ? listBillItems(showArchived) : Promise.resolve([]),
    seeItems ? listBillItems(true) : Promise.resolve([]),
    electricityOn ? listUnpaidBillsWithDueDate() : Promise.resolve([]),
    electricityOn ? listMeters(false) : Promise.resolve([]),
    electricityOn ? listMeters(true) : Promise.resolve([]),
    electricityOn ? listAllBills() : Promise.resolve([]),
  ]);
  const itemIds = items.map((i) => i.id);
  const [files, payments] = await Promise.all([attachmentsByOwner("bill_item", itemIds), listPayments(itemIds)]);
  const receipts = await attachmentsByOwner("bill_payment", payments.map((p) => p.id));
  const today = todayInAppTz(); // after the queries, which opt this render into request time

  // The summaries cover the active items (the list above the archived view is not shown there).
  const bills = showArchived ? [] : items.map(toBillLike);
  const horizon = appConfig.bills.upcomingDays;
  const thisMonth = monthOf(today);
  const lastMonth = addMonths(thisMonth, appConfig.bills.calendarMonthsAhead);
  const requested = params.month && /^\d{4}-(0[1-9]|1[0-2])$/.test(params.month) ? params.month : thisMonth;
  const month = requested < thisMonth ? thisMonth : requested > lastMonth ? lastMonth : requested;
  // Electricity bills are handled here too (C106, reversing C57): due ones join the list, and each meter's bills have their own group below.
  const electricity = electricityOccurrences(unpaidElectricityWithDueDate, today);
  const inMonth = [...bills.flatMap((b) => occurrencesOf(b, today, lastDayOf(month))), ...electricity].filter((o) => monthOf(o.date) === month);
  const soon = upcoming(bills, electricity, today, horizon);
  // What was already paid in the month shown, as green nodes on the calendar (S.5b).
  const nameOfItem = new Map(items.map((i) => [i.id, i.name]));
  const allMeters = [...electricityMeters, ...archivedElectricityMeters];
  const metersWithBills = [...electricityMeters, ...archivedElectricityMeters.filter((m) => electricityBills.some((b) => b.meterId === m.id))];
  const meterById = new Map(allMeters.map((m) => [m.id, m]));
  const paidMarks: PaidMark[] = [
    ...payments
      .filter((p) => monthOf(p.paidDate) === month)
      .map((p) => ({ key: `paid:${p.id}`, date: p.paidDate, title: nameOfItem.get(p.itemId) ?? "Payment", amount: p.amount === null ? null : toCents(p.amount), href: `/bills#item-${p.itemId}` })),
    ...electricityBills
      .filter((b) => b.paidDate && monthOf(b.paidDate) === month)
      .map((b) => {
        const m = meterById.get(b.meterId);
        return {
          key: `paid-e:${b.id}`,
          date: b.paidDate!,
          title: `Electricity · ${m ? meterBillLabel(m) : "meter"}`,
          amount: b.amount === null ? null : toCents(b.amount),
          href: electricityBillHref(b.id),
        };
      }),
  ];
  // To pay now (S.5): this period's bill of each item plus anything late, not every date in the window.
  const payNow = toPayNow(soon.filter((o) => o.kind !== "electricity"), today);
  const scheduledTotal = toPay(payNow);
  const unpaidElectricityBills = electricityBills.filter((b) => b.paidDate === null);
  const electricityTotal = unpaidTotal(unpaidElectricityBills);
  const due = {
    cents: scheduledTotal.cents + electricityTotal.cents,
    withoutAmount: scheduledTotal.withoutAmount + electricityTotal.withoutAmount,
  };
  const electricityWithoutDueDate = unpaidElectricityBills.filter((b) => b.dueDate === null).length;
  const partialBillAccess = (isModuleEnabled("bills") && !seeItems) || (isModuleEnabled("electricity") && !seeElectricity);
  const electricityOptions = canAddElectricity ? electricityMeters.map((meter) => {
    const latest = electricityBills.reduce<(typeof electricityBills)[number] | undefined>((latest, bill) =>
      bill.meterId === meter.id && (!latest || bill.readingDate > latest.readingDate) ? bill : latest, undefined);
    return {
      id: meter.id,
      label: meter.accountNumber ? `${meter.name} · ${meterBillLabel(meter)}` : meter.name,
      previousReading: latest?.currentReading,
      previousDate: latest?.readingDate,
    };
  }) : null;

  return (
    <>
      <PageHeader title={showArchived ? "Archived bills" : "Bills & subscriptions"}
        actions={!showArchived && (canAddItems || canAddElectricity) ? (
          <AddBillItemSheet defaultDate={today} canAddItems={canAddItems} electricityMeters={electricityOptions} />
        ) : undefined} />
      {!showArchived ? (
        <>
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(14rem,1fr)_minmax(0,2fr)]">
            <section aria-labelledby="pay-now-title" className="flex flex-col gap-2 rounded-2xl border bg-deepest p-4 md:p-5">
              <h2 id="pay-now-title" className="text-sm font-semibold">To pay now</h2>
              <p className="font-display text-4xl leading-none font-semibold tracking-tight">{formatMoney(due.cents / 100)}</p>
              {payNow.length || unpaidElectricityBills.length ? (
                <div className="space-y-1 text-sm text-muted-foreground">
                  {payNow.length ? <p>{payNow.length} scheduled {payNow.length === 1 ? "payment" : "payments"} due this period or overdue</p> : null}
                  {unpaidElectricityBills.length ? <p>{unpaidElectricityBills.length} unpaid electricity {unpaidElectricityBills.length === 1 ? "bill" : "bills"} included</p> : null}
                  {electricityWithoutDueDate ? <p className="text-status-soon">{electricityWithoutDueDate} unpaid electricity {electricityWithoutDueDate === 1 ? "bill has" : "bills have"} no due date yet; {electricityWithoutDueDate === 1 ? "its amount is" : "their amounts are"} included.</p> : null}
                  {due.withoutAmount ? <p>{due.withoutAmount} unpaid item{due.withoutAmount === 1 ? "" : "s"} without an amount; not included in the total.</p> : null}
                </div>
              ) : <p className="text-sm text-muted-foreground">Nothing scheduled or unpaid.</p>}
              {partialBillAccess ? <p className="text-xs text-muted-foreground">Totals cover only the bill sections you can access.</p> : null}
            </section>
            <UpcomingList occurrences={soon} today={today} days={horizon} />
          </div>
          <nav aria-label="Bills sections" className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {electricityOn && metersWithBills.length ? <Link href="#electricity" className="min-h-11 content-center text-primary hover:underline">Electricity bills</Link> : null}
            {seeItems ? <Link href="#bill-items" className="min-h-11 content-center text-primary hover:underline">Bills and subscriptions</Link> : null}
          </nav>
          <details id="bill-calendar" open={params.month ? true : undefined} className="scroll-mt-24 rounded-2xl border bg-card">
            <summary className="cursor-pointer px-4 py-3 text-sm font-semibold">Calendar and totals</summary>
            <div className="grid gap-4 border-t p-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <BillsCalendar month={month} today={today} occurrences={inMonth} paid={paidMarks}
                prevMonth={month > thisMonth ? addMonths(month, -1) : null}
                nextMonth={month < lastMonth ? addMonths(month, 1) : null} />
              {seeItems ? <CommitmentsCard data={commitments(bills)} /> : null}
            </div>
          </details>
          {electricityOn ? (
            <ElectricityBills
              meters={metersWithBills}
              bills={electricityBills}
              today={today}
              can={{ add: allows(access, "electricity_bills", "add"), edit: allows(access, "electricity_bills", "edit") }}
            />
          ) : null}
          {seeItems ? <h2 id="bill-items" className="scroll-mt-24 text-lg font-semibold">Bills and subscriptions</h2> : null}
        </>
      ) : null}

      {!seeItems ? null : items.length === 0 ? (
        <EmptyState
          title={showArchived ? "Nothing archived" : "Nothing here yet"}
          hint={showArchived ? "Items you archive show up here." : allows(access, "bills", "add") ? "Add a bill or subscription with its next due date to start tracking it." : "No bills or subscriptions have been shared here yet."}
        />
      ) : (
        <ul className="flex flex-col gap-4">
          {items.map((item) => (
            <BillItemCard key={item.id} item={item} files={files.get(item.id) ?? []} payments={payments.filter((p) => p.itemId === item.id)} receipts={receipts} today={today} can={{ add: allows(access, "bills", "add"), edit: allows(access, "bills", "edit") }} />
          ))}
        </ul>
      )}

      {showArchived ? (
        <Link href="/bills" className="text-sm underline-offset-2 hover:underline">
          ← Back to active items
        </Link>
      ) : archivedItems.length > 0 ? (
        <Link href="/bills?archived=1" className="text-sm text-muted-foreground underline-offset-2 hover:underline">
          Show archived ({archivedItems.length})
        </Link>
      ) : null}
    </>
  );
}

export default function BillsPage(props: PageProps<"/bills">) {
  if (!isModuleEnabled("bills")) notFound();

  return (
    <>
      <Suspense fallback={<div role="status" aria-label="Loading bills" className="flex flex-col gap-4"><Skeleton className="h-36 w-full rounded-3xl" /><div className="grid gap-4 lg:grid-cols-2"><Skeleton className="h-56 w-full rounded-2xl" /><Skeleton className="h-56 w-full rounded-2xl" /></div></div>}>
        <BillsContent searchParams={props.searchParams as Promise<{ archived?: string; month?: string }>} />
      </Suspense>
    </>
  );
}
