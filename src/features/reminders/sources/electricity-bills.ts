import "server-only";
import { electricityBillHref, meterBillLabel } from "@/features/electricity/links";
import { listUnpaidBillsWithDueDate } from "@/features/electricity/queries";
import { ELECTRICITY_REMINDER_LEAD_DAYS } from "@/features/electricity/dates";
import { formatMoney } from "@/lib/format";
import type { ReminderSource } from "../engine";

/**
 * Unpaid electricity bills, due 30 days after issue. The first reminder appears 10 days after issue. A bill stops reminding once it is marked
 * paid. Archiving a meter does not silence its unpaid bills: they are still owed.
 */
export const electricityBillsSource: ReminderSource = {
  key: "electricity-bills",
  label: "Electricity bills",
  async load(from) {
    const rows = await listUnpaidBillsWithDueDate(from?.db);
    return rows.flatMap((b) =>
      b.dueDate
        ? [
            {
              id: `electricity-bill:${b.id}`,
              title: `Electricity bill · ${meterBillLabel({ name: b.meterName, accountNumber: b.accountNumber })}${b.amount !== null ? ` · ${formatMoney(Number(b.amount))}` : ""}`,
              dueDate: b.dueDate,
              leadDays: [ELECTRICITY_REMINDER_LEAD_DAYS],
              href: electricityBillHref(b.id),
              kind: "bill",
              ownerId: b.meterId,
              // The meter's name, never its account number (C139).
              notice: { what: "Electricity bill", who: b.meterName },
            },
          ]
        : [],
    );
  },
};
