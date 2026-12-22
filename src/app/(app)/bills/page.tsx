import { allows } from "@/features/people/access";
import { requirePage } from "@/lib/auth";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BillItemCard } from "@/components/bills/bill-item-card";
import { BillsCalendar, type PaidMark } from "@/components/bills/bills-calendar";
import { CommitmentsCard } from "@/components/bills/commitments-card";
import { BillRow } from "@/components/bills/electricity-bill-row";
import { BillsPapers, type LineDetail } from "@/components/bills/papers";
import { AddBillItemSheet } from "@/components/shared/add-sheets";
import { EmptyState, PageHeader } from "@/components/shell/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { appConfig, isModuleEnabled } from "@/config/app.config";
import { electricityOccurrences } from "@/features/bills/electricity";
import { listBillItems, listPayments } from "@/features/bills/queries";
import { commitments, lastDayOf, occurrencesOf, toBillLike } from "@/features/bills/upcoming";
import { listAllBills, listMeters, listUnpaidBillsWithDueDate } from "@/features/electricity/queries";
import { attachmentsByOwner } from "@/features/shared/queries";
import { billsPaper } from "@/features/bills/paper";
import { sortPayments } from "@/features/bills/payments";
import { billDayWording, FREQUENCY_LABELS } from "@/features/bills/schedule";
import { formatKwh } from "@/features/electricity/usage";
import { addMonths, dayMonthIn, monthOf } from "@/lib/dates";
import { toCents } from "@/lib/decimal";
import { electricityBillHref, meterBillLabel } from "@/features/electricity/links";
import { formatMoney, todayInAppTz } from "@/lib/format";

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
  const canAddItems = allows(access, "bills", "edit");
  const canAddElectricity = electricityOn && allows(access, "electricity_bills", "edit");
  const [items, archivedItems, unpaidElectricityWithDueDate, electricityMeters, archivedElectricityMeters, electricityBills] = await Promise.all([
    seeItems ? listBillItems(showArchived) : Promise.resolve([]),
    seeItems ? listBillItems(true) : Promise.resolve([]),
    electricityOn ? listUnpaidBillsWithDueDate() : Promise.resolve([]),
    electricityOn ? listMeters(false) : Promise.resolve([]),
    electricityOn ? listMeters(true) : Promise.resolve([]),
    electricityOn ? listAllBills() : Promise.resolve([]),
  ]);
  const itemIds = items.map((i) => i.id);
  // The paid receipt also shows what was paid on items archived since.
  const paidItemIds = showArchived ? itemIds : [...itemIds, ...archivedItems.map((i) => i.id)];
  const [files, payments] = await Promise.all([attachmentsByOwner("bill_item", itemIds), listPayments(paidItemIds)]);
  const receipts = await attachmentsByOwner("bill_payment", payments.map((p) => p.id));
  const today = todayInAppTz(); // after the queries, which opt this render into request time

  // The summaries cover the active items (the list above the archived view is not shown there).
  const bills = showArchived ? [] : items.map(toBillLike);
  const thisMonth = monthOf(today);
  const lastMonth = addMonths(thisMonth, appConfig.bills.calendarMonthsAhead);
  const requested = params.month && /^\d{4}-(0[1-9]|1[0-2])$/.test(params.month) ? params.month : thisMonth;
  const month = requested < thisMonth ? thisMonth : requested > lastMonth ? lastMonth : requested;
  // Electricity bills are handled here too (C106, reversing C57): due ones join the list, and each meter's bills have their own group below.
  const electricity = electricityOccurrences(unpaidElectricityWithDueDate, today);
  const inMonth = [...bills.flatMap((b) => occurrencesOf(b, today, lastDayOf(month))), ...electricity].filter((o) => monthOf(o.date) === month);
  // What was already paid in the month shown, as green nodes on the calendar (S.5b).
  const nameOfItem = new Map([...items, ...archivedItems].map((i) => [i.id, i.name]));
  const allMeters = [...electricityMeters, ...archivedElectricityMeters];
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
  const paper = billsPaper({ items: showArchived ? [] : items, payments, itemNames: nameOfItem, electricityBills, meters: allMeters, today });
  const details: Record<string, LineDetail> = {};
  if (!showArchived) {
    const canItems = allows(access, "bills", "edit");
    for (const item of items) {
      const own = sortPayments(payments.filter((p) => p.itemId === item.id));
      const facts: [string, string][] = [["How often", FREQUENCY_LABELS[item.frequency] + (item.autopay ? " · autopay" : "")]];
      const day = item.nextDueDate ? billDayWording(item, item.nextDueDate, today) : null;
      if (day?.payable) facts.push(["Bill of", day.billOf], ["Pay by", day.payBy]);
      if (day && !day.payable) facts.push(["Next bill", day.nextBill], ["Payable from", day.payableFrom]);
      if (item.paymentMethod) facts.push(["Paid with", item.paymentMethod]);
      for (const p of own.slice(0, 3)) facts.push([`Paid ${dayMonthIn(p.paidDate, today)}`, p.amount === null ? "—" : formatMoney(Number(p.amount))]);
      details[`item:${item.id}`] = {
        facts,
        usualAmount: item.amount,
        more: (
          <ul key={item.id}>
            <BillItemCard item={item} files={files.get(item.id) ?? []} payments={own} receipts={receipts} today={today} can={{ add: canItems, edit: canItems }} />
          </ul>
        ),
      };
    }
    const canElectricity = allows(access, "electricity_bills", "edit");
    for (const bill of electricityBills) {
      const meter = meterById.get(bill.meterId);
      const facts: [string, string][] = [["Billed", dayMonthIn(bill.billDate, today)], ["Used", formatKwh(toCents(bill.units))]];
      if (bill.paidDate) facts.push(["Paid", dayMonthIn(bill.paidDate, today)]);
      else if (bill.dueDate) facts.push(["Due", dayMonthIn(bill.dueDate, today)]);
      if (meter?.accountNumber) facts.push(["Account", meter.accountNumber]);
      if (meter?.archivedAt) facts.push(["Meter", "Archived"]);
      details[`electricity:${bill.id}`] = {
        facts,
        more: (
          <ul key={bill.id}>
            <BillRow bill={bill} today={today} meterName={meter?.name ?? "meter"} canEdit={canElectricity} />
          </ul>
        ),
      };
    }
  }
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
      <PageHeader title={showArchived ? "Archived bills" : "Bills"}
        actions={!showArchived && (canAddItems || canAddElectricity) ? (
          <AddBillItemSheet defaultDate={today} canAddItems={canAddItems} electricityMeters={electricityOptions} />
        ) : undefined} />
      {!showArchived ? (
        <BillsPapers
          paper={paper}
          details={details}
          today={today}
          can={{ items: allows(access, "bills", "edit"), electricity: allows(access, "electricity_bills", "edit") }}
          archivedCount={archivedItems.length}
          notes={[
            ...(paper.withoutAmount > 0 ? ["Bills without an amount are not in the total."] : []),
            ...(partialBillAccess ? ["Total covers the bill sections you can access."] : []),
          ]}
        />
      ) : items.length === 0 ? (
        <EmptyState title="Nothing archived" hint="Items you archive show up here." />
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {items.map((item) => (
            <BillItemCard key={item.id} item={item} files={files.get(item.id) ?? []} payments={payments.filter((p) => p.itemId === item.id)} receipts={receipts} today={today} can={{ add: allows(access, "bills", "edit"), edit: allows(access, "bills", "edit") }} />
          ))}
        </ul>
      )}

      {!showArchived ? <details id="bill-calendar" open={params.month ? true : undefined} className="scroll-mt-24 rounded-xl border bg-card">
        <summary className="cursor-pointer px-4 py-3 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Calendar and totals</summary>
        <div className="grid gap-4 border-t p-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <BillsCalendar month={month} today={today} occurrences={inMonth} paid={paidMarks}
            prevMonth={month > thisMonth ? addMonths(month, -1) : null}
            nextMonth={month < lastMonth ? addMonths(month, 1) : null} />
          {seeItems ? <CommitmentsCard data={commitments(bills)} /> : null}
        </div>
      </details> : null}

      {showArchived ? (
        <Link href="/bills" className="text-sm underline-offset-2 hover:underline">
          ← Back to active items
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
