/**
 * What Reminder settings sends when a day is picked or the stepper is tapped (board Sm: no Save button). Pure:
 * the server actions check every value again.
 */

/** The form `saveReminderDays` reads. */
export function leadDayForm(day: number): FormData {
  const fd = new FormData();
  fd.set("leadDays", String(day));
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
