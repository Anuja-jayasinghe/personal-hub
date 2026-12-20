import { describe, expect, it } from "vitest";
import { eventOf } from "@/features/notifications/steps";
import { warrantyReminders } from "./reminders";

const row = { coverId: "c1", itemId: "i1", itemName: "TEST Fridge", label: "Compressor" };
const today = "2026-12-20";

describe("warrantyReminders", () => {
  it("lists a cover up to and including its last day, then drops it", () => {
    expect(warrantyReminders([{ ...row, endsOn: today }], today)).toHaveLength(1);
    expect(warrantyReminders([{ ...row, endsOn: "2026-12-19" }], today)).toEqual([]);
    expect(warrantyReminders([{ ...row, endsOn: null }], today)).toEqual([]);
  });
  it("opens the item, is known to notifications and tells them nothing but the word", () => {
    const [item] = warrantyReminders([{ ...row, endsOn: "2027-01-05" }], today);
    expect(item).toMatchObject({ href: "/warranties/i1", notice: { what: "Warranty" } });
    expect(eventOf(item)).toBe("warranty");
  });
});
