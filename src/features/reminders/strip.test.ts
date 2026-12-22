import { describe, expect, it } from "vitest";
import type { ReminderResult } from "./engine";
import { reminderStrip } from "./strip";

const res = (id: string, dueDate: string, daysUntil: number): ReminderResult => ({
  item: { id, title: id, dueDate, href: "/", kind: "bill" },
  daysUntil,
  level: daysUntil < 0 ? "overdue" : "soon",
  threshold: null,
});

describe("reminderStrip", () => {
  it("has a cell per day from today, and counts late ones apart", () => {
    const { days, late } = reminderStrip([res("late", "2026-11-15", -3), res("today", "2026-11-18", 0), res("fri", "2026-11-20", 2), res("far", "2026-12-20", 32)], "2026-11-18");
    expect(days).toHaveLength(21);
    expect(days[0]).toEqual({ date: "2026-11-18", n: 18, weekday: "W", due: 1 });
    expect(days[2]).toMatchObject({ n: 20, weekday: "F", due: 1 });
    expect(days.reduce((s, d) => s + d.due, 0)).toBe(2);
    expect(late).toBe(1);
  });
});
