import { describe, expect, it } from "vitest";
import { yearLabel, type Paper } from "./papers";

const paper = (over: Partial<Paper>): Paper => ({ kind: "insurance", until: null, dated: null, name: null, files: [], ...over }) as Paper;

describe("the viewer's year buttons (C269)", () => {
  it("shows the year when it tells the papers apart", () => {
    const all = [paper({ until: "2027-01-01" }), paper({ until: "2026-01-01" })];
    expect(all.map((p) => yearLabel(p, all))).toEqual(["2027", "2026"]);
  });

  it("shows the name when two share a year, or for other papers", () => {
    const two = [paper({ until: "2027-01-01", name: "First" }), paper({ until: "2027-06-01", name: "Second" })];
    expect(two.map((p) => yearLabel(p, two))).toEqual(["First", "Second"]);
    const other = paper({ kind: "other", dated: "2026-02-02", name: "Transfer" });
    expect(yearLabel(other, [other])).toBe("Transfer");
  });
});
