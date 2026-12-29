import { billStatus } from "@/features/electricity/bill-logic";
import { electricityDueDate } from "@/features/electricity/dates";
import { addMonths, dayMonth, dayMonthIn, daysBetween, monthOf } from "@/lib/dates";
import { toCents } from "@/lib/decimal";
import { toPayNow } from "./line";
import { payRefusal, payableFrom, rollForward, type Frequency } from "./schedule";
import { commitments, toBillLike, upcoming, type Commitments } from "./upcoming";

/** How far ahead a date next year can still only mean the coming one. */
const NEAR_DAYS = 60;

/**
 * A date on the papers: the year shows when it is not this year (C369), except on a coming date so near that
 * it cannot be misread ("14 Jan" seen in December, as on the boards).
 */
export function paperDate(ymd: string, today: string): string {
  const ahead = daysBetween(today, ymd);
  return ahead >= 0 && ahead <= NEAR_DAYS ? dayMonth(ymd) : dayMonthIn(ymd, today);
}

/**
 * What is printed on the Bills papers (DECISIONS C244, C245, C380). Pure: no database, no clock.
 * One list holds bills, subscriptions and electricity bills; amounts are hundredths of a rupee.
 */

export type PaperItem = {
  id: string;
  name: string;
  kind: "bill" | "subscription";
  frequency: Frequency;
  nextDueDate: string | null;
  anchorDay: number | null;
  amount: string | null;
  autopay: boolean;
  archivedAt: Date | null;
};
export type PaperPayment = { id: string; itemId: string; paidDate: string; amount: string | null };
export type PaperElectricityBill = {
  id: string;
  meterId: string;
  billDate: string;
  dueDate: string | null;
  paidDate: string | null;
  amount: string | null;
};
export type PaperMeter = { id: string; name: string; accountNumber: string | null };

export type PaperLine = {
  /** Unique on the page. */
  key: string;
  /** The element id links point at (`/bills#item-<id>`, `/bills#electricity-bill-<id>`), on one line only. */
  anchor: string | null;
  kind: "item" | "electricity";
  recordId: string;
  name: string;
  /** "YYYY-MM-DD" the line is due or charged, or null. */
  date: string | null;
  /** Negative when late. */
  days: number | null;
  cents: number | null;
  autopay: boolean;
  /**
   * The date "Mark paid" would settle here, or null when it is not offered: only an item's oldest line
   * pays, and it settles the stored date (which an autopay line may no longer show). An electricity bill
   * is its own date ("" when it has none).
   */
  settles: string | null;
};

export type LaterLine = { key: string; anchor: string; recordId: string; name: string; cents: number | null; settles: string | null; when: { state: "next" | "payable-from"; date: string } | { state: "finished" } };
export type ArchivedLine = { key: string; anchor: string; recordId: string; name: string; cents: number | null };

export type PaidLine = { key: string; anchor: string | null; kind: "item" | "electricity"; recordId: string; itemId: string | null; name: string; paidDate: string; cents: number | null };

/** What was paid in one month, newest first. */
export type PaidMonth = { month: string; lines: PaidLine[] };

const cents = (amount: string | null) => (amount === null ? null : toCents(amount));
const total = (lines: readonly { cents: number | null }[]) => lines.reduce((sum, l) => sum + (l.cents ?? 0), 0);

export type BillsPaper = {
  toPay: PaperLine[];
  toPayCents: number;
  withoutAmount: number;
  /** Active items with nothing to pay now, so each can still be opened and changed. */
  later: LaterLine[];
  /** Paid in the month of `today`, newest first. */
  paid: PaidLine[];
  paidCents: number;
  /** Everything paid, month by month: this month first, back to the first payment, empty months kept (C430). */
  months: PaidMonth[];
  archived: ArchivedLine[];
  /** What the recurring items come to (electricity and one-off bills are not counted, BILL-003). */
  monthly: Commitments;
  /** What was paid in each of the last six months, electricity included; oldest first. */
  paidByMonth: { month: string; cents: number }[];
};

