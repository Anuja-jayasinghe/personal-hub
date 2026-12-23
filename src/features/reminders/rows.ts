import { dayMonth, dayMonthIn } from "@/lib/dates";
import { splitAmount } from "@/lib/format";
import type { ReminderResult } from "./engine";

/** How soon, as the Reminders rows say it: "2 days late", "Today", "Tomorrow", "In 5 days". Pure. */
export function whenWords(daysUntil: number): string {
  if (daysUntil < 0) return `${-daysUntil} ${daysUntil === -1 ? "day" : "days"} late`;
  if (daysUntil === 0) return "Today";
  if (daysUntil === 1) return "Tomorrow";
  return `In ${daysUntil} days`;
}

/** The section's own icon (C322), from where the reminder opens. */
export function iconFor(href: string): string {
  if (href.startsWith("/electricity")) return "zap";
  if (href.startsWith("/bills")) return "receipt";
  if (href.startsWith("/vehicles")) return "car";
  if (href.startsWith("/cheques")) return "cheque";
  if (href.startsWith("/warranties")) return "shield";
  return "bell";
}

/** The section a reminder comes from, as the boards name it (Rm-n): "Bills", "Vehicles", "Cheques". */
export function sectionWord(href: string): string {
  if (href.startsWith("/electricity") || href.startsWith("/bills")) return "Bills";
  if (href.startsWith("/vehicles")) return "Vehicles";
  if (href.startsWith("/cheques")) return "Cheques";
  if (href.startsWith("/warranties")) return "Warranties";
  return "Reminders";
}

/**
 * One row. The date reads "20 Dec" (board Rm-n). Something late from another year says which year, so
 * it is never read as this year's (the year rule, C155). A bill that pays itself still says so.
 */
export function reminderRow({ item, daysUntil, level }: ReminderResult, today: string) {
  const date = daysUntil < 0 ? dayMonthIn(item.dueDate, today) : dayMonth(item.dueDate);
  // The amount joins the small line, so the title stays short enough to read at a glance on a phone.
  const { name, amount } = splitAmount(item.title);
  const meta = [sectionWord(item.href), item.kind === "autopay" ? "autopay" : null, date, amount].filter(Boolean).join(" · ");
  return { id: item.id, title: name, href: item.href, meta, when: whenWords(daysUntil), icon: iconFor(item.href), level, daysUntil };
}
