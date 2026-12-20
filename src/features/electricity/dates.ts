import { addDays } from "@/lib/dates";

export const ELECTRICITY_DUE_AFTER_DAYS = 30;
export const ELECTRICITY_REMINDER_AFTER_DAYS = 10;
export const ELECTRICITY_REMINDER_LEAD_DAYS = ELECTRICITY_DUE_AFTER_DAYS - ELECTRICITY_REMINDER_AFTER_DAYS;

/** CEB bills are due 30 calendar days after the issue (bill) date. */
export function electricityDueDate(issueDate: string): string {
  return addDays(issueDate, ELECTRICITY_DUE_AFTER_DAYS);
}

/** The first electricity-bill reminder is sent 10 days after issue, 20 days before the due date. */
export function electricityReminderDate(issueDate: string): string {
  return addDays(issueDate, ELECTRICITY_REMINDER_AFTER_DAYS);
}
