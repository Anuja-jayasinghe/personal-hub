import { describe, expect, it } from "vitest";
import { fieldErrorWords, type WrongField } from "./field-error-words";

const say = (type: string, validity: WrongField["validity"], more: Partial<WrongField> = {}) => fieldErrorWords({ type, validity, ...more }, (d) => `day ${d}`);

describe("fieldErrorWords", () => {
  it("names what an empty field needs", () => {
    expect(say("text", { valueMissing: true })).toBe("This can't be empty.");
    expect(say("select-one", { valueMissing: true })).toBe("Choose one.");
    expect(say("date", { valueMissing: true })).toBe("Pick a date.");
    expect(say("file", { valueMissing: true })).toBe("Pick a file first.");
  });
  it("says the limits", () => {
    expect(say("number", { rangeOverflow: true }, { min: "1", max: "31" })).toBe("Between 1 and 31.");
    expect(say("number", { rangeUnderflow: true }, { min: "0" })).toBe("0 or more.");
    expect(say("date", { rangeOverflow: true }, { max: "2026-12-27" })).toBe("Pick day 2026-12-27 or earlier.");
    expect(say("number", { stepMismatch: true })).toBe("Whole numbers only.");
  });
  it("uses a field's own words when it has them", () => {
    expect(say("text", { patternMismatch: true }, { title: "Five digits." })).toBe("Five digits.");
    expect(say("text", { customError: true }, { validationMessage: "Already used." })).toBe("Already used.");
    expect(say("email", { typeMismatch: true })).toBe("That isn't an email address.");
  });
});
