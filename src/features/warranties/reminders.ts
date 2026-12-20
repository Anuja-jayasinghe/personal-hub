import type { ReminderItem } from "@/features/reminders/engine";
import type { CoverForReminder } from "./queries";

/**
 * The reminders warranty covers make (WARR-007). Pure. One per cover, due on its last day, with the
 * app-wide lead days. It stops once that day has passed: there is nothing left to do, so it never sits
 * as overdue. A cover with no end date never reminds.
 *
 * `title` is shown inside the app and may name the item. `notice` is what a notification may say (C139):
 * only "Warranty", never an item name, a serial number or a price.
 */
export function warrantyReminders(rows: readonly CoverForReminder[], today: string): ReminderItem[] {
  return rows.flatMap((c): ReminderItem[] =>
    c.endsOn && c.endsOn >= today
      ? [{
          id: `warranty:${c.coverId}`,
          title: `Warranty ends · ${c.itemName} · ${c.label}`,
          dueDate: c.endsOn,
          href: `/warranties/${c.itemId}`,
          kind: "warranty",
          ownerId: c.itemId,
          notice: { what: "Warranty" },
        }]
      : [],
  );
}
