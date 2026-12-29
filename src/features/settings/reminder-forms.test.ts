import { describe, expect, it } from "vitest";
import { leadDayForm, oilMonthsForm } from "./reminder-forms";
import { cleanLeadDays, dayWords, DEFAULT_RULES, firstDay, LEAD_DAY_CHOICES, parseOilRules } from "./rules";

describe("the one reminder day (C464)", () => {
  it("is the earliest of a list saved before", () => {
    expect(firstDay({ leadDays: [7, 60, 0] })).toBe(60);
    expect(firstDay({ leadDays: [0] })).toBe(0);
  });
  it("says it in words", () => {
    expect([30, 1, 0].map(dayWords)).toEqual(["30 days before", "1 day before", "On the day"]);
  });
});

describe("the forms saved on a tap", () => {
  it("sends the picked day, whichever it is", () => {
    for (const d of LEAD_DAY_CHOICES) expect(cleanLeadDays(leadDayForm(d).getAll("leadDays"))).toEqual([d]);
  });
  it("changes the months only, keeping the saved km and service types", () => {
    const fd = oilMonthsForm(9, DEFAULT_RULES);
    const parsed = parseOilRules(Object.fromEntries(fd.entries()));
    expect(parsed).toEqual({ ok: true, value: { oilChangeMonths: 9, oilChangeKm: DEFAULT_RULES.oilChangeKm, oilChangeTypes: DEFAULT_RULES.oilChangeTypes } });
  });
});
