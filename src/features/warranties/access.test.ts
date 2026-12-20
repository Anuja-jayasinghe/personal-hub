import { describe, expect, it } from "vitest";
import { accessFromGrants, AREAS, navItemVisible, needOfFile, needOfOwner, sharedVisible, type Access } from "@/features/people/access";

const owner: Access = { owner: true };
const everything: Access = accessFromGrants(AREAS.map((a) => ({ area: a.key, level: "edit" })));

describe("warranty access", () => {
  it("is a section of its own", () => {
    expect(AREAS.map((a) => a.key)).toContain("warranties");
    expect(navItemVisible(accessFromGrants([{ area: "warranties", level: "see" }]), "warranties")).toBe(true);
    expect(navItemVisible(accessFromGrants([]), "warranties")).toBe(false);
  });
  it("keeps tasks and notes on a warranty to the owners, whatever a person may do", () => {
    expect(needOfOwner("warranty", "see")).toBe("owner");
    expect(sharedVisible(owner, "warranty")).toBe(true);
    expect(sharedVisible(everything, "warranty")).toBe(false);
  });
  it("lets a file through to the section, leaving the private flag to the per-record check", () => {
    expect(needOfFile("warranty", "edit")).toEqual({ area: "warranties", level: "edit" });
  });
});
