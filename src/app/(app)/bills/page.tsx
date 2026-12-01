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
import { NextDaysLine } from "@/components/home/next-days-line";
import { AddBillItemSheet } from "@/components/shared/add-sheets";
import { EmptyState, PageHeader } from "@/components/shell/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { appConfig, isModuleEnabled } from "@/config/app.config";
import { electricityOccurrences } from "@/features/bills/electricity";
import { listBillItems, listPayments } from "@/features/bills/queries";
import { commitments, lastDayOf, occurrencesOf, toBillLike, upcoming } from "@/features/bills/upcoming";
import { listAllBills, listMeters, listUnpaidBillsWithDueDate } from "@/features/electricity/queries";
import { attachmentsByOwner } from "@/features/shared/queries";
import { occurrenceDays, toPay, toPayNow } from "@/features/bills/line";
import { addMonths, monthOf } from "@/lib/dates";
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
  const [items, archivedItems, unpaidElectricity, electricityMeters, electricityBills] = await Promise.all([
    seeItems ? listBillItems(showArchived) : Promise.resolve([]),
    seeItems ? listBillItems(true) : Promise.resolve([]),
    electricityOn ? listUnpaidBillsWithDueDate() : Promise.resolve([]),
    electricityOn ? listMeters(false) : Promise.resolve([]),
    electricityOn ? listAllBills() : Promise.resolve([]),
  ]);
  const files = await attachmentsByOwner("bill_item", items.map((i) => i.id));
  const payments = await listPayments(items.map((i) => i.id));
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
  const electricity = electricityOccurrences(unpaidElectricity, today);
  const inMonth = [...bills.flatMap((b) => occurrencesOf(b, today, lastDayOf(month))), ...electricity].filter((o) => monthOf(o.date) === month);
  const soon = upcoming(bills, electricity, today, horizon);
  // What was already paid in the month shown, as green nodes on the calendar (S.5b).
  const nameOfItem = new Map(items.map((i) => [i.id, i.name]));
  const meterById = new Map(electricityMeters.map((m) => [m.id, m]));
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
  const payNow = toPayNow(soon, today);
  const due = toPay(payNow);

  return (
    <>
      {!showArchived ? (
        <>
          <section aria-label="To pay now" className="flex flex-col gap-1 rounded-3xl border border-border bg-deepest dark:border-raised p-4 md:p-5">
            <div className="flex items-baseline font-mono text-[10.5px] tracking-[0.14em] text-label uppercase">
              <span>To pay now</span>
              <span className="ml-auto">This period and anything late</span>
            </div>
            <p className="font-display text-4xl leading-none font-semibold tracking-tight md:text-5xl">{formatMoney(due.cents / 100)}</p>
            <p className="text-sm text-muted-foreground">
              {payNow.length === 0 ? "Nothing to pay right now." : `${payNow.length} payment${payNow.length === 1 ? "" : "s"}`}
              {due.withoutAmount > 0 ? `, ${due.withoutAmount} without an amount` : ""}
            </p>
          </section>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="order-2 lg:order-1 lg:col-span-2">
              <NextDaysLine days={occurrenceDays(soon, today, horizon)} windowDays={horizon} title={`Due in the next ${horizon} days`} link={null} />
            </div>
            <div className="order-1 lg:order-2">
              <UpcomingList occurrences={soon} today={today} days={horizon} />
            </div>
            <div className="order-3">
              <CommitmentsCard data={commitments(bills)} />
            </div>
          </div>
          <BillsCalendar
            month={month}
            today={today}
            occurrences={inMonth}
            paid={paidMarks}
            prevMonth={month > thisMonth ? addMonths(month, -1) : null}
            nextMonth={month < lastMonth ? addMonths(month, 1) : null}
          />
          {seeElectricity ? (
            <ElectricityBills
              meters={electricityMeters}
              bills={electricityBills}
              today={today}
              can={{ add: allows(access, "electricity_bills", "add"), edit: allows(access, "electricity_bills", "edit") }}
            />
          ) : null}
          {seeItems ? <h2 className="mt-2 font-mono text-[10.5px] font-normal tracking-[0.14em] text-label uppercase">All bills and subscriptions</h2> : null}
        </>
      ) : null}

      {!showArchived && allows(access, "bills", "add") ? (
        <div>
          <AddBillItemSheet defaultDate={today} />
        </div>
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
      <PageHeader title="Bills & subscriptions" description="What you pay again and again, and when it is next due." />
      <Suspense fallback={<div role="status" aria-label="Loading bills" className="flex flex-col gap-4"><Skeleton className="h-36 w-full rounded-3xl" /><div className="grid gap-4 lg:grid-cols-2"><Skeleton className="h-56 w-full rounded-2xl" /><Skeleton className="h-56 w-full rounded-2xl" /></div></div>}>
        <BillsContent searchParams={props.searchParams as Promise<{ archived?: string; month?: string }>} />
      </Suspense>
    </>
  );
}
