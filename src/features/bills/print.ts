import { toCents } from "@/lib/decimal";
import { plainAmount } from "@/lib/format";
import { paperDate, type BillsPaper } from "./paper";
import { billDateOf, FREQUENCY_LABELS, type ScheduledItem } from "./schedule";

/** What the invoice prints under a bill's name, and an electricity bill's units (DECISIONS C431). */
export type LinePrint = { lines: string[]; units?: number };

type PrintItem = ScheduledItem & { id: string; paymentMethod: string | null };
type PrintElectricityBill = { id: string; meterId: string; billDate: string; previousReading: string; currentReading: string; units: string };

const plain = (value: string) => plainAmount(toCents(value) / 100);

/** By the key of every line that is owed or was paid. Pure: no database, no clock. */
export function linePrints(input: {
  paper: Pick<BillsPaper, "toPay" | "months">;
  items: readonly PrintItem[];
  /** The due date each payment settled. */
  payments: readonly { id: string; dueDate: string }[];
  electricityBills: readonly PrintElectricityBill[];
  meters: readonly { id: string; accountNumber: string | null }[];
  today: string;
}): Record<string, LinePrint> {
  const { today } = input;
  const items = new Map(input.items.map((i) => [i.id, i]));
  const settled = new Map(input.payments.map((p) => [p.id, p.dueDate]));
  const bills = new Map(input.electricityBills.map((b) => [b.id, b]));
  const accounts = new Map(input.meters.map((m) => [m.id, m.accountNumber]));

  const electricity = (id: string): LinePrint => {
    const bill = bills.get(id);
    if (!bill) return { lines: [] };
    const account = accounts.get(bill.meterId);
    return {
      lines: [
        `Reading ${plain(bill.previousReading)} to ${plain(bill.currentReading)} · ${plain(bill.units)} units`,
        `Billed ${paperDate(bill.billDate, today)}${account ? ` · account ${account}` : ""}`,
      ],
      units: toCents(bill.units),
    };
  };
  const item = (id: string | null, due: string | null, isPaid: boolean): LinePrint => {
    const found = id === null ? undefined : items.get(id);
    if (!found) return { lines: [] };
    const billDate = due === null ? null : billDateOf(found, due);
    const lines = [[FREQUENCY_LABELS[found.frequency], found.paymentMethod].filter(Boolean).join(" · ")];
    if (billDate !== null) lines.push(`Bill of ${paperDate(billDate, today)}`);
    // An owed line already says when it is due.
    else if (isPaid && due !== null) lines.push(`Due ${paperDate(due, today)}`);
    return { lines };
  };

  return Object.fromEntries([
    ...input.paper.toPay.map((l) => [l.key, l.kind === "electricity" ? electricity(l.recordId) : item(l.recordId, l.date, false)]),
    ...input.paper.months.flatMap((m) => m.lines).map((l) => [l.key, l.kind === "electricity" ? electricity(l.recordId) : item(l.itemId, settled.get(l.recordId) ?? null, true)]),
  ]);
}
