import { describe, expect, it } from "vitest";
import { accessFromGrants, AREAS, navItemVisible, needOfFile } from "@/features/people/access";


describe("warranty access", () => {
  it("is a section of its own", () => {
    expect(AREAS.map((a) => a.key)).toContain("warranties");
    expect(navItemVisible(accessFromGrants([{ area: "warranties", level: "see" }]), "warranties")).toBe(true);
    expect(navItemVisible(accessFromGrants([]), "warranties")).toBe(false);
  });
  it("lets a file through to the section, leaving the private flag to the per-record check", () => {
    expect(needOfFile("warranty", "edit")).toEqual({ area: "warranties", level: "edit" });
  });
});
