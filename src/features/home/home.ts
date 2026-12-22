import type { ReminderResult } from "@/features/reminders/engine";
import { addDays, daysBetween } from "@/lib/dates";

/** The pieces of Home that are worth testing. Pure: no database, no clock; the page passes everything in. */

/** How far ahead Home looks. */
export const WINDOW_DAYS = 30;

/** "Morning", "Afternoon" or "Evening" for an hour of the day (0 to 23) in the app time zone. */
export function greetingFor(hour: number): "Morning" | "Afternoon" | "Evening" {
  if (hour >= 4 && hour < 12) return "Morning";
  if (hour >= 12 && hour < 17) return "Afternoon";
  return "Evening";
}

/** When a meter is next due to be read: its last reading plus the interval; today when it has none. */
export function meterCheckDue(lastReadingDate: string | null, checkEveryDays: number, today: string): string {
  return lastReadingDate === null ? today : addDays(lastReadingDate, checkEveryDays);
}

/** What first-day setup still needs: each step is done once its records exist (board Fr). */
export function setupSteps(input: { meters: number; bills: number; readingsSinceBill: number }) {
  return [
    // Each step opens the one place where that thing is done (S.2a, C106).
    { key: "meters", title: "Add your meters", hint: "A name and the account number", done: input.meters > 0, href: "/settings/meters" },
    { key: "bill", title: "Type the last bill", hint: "So the hub knows where the cycle starts", done: input.bills > 0, href: "/bills#electricity" },
    { key: "reading", title: "Read the meters", hint: "The slab rule lights up", done: input.readingsSinceBill > 0, href: "/electricity" },
  ] as const;
}

const WEEKDAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

/** "WED 18 NOV" for the line above the greeting. */
export function dayStamp(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return `${WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${d} ${MONTHS[m - 1]}`;
}

export type UpTone = "late" | "soon" | "later";
const RANK: Record<UpTone, number> = { late: 2, soon: 1, later: 0 };
const toneOf = (daysUntil: number): UpTone => (daysUntil < 0 ? "late" : daysUntil <= 7 ? "soon" : "later");

export type UpArea = "bills" | "vehicles" | "cheques" | "warranties" | "electricity";

export type UpRow = { key: string; label: string; href: string; area: UpArea; daysUntil: number; date: string; tone: UpTone };

const AREAS: UpArea[] = ["bills", "vehicles", "cheques", "warranties"];

/**
 * "Next up" (boards H, C202): every reminder due within 30 days or late, and a meter read once it is due,
 * soonest first. Hiding a tile never removes a date from here.
 */
export function nextUp(input: {
  reminders: readonly ReminderResult[];
  checks: readonly { meterName: string; dueDate: string }[];
  today: string;
}): UpRow[] {
  const rows: UpRow[] = [];
  for (const c of input.checks) {
    const day = daysBetween(input.today, c.dueDate);
    if (day <= 0) rows.push({ key: `check:${c.meterName}`, label: `Read ${c.meterName}`, href: "/electricity", area: "electricity", daysUntil: day, date: c.dueDate, tone: toneOf(day) });
  }
  for (const r of input.reminders) {
    if (r.daysUntil > WINDOW_DAYS) continue;
    const area = AREAS.find((a) => r.item.href.startsWith(`/${a}`)) ?? "electricity";
    rows.push({ key: r.item.id, label: r.item.title, href: r.item.href, area, daysUntil: r.daysUntil, date: r.item.dueDate, tone: toneOf(r.daysUntil) });
  }
  return rows.sort((a, b) => a.daysUntil - b.daysUntil || a.label.localeCompare(b.label));
}

export type LineDot = { day: number; tone: UpTone; text: string | null };

/**
 * The dots on the 30-day line: one per day that has something (late ones gathered at today), coloured by the
 * worst of that day. A dot is labelled with its day of the month unless the label would touch the one before.
 */
export function lineDots(rows: readonly UpRow[], today: string): LineDot[] {
  const byDay = new Map<number, UpTone>();
  for (const r of rows) {
    const day = Math.max(0, r.daysUntil);
    const held = byDay.get(day);
    if (held === undefined || RANK[r.tone] > RANK[held]) byDay.set(day, r.tone);
  }
  let labelled = -Infinity;
  return [...byDay.entries()]
    .sort(([a], [b]) => a - b)
    .map(([day, tone]) => {
      // Two figures need about two days of the line.
      const room = day - labelled >= 2;
      if (room) labelled = day;
      return { day, tone, text: room ? String(Number(addDays(today, day).slice(8))) : null };
    });
}

/** "today", "tomorrow", "3 days", "2 days late". */
export function dueWords(daysUntil: number): string {
  if (daysUntil === 0) return "today";
  if (daysUntil === 1) return "tomorrow";
  if (daysUntil > 1) return `${daysUntil} days`;
  return daysUntil === -1 ? "1 day late" : `${-daysUntil} days late`;
}

/** "4 Jan" */
export function shortDay(date: string): string {
  const [, m, d] = date.split("-").map(Number);
  return `${d} ${MONTHS[m - 1][0]}${MONTHS[m - 1].slice(1).toLowerCase()}`;
}

export type TileText = { figure: string; line: string };

export function billsTile(input: { cents: number; count: number; withoutAmount: number }, money: (cents: number) => string): TileText {
  if (input.count === 0) return { figure: "Nothing", line: "to pay" };
  const bills = input.count === 1 ? "1 bill" : `${input.count} bills`;
  const figure = input.withoutAmount === input.count ? bills : money(input.cents);
  if (input.withoutAmount === input.count) return { figure, line: "amount not entered" };
  return { figure, line: input.withoutAmount > 0 ? `${bills}, ${input.withoutAmount} without an amount` : bills };
}

export function vehiclesTile(rows: readonly UpRow[]): TileText {
  const mine = rows.filter((r) => r.area === "vehicles");
  if (mine.length === 0) return { figure: "All", line: "in date" };
  const late = mine.filter((r) => r.daysUntil < 0).length;
  const first = mine[0];
  return { figure: late > 0 ? `${late} late` : `${mine.length} due`, line: `${first.label}, ${dueWords(first.daysUntil)}` };
}

/** Cheques waiting in hand, and the day the next one can go to the bank. */
export function chequesTile(waiting: readonly { chequeDate: string | null }[], today: string): TileText {
  if (waiting.length === 0) return { figure: "None", line: "to deposit" };
  const dates = waiting.flatMap((c) => (c.chequeDate ? [c.chequeDate] : [])).sort();
  const figure = `${waiting.length} held`;
  if (dates.length === 0) return { figure, line: "no date written" };
  return { figure, line: dates[0] <= today ? "one can go to the bank" : `next ${shortDay(dates[0])}` };
}

/** The dots beside "Checked yesterday": the days still left of the check interval, and the words. */
export function checkDots(lastDays: readonly (number | null)[], checkEveryDays: number): { words: string; filled: number; of: number } {
  const known = lastDays.filter((d): d is number => d !== null);
  if (known.length < lastDays.length || known.length === 0) return { words: "Not checked yet", filled: 0, of: checkEveryDays };
  // The meter looked at longest ago decides.
  const days = Math.max(...known);
  const words = days <= 0 ? "Checked today" : days === 1 ? "Checked yesterday" : `Checked ${days} days ago`;
  return { words, filled: Math.max(0, checkEveryDays - days), of: checkEveryDays };
}
