import { describe, expect, it } from "vitest";
import { initialsOf } from "./profile-bubble";

describe("initialsOf", () => {
  it("takes the first and last name", () => expect(initialsOf("Sample van Owner", "a@example.com")).toBe("SO"));
  it("takes two letters of a single name", () => expect(initialsOf("Owner", "a@example.com")).toBe("OW"));
  it("falls back to the email address", () => {
    expect(initialsOf(null, "sam.ple@example.com")).toBe("SP");
    expect(initialsOf("  ", "sample@example.com")).toBe("SA");
  });
});
