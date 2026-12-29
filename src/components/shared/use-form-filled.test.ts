import { describe, expect, it } from "vitest";
import { anyMissing } from "./use-form-filled";

describe("anyMissing", () => {
  it("is true while a needed field is empty", () => {
    expect(anyMissing([{ required: true, value: "" }])).toBe(true);
    expect(anyMissing([{ validity: { valueMissing: true } }])).toBe(true);
  });
  it("does not take spaces for an answer", () => {
    expect(anyMissing([{ required: true, value: "   " }])).toBe(true);
  });
  it("leaves out fields that may stay empty or are switched off", () => {
    expect(anyMissing([{ required: false, value: "" }, { required: true, value: "", disabled: true }])).toBe(false);
  });
  it("lets a wrong value through, so that the field can say what is wrong", () => {
    expect(anyMissing([{ required: true, value: "x@", validity: { valueMissing: false } }])).toBe(false);
  });
});
