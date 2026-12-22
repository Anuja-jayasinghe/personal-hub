/**
 * What Reminder settings sends when a chip or the stepper is tapped (board Sm: no Save button). Pure:
 * the server actions check every value again.
 */

/** The days after tapping `day`; null when that would leave none, which is not allowed. */
export function toggleDay(days: readonly number[], day: number): number[] | null {
  const next = days.includes(day) ? days.filter((d) => d !== day) : [...days, day].sort((a, b) => b - a);
  return next.length > 0 ? next : null;
}

/** The form `saveReminderDays` reads. */
export function leadDaysForm(days: readonly number[]): FormData {
  const fd = new FormData();
  for (const d of days) fd.append("leadDays", String(d));
  return fd;
}

/** The form `saveOilRules` reads: the new months, with the km and service types as they are saved. */
export function oilMonthsForm(months: number, saved: { oilChangeKm: number; oilChangeTypes: readonly string[] }): FormData {
  const fd = new FormData();
  fd.set("oilChangeMonths", String(months));
  fd.set("oilChangeKm", String(saved.oilChangeKm));
  fd.set("oilChangeTypes", saved.oilChangeTypes.join(", "));
  return fd;
}
