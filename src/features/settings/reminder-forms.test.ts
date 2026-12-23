import { describe, expect, it } from "vitest";
import { leadDaysForm, oilMonthsForm, toggleDay } from "./reminder-forms";
import { cleanLeadDays, DEFAULT_RULES, parseOilRules } from "./rules";

describe("toggleDay", () => {
  it("adds in order and removes", () => {
    expect(toggleDay([30, 7], 14)).toEqual([30, 14, 7]);
    expect(toggleDay([30, 7], 7)).toEqual([30]);
  });
  it("never leaves no day", () => {
    expect(toggleDay([7], 7)).toBeNull();
  });
});

describe("the forms saved on a tap", () => {
  it("sends every picked day", () => {
    expect(cleanLeadDays(leadDaysForm([30, 0]).getAll("leadDays"))).toEqual([30, 0]);
  });
  it("changes the months only, keeping the saved km and service types", () => {
    const fd = oilMonthsForm(9, DEFAULT_RULES);
    const parsed = parseOilRules(Object.fromEntries(fd.entries()));
    expect(parsed).toEqual({ ok: true, value: { oilChangeMonths: 9, oilChangeKm: DEFAULT_RULES.oilChangeKm, oilChangeTypes: DEFAULT_RULES.oilChangeTypes } });
  });
});
