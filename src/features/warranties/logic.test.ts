import { describe, expect, it } from "vitest";
import { coverEnd, coverState, coverText, leadCover } from "./logic";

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

describe("coverState and coverText", () => {
  it("names each state at its boundaries", () => {
    expect(coverState(null, today)).toBe("unknown");
    expect(coverState("2026-12-19", today)).toBe("ended");
    expect(coverState("2026-12-20", today)).toBe("ending");
    expect(coverState("2027-01-19", today)).toBe("ending");
    expect(coverState("2027-01-20", today)).toBe("active");
  });
  it("says it in plain words", () => {
    expect(coverText(null, today, day)).toBe("End date not recorded");
    expect(coverText("2026-12-19", today, day)).toBe("Ended 2026-12-19");
    expect(coverText("2026-12-20", today, day)).toBe("Ends today");
    expect(coverText("2026-12-21", today, day)).toBe("Ends tomorrow");
    expect(coverText("2026-12-30", today, day)).toBe("Ends in 10 days");
    expect(coverText("2027-06-01", today, day)).toBe("Ends 2027-06-01");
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
