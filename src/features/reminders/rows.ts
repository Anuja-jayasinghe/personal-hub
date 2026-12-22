import { formatDate } from "@/lib/format";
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

export function reminderRow({ item, daysUntil, level }: ReminderResult) {
  return { id: item.id, title: item.title, href: item.href, meta: `${item.kind} · ${formatDate(item.dueDate)}`, when: whenWords(daysUntil), icon: iconFor(item.href), level, daysUntil };
}
