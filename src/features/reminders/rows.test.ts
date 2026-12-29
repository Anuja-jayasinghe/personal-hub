import { describe, expect, it } from "vitest";
import { formatMoney } from "@/lib/format";
import type { ReminderResult } from "./engine";
import { reminderGroups, reminderRow } from "./rows";

const result = (href: string, dueDate: string, daysUntil: number, kind = "bill"): ReminderResult => ({
  item: { id: "x", title: "TEST", dueDate, href, kind },
  daysUntil,
  level: daysUntil < 0 ? "overdue" : "upcoming",
  threshold: null,
});

describe("reminderRow", () => {
  it("names the section and the day without a year, next year included", () => {
    expect(reminderRow(result("/bills#electricity-bill-1", "2027-01-05", 14), "2026-12-22").meta).toBe("Bills · 5 Jan");
    expect(reminderRow(result("/vehicles/1", "2026-12-31", 9, "renewal"), "2026-12-22").meta).toBe("Vehicles · 31 Dec");
  });
  it("says the year of something late from another year", () => {
    expect(reminderRow(result("/bills", "2025-12-20", -367), "2026-12-22").meta).toBe("Bills · 20 Dec 2025");
  });
  it("takes the amount out of the title", () => {
    const r = result("/bills", "2026-12-27", 4);
    const row = reminderRow({ ...r, item: { ...r.item, title: `Water · ${formatMoney(1150)}` } }, "2026-12-23");
    expect(row.title).toBe("Water");
    expect(row.meta).toBe("Bills · 27 Dec");
  });

  it("keeps saying a bill pays itself", () => {
    expect(reminderRow(result("/bills", "2026-12-25", 3, "autopay"), "2026-12-22").meta).toBe("Bills · autopay · 25 Dec");
  });
});

describe("reminderGroups (the bell's card, C461)", () => {
  it("lists only the groups that have something, soonest first", () => {
    const at = (level: ReminderResult["level"], daysUntil: number): ReminderResult => ({ ...result("/bills", "2026-12-27", daysUntil), level });
    const groups = reminderGroups([at("overdue", -2), at("soon", 4), at("upcoming", 9)], "2026-12-23");
    expect(groups.map((g) => [g.title, g.rows.map((r) => r.when)])).toEqual([
      ["Late", ["2 days late"]],
      ["Next 7 days", ["4 days"]],
      ["Next 30 days", ["9 days"]],
    ]);
    expect(reminderGroups([], "2026-12-23")).toEqual([]);
  });
});