export function billsPaper(input: {
  items: readonly PaperItem[];
  /** Payments of every item, archived ones included. */
  payments: readonly PaperPayment[];
  /** Names of the items those payments belong to (archived ones included). */
  itemNames: ReadonlyMap<string, string>;
  electricityBills: readonly PaperElectricityBill[];
  meters: readonly PaperMeter[];
  today: string;
}): BillsPaper {
  const { today } = input;
  const active = input.items.filter((i) => i.archivedAt === null);
  const byId = new Map(active.map((i) => [i.id, i]));
  const meterById = new Map(input.meters.map((m) => [m.id, m]));
  const electricityName = (meterId: string) => {
    const m = meterById.get(meterId);
    return `Electricity ${m?.name ?? "meter"}`;
  };

  const seen = new Set<string>();
  const itemLines: PaperLine[] = toPayNow(upcoming(active.map(toBillLike), [], today, 31), today).map((o) => {
    const item = byId.get(o.itemId!)!;
    const first = !seen.has(item.id);
    seen.add(item.id);
    return {
      key: o.key,
      anchor: first ? `item-${item.id}` : null,
      kind: "item",
      recordId: item.id,
      name: item.name,
      date: o.date,
      days: daysBetween(today, o.date),
      cents: o.amount,
      autopay: item.autopay,
      settles: first && payRefusal(item, today) === null ? item.nextDueDate : null,
    };
  });

  // Every unpaid electricity bill is owed (BILL-004), however far off or undated it is.
  const electricityLines: PaperLine[] = input.electricityBills
    .filter((b) => b.paidDate === null)
    .map((b) => {
      const date = b.billDate ? electricityDueDate(b.billDate) : b.dueDate;
      const status = billStatus(b, today);
      return {
        key: `electricity:${b.id}`,
        anchor: `electricity-bill-${b.id}`,
        kind: "electricity",
        recordId: b.id,
        name: electricityName(b.meterId),
        date,
        days: status.state === "overdue" ? -status.days : status.state === "due" ? status.days : null,
        cents: cents(b.amount),
        autopay: false,
        settles: date ?? "",
      };
    });

  const toPay = [...itemLines, ...electricityLines].sort((a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999") || a.name.localeCompare(b.name));

  const later: LaterLine[] = active
    .filter((i) => !seen.has(i.id))
    .map((i): LaterLine => {
      const settles = payRefusal(i, today) === null ? i.nextDueDate : null;
      const base = { key: `later:${i.id}`, anchor: `item-${i.id}`, recordId: i.id, name: i.name, cents: cents(i.amount), settles };
      const next = i.autopay ? rollForward(i, today) : i.nextDueDate;
      if (next === null) return { ...base, when: { state: "finished" } };
      const from = payableFrom(i, next);
      return { ...base, when: from !== null && from > today ? { state: "payable-from", date: from } : { state: "next", date: next } };
    })
    .sort((a, b) => ("date" in a.when ? a.when.date : "9999").localeCompare("date" in b.when ? b.when.date : "9999") || a.name.localeCompare(b.name));

  const paidElectricity: PaidLine[] = input.electricityBills
    .filter((b) => b.paidDate !== null)
    .map((b) => ({
      key: `paid-electricity:${b.id}`,
      anchor: `electricity-bill-${b.id}`,
      kind: "electricity" as const,
      recordId: b.id,
      itemId: null,
      name: electricityName(b.meterId),
      paidDate: b.paidDate!,
      cents: cents(b.amount),
    }))
    .sort((a, b) => b.paidDate.localeCompare(a.paidDate));

  const month = monthOf(today);
  const everyPaid: PaidLine[] = [
    ...input.payments.map((p) => ({
        key: `paid:${p.id}`,
        anchor: null,
        kind: "item" as const,
        recordId: p.id,
        itemId: p.itemId,
        name: input.itemNames.get(p.itemId) ?? "Payment",
        paidDate: p.paidDate,
        cents: cents(p.amount),
      })),
    ...paidElectricity,
  ].sort((a, b) => b.paidDate.localeCompare(a.paidDate) || a.name.localeCompare(b.name));

  const first = everyPaid.reduce((min, l) => (monthOf(l.paidDate) < min ? monthOf(l.paidDate) : min), month);
  const months: PaidMonth[] = [];
  for (let m = month; m >= first; m = addMonths(m, -1)) months.push({ month: m, lines: everyPaid.filter((l) => monthOf(l.paidDate) === m) });
  const paid = months[0].lines;

  return {
    toPay,
    toPayCents: total(toPay),
    withoutAmount: toPay.filter((l) => l.cents === null).length,
    later,
    paid,
    paidCents: total(paid),
    months,
    archived: input.items
      .filter((i) => i.archivedAt !== null)
      .map((i) => ({ key: `archived:${i.id}`, anchor: `item-${i.id}`, recordId: i.id, name: i.name, cents: cents(i.amount) })),
    monthly: commitments(active.map(toBillLike)),
    paidByMonth: Array.from({ length: 6 }, (_, n) => {
      const of = addMonths(month, n - 5);
      return { month: of, cents: total(months.find((m) => m.month === of)?.lines ?? []) };
    }),
  };
}

export type MonthSummary = {
  cents: number;
  electricityCents: number;
  otherCents: number;
  /** Against the month before, or null for the first month. */
  before: { month: string; cents: number } | null;
  /** The average of the last six finished months, or null with fewer than two. */
  usualCents: number | null;
  /** Paid in the calendar year of this month. */
  yearCents: number;
};

/** The figures of one month of `months` (this month first), for the summary beside the papers (C430). */
export function monthSummary(months: readonly PaidMonth[], at: number): MonthSummary {
  const { month, lines } = months[at];
  const before = months[at + 1];
  const finished = months.slice(1, 7);
  const electricityCents = total(lines.filter((l) => l.kind === "electricity"));
  return {
    cents: total(lines),
    electricityCents,
    otherCents: total(lines) - electricityCents,
    before: before ? { month: before.month, cents: total(before.lines) } : null,
    usualCents: finished.length < 2 ? null : Math.round(finished.reduce((sum, m) => sum + total(m.lines), 0) / finished.length),
    yearCents: months.filter((m) => m.month.slice(0, 4) === month.slice(0, 4)).reduce((sum, m) => sum + total(m.lines), 0),
  };
}
