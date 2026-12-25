import { allows } from "@/features/people/access";
import { requirePage } from "@/lib/auth";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AddBillButton, BillSlipProvider, FirstBillButton, UntilWriting } from "@/components/bills/add-bill";
import { BillsPapers, type LineDetail } from "@/components/bills/papers";
import { AttachmentsPanel } from "@/components/shared/attachments-panel";
import { EmptyPage } from "@/components/shell/empty-page";
import { PageHeader } from "@/components/shell/page-header";
import { isModuleEnabled } from "@/config/app.config";
import { billsPaper } from "@/features/bills/paper";
import { sortPayments } from "@/features/bills/payments";
import { linePrints } from "@/features/bills/print";
import { listBillItems, listPayments } from "@/features/bills/queries";
import { billDayWording, FREQUENCY_LABELS } from "@/features/bills/schedule";
import { listAllBills, listMeters } from "@/features/electricity/queries";
import { formatKwh } from "@/features/electricity/usage";
import { dayStamp } from "@/features/home/home";
import { attachmentsByOwner } from "@/features/shared/queries";
import { dayMonthIn } from "@/lib/dates";
import { toCents } from "@/lib/decimal";
import { todayInAppTz } from "@/lib/format";

export const metadata: Metadata = { title: "Bills & subscriptions" };

async function BillsContent() {
  // Bills holds two sections (S.8, C114): bills & subscriptions, and electricity bills. A person sees
  // the page when they may see either, and only the parts they may see.
  const access = await requirePage("signed-in");
  const seeItems = allows(access, "bills", "see");
  const seeElectricity = allows(access, "electricity_bills", "see");
  if (!seeItems && !seeElectricity) notFound();
  const canItems = allows(access, "bills", "edit");
  const canElectricity = allows(access, "electricity_bills", "edit");
  const electricityOn = isModuleEnabled("electricity") && seeElectricity;
  const [activeItems, archivedItems, electricityMeters, archivedElectricityMeters, electricityBills] = await Promise.all([
    seeItems ? listBillItems(false) : Promise.resolve([]),
    seeItems ? listBillItems(true) : Promise.resolve([]),
    electricityOn ? listMeters(false) : Promise.resolve([]),
    electricityOn ? listMeters(true) : Promise.resolve([]),
    electricityOn ? listAllBills() : Promise.resolve([]),
  ]);
  const items = [...activeItems, ...archivedItems];
  const itemIds = items.map((i) => i.id);
  const [files, payments] = await Promise.all([attachmentsByOwner("bill_item", itemIds), listPayments(itemIds)]);
  const receipts = await attachmentsByOwner("bill_payment", payments.map((p) => p.id));
  const today = todayInAppTz(); // after the queries, which opt this render into request time

  const meterById = new Map([...electricityMeters, ...archivedElectricityMeters].map((m) => [m.id, m]));
  const nameOfItem = new Map(items.map((i) => [i.id, i.name]));
  const paper = billsPaper({ items, payments, itemNames: nameOfItem, electricityBills, meters: [...meterById.values()], today });
  const prints = linePrints({ paper, items, payments, electricityBills, meters: [...meterById.values()], today });

  const details: Record<string, LineDetail> = {};
  for (const item of items) {
    const facts: [string, string][] = [["How often", FREQUENCY_LABELS[item.frequency] + (item.autopay ? " · autopay" : "")]];
    const day = item.nextDueDate ? billDayWording(item, item.nextDueDate, today) : null;
    if (day?.payable) facts.push(["Bill of", day.billOf], ["Pay by", day.payBy]);
    if (day && !day.payable) facts.push(["Next bill", day.nextBill], ["Payable from", day.payableFrom]);
    if (item.paymentMethod) facts.push(["Paid with", item.paymentMethod]);
    if (item.notes) facts.push(["Notes", item.notes]);
    const own = files.get(item.id) ?? [];
    details[`item:${item.id}`] = {
      facts,
      item: {
        id: item.id,
        kind: item.kind,
        name: item.name,
        frequency: item.frequency,
        nextDueDate: item.nextDueDate,
        anchorDay: item.anchorDay,
        amount: item.amount,
        autopay: item.autopay,
        paymentMethod: item.paymentMethod,
        notes: item.notes,
      },
      history: sortPayments(payments.filter((p) => p.itemId === item.id)).map((p) => p.id),
      papersCount: own.length,
      papers: <AttachmentsPanel key={item.id} owner={{ ownerType: "bill_item", ownerId: item.id }} items={own} canAdd={canItems} canEdit={canItems} />,
    };
  }
  for (const bill of electricityBills) {
    const meter = meterById.get(bill.meterId);
    const facts: [string, string][] = [["Billed", dayMonthIn(bill.billDate, today)], ["Used", formatKwh(toCents(bill.units))]];
    if (meter?.accountNumber) facts.push(["Account", meter.accountNumber]);
    if (meter?.archivedAt) facts.push(["Meter", "Archived"]);
    if (bill.notes) facts.push(["Notes", bill.notes]);
    details[`electricity:${bill.id}`] = {
      facts,
      reading: { id: bill.id, name: `Electricity ${meter?.name ?? "meter"}`, previousReading: bill.previousReading, currentReading: bill.currentReading, amount: bill.amount },
    };
  }
  const slipPayments = Object.fromEntries(
    payments.map((p) => [
      p.id,
      {
        fileCount: receipts.get(p.id)?.length ?? 0,
        id: p.id,
        name: nameOfItem.get(p.itemId) ?? "Payment",
        amount: p.amount,
        paidDate: p.paidDate,
        note: p.note,
        receipts: <AttachmentsPanel key={p.id} owner={{ ownerType: "bill_payment", ownerId: p.id }} items={receipts.get(p.id) ?? []} canAdd={canItems} canEdit={canItems} />,
      },
    ]),
  );
  const meters = electricityOn && canElectricity ? electricityMeters.map((meter) => {
    const latest = electricityBills.reduce<(typeof electricityBills)[number] | undefined>((latest, bill) =>
      bill.meterId === meter.id && (!latest || bill.readingDate > latest.readingDate) ? bill : latest, undefined);
    return { id: meter.id, label: meter.name, previousReading: latest?.currentReading, previousDate: latest?.readingDate };
  }) : null;
  const partialBillAccess = (isModuleEnabled("bills") && !seeItems) || (isModuleEnabled("electricity") && !seeElectricity);

  // Someone with a meter can still write its first electricity bill, on the papers.
  const nothing = items.length === 0 && electricityBills.length === 0 && !meters?.length;

  return (
    <BillSlipProvider>
      <PageHeader title="Bills" stamp={dayStamp(today)} actions={!nothing && (canItems || meters) ? <AddBillButton /> : undefined} />
      <UntilWriting empty={nothing ? <EmptyPage kind="bills" title="No bills yet" hint="Add a bill or subscription with its next due date to start tracking it." action={canItems ? <FirstBillButton /> : undefined} /> : null}>
        <BillsPapers
          paper={paper}
          details={details}
          prints={prints}
          payments={slipPayments}
          today={today}
          can={{ items: canItems, electricity: canElectricity }}
          see={{ items: seeItems, electricity: electricityOn }}
          meters={meters}
          notes={[
            ...(paper.withoutAmount > 0 ? ["Bills without an amount are not in the total."] : []),
            ...(partialBillAccess ? ["Total covers the bill sections you can access."] : []),
          ]}
        />
      </UntilWriting>
    </BillSlipProvider>
  );
}

export default function BillsPage() {
  if (!isModuleEnabled("bills")) notFound();
  return <BillsContent />; // `loading.tsx` stands in while it reads
}
