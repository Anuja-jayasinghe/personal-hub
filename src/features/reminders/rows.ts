import { dayMonth, dayMonthIn } from "@/lib/dates";
import { splitAmount } from "@/lib/format";
import { dueWords } from "@/features/home/home";
import { groupByLevel, type ReminderLevel, type ReminderResult } from "./engine";

/** The section's own icon (C322), from where the reminder opens. */
export function iconFor(href: string): string {
  if (href.startsWith("/electricity")) return "zap";
  if (href.startsWith("/bills")) return "receipt";
  if (href.startsWith("/vehicles")) return "car";
  if (href.startsWith("/cheques")) return "cheque";
  if (href.startsWith("/warranties")) return "shield";
  return "bell";
}

/** The section a reminder comes from, in words: "Bills", "Vehicles", "Cheques". */
export function sectionWord(href: string): string {
  if (href.startsWith("/electricity") || href.startsWith("/bills")) return "Bills";
  if (href.startsWith("/vehicles")) return "Vehicles";
  if (href.startsWith("/cheques")) return "Cheques";
  if (href.startsWith("/warranties")) return "Warranties";
  return "Reminders";
}

/**
 * One row. The date reads "20 Dec". Something late from another year says which year, so
 * it is never read as this year's (the year rule, C155). A bill that pays itself still says so.
 */
export function reminderRow({ item, daysUntil, level }: ReminderResult, today: string) {
  const date = daysUntil < 0 ? dayMonthIn(item.dueDate, today) : dayMonth(item.dueDate);
  // The amount leaves the title, so it reads at a glance; its own page says it.
  const { name } = splitAmount(item.title);
  const meta = [sectionWord(item.href), item.kind === "autopay" ? "autopay" : null, date].filter(Boolean).join(" · ");
  return { id: item.id, title: name, href: item.href, meta, when: dueWords(daysUntil), icon: iconFor(item.href), level, daysUntil };
}

export type ReminderRow = ReturnType<typeof reminderRow>;
export type ReminderGroup = { level: ReminderLevel; title: string; rows: ReminderRow[] };

const TITLES: [ReminderLevel, string][] = [
  ["overdue", "Late"],
  ["today", "Today"],
  ["soon", "Next 7 days"],
  ["upcoming", "Next 30 days"],
];

/** What the bell's card lists (C461): the groups that have something, soonest first. */
export function reminderGroups(results: readonly ReminderResult[], today: string): ReminderGroup[] {
  const byLevel = groupByLevel([...results]);
  return TITLES.filter(([level]) => byLevel[level].length > 0).map(([level, title]) => ({ level, title, rows: byLevel[level].map((r) => reminderRow(r, today)) }));
}
