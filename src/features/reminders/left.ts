/** What the Reminders page showed: enough to tell which rows have gone since. */
type Shown = { groups: readonly { rows: readonly { id: string; meta: string }[] }[] };

/** A recurring thing can come back under the same id, so the date in `meta` is part of the key. */
export const rowKey = (row: { id: string; meta: string }) => `${row.id}|${row.meta}`;

/** The rows shown before that are not there now: done since (C311), or deleted or re-dated. */
export function leftSince(before: Shown, now: Shown): Set<string> {
  const still = new Set(now.groups.flatMap((g) => g.rows.map(rowKey)));
  return new Set(before.groups.flatMap((g) => g.rows.map(rowKey)).filter((key) => !still.has(key)));
}
