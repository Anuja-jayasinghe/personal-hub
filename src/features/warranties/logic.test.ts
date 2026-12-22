import { describe, expect, it } from "vitest";
import { coverEnd, kindOf, leadCover, lengthWords, shownLength, warrantyAnswer, warrantyLine, warrantyState } from "./logic";

const today = "2026-12-20";
const day = (ymd: string) => ymd;

describe("coverEnd", () => {
  it("prefers the end date the seller gave", () => {
    expect(coverEnd("2026-01-01", 12, "2026-12-31")).toBe("2026-12-31");
  });
  it("adds the months to the start, clamped to the month's end", () => {
    expect(coverEnd("2026-01-05", 12, null)).toBe("2027-01-05");
    expect(coverEnd("2026-08-31", 6, null)).toBe("2027-02-28");
  });
  it("stays unknown without enough to work it out", () => {
    expect(coverEnd(null, 12, null)).toBeNull();
    expect(coverEnd("2026-01-05", null, null)).toBeNull();
  });
});

describe("warrantyState (C279, C283)", () => {
  it("peels the film by the share of the time left, when the purchase date is known", () => {
    expect(warrantyState("2025-12-20", "2027-12-20", today)).toMatchObject({ state: "live", share: 0.5 });
    expect(warrantyState(null, "2027-12-20", today)).toMatchObject({ state: "live", share: 1 });
  });
  it("keeps a little film on to the last day, and none after", () => {
    expect(warrantyState("2025-12-20", "2026-12-20", today)).toMatchObject({ state: "soon", share: 0.18, left: 0 });
    expect(warrantyState("2025-12-20", "2026-12-19", today)).toMatchObject({ state: "ended", share: 0 });
    expect(warrantyState("2025-12-20", null, today).state).toBe("unknown");
  });
  it("says it in plain words", () => {
    expect(warrantyLine(null, today, day)).toBe("No end date");
    expect(warrantyLine("2026-12-19", today, day)).toBe("Ended 2026-12-19");
    expect(warrantyAnswer("2026-12-21", today, day)).toEqual({ head: "Under warranty", sub: "1 day left, until 2026-12-21" });
    expect(warrantyAnswer("2027-06-01", today, day)).toEqual({ head: "Under warranty", sub: "Until 2027-06-01" });
    expect(warrantyAnswer("2026-01-01", today, day).head).toBe("No warranty");
    expect(warrantyAnswer(null, today, day).head).toBe("Warranty not set");
    expect([12, 24, 18, 1].map(lengthWords)).toEqual(["1 year", "2 years", "18 months", "1 month"]);
  });
  it("treats an unknown kind as other", () => {
    expect([kindOf("tv"), kindOf("Appliance"), kindOf(null)]).toEqual(["tv", "other", "other"]);
  });
});

describe("leadCover", () => {
  it("picks the next cover to end, else the last one that ended", () => {
    const covers = [{ endsOn: "2035-01-01" }, { endsOn: "2027-01-05" }, { endsOn: "2025-01-01" }, { endsOn: null }];
    expect(leadCover(covers, today)).toEqual({ endsOn: "2027-01-05" });
    expect(leadCover([{ endsOn: "2024-01-01" }, { endsOn: "2025-01-01" }], today)).toEqual({ endsOn: "2025-01-01" });
    expect(leadCover([{ endsOn: null }], today)).toBeNull();
  });
});

describe("shownLength", () => {
  const cover = { startsOn: "2026-01-10", months: 12, endsOn: "2027-01-10" };
  it("is the length only when it gives the saved end date", () => {
    expect(shownLength("2026-01-10", cover)).toBe(12);
    expect(shownLength("2026-01-10", { ...cover, endsOn: "2027-01-09" })).toBeNull();
    expect(shownLength("2026-01-11", cover)).toBeNull();
    expect(shownLength(null, cover)).toBeNull();
  });
});
