import type { ReminderResult } from "./engine";

/**
 * How many reminder items each record has, and how many of those are overdue. Pure. Used by the
 * vehicle list to show "2 due" and the soonest days on a card. Items without an owner are ignored.
 */
export type OwnerDue = { total: number; overdue: number; soonest: number };

export function countByOwner(results: readonly ReminderResult[]): Map<string, OwnerDue> {
  const counts = new Map<string, OwnerDue>();
  for (const r of results) {
    const id = r.item.ownerId;
    if (!id) continue;
    const c = counts.get(id) ?? { total: 0, overdue: 0, soonest: r.daysUntil };
    c.soonest = Math.min(c.soonest, r.daysUntil);
    c.total += 1;
    if (r.level === "overdue") c.overdue += 1;
    counts.set(id, c);
  }
  return counts;
}
