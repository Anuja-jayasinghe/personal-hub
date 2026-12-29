import { describe, expect, it } from "vitest";
import { parseMeter } from "./validate";

describe("adding a meter by name alone (board Sm)", () => {
  it("accepts a form with no account number or notes", () => {
    expect(parseMeter({ name: "TEST", accountNumber: undefined, notes: undefined })).toEqual({ ok: true, value: { name: "TEST", accountNumber: null, notes: null } });
  });
});
