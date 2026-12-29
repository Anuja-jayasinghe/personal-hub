/** The part of a form field this needs, so it can be tested without a browser. */
export type WrongField = {
  type: string;
  min?: string;
  max?: string;
  title?: string;
  validationMessage?: string;
  validity: Partial<Pick<ValidityState, "valueMissing" | "typeMismatch" | "patternMismatch" | "badInput" | "rangeUnderflow" | "rangeOverflow" | "stepMismatch" | "tooShort" | "customError">>;
};

/** What is wrong with a field, in the hub's own words (C436). `day` writes a calendar day the way the screen does. */
export function fieldErrorWords(field: WrongField, day: (ymd: string) => string): string {
  const { type, min, max, validity: v } = field;
  if (v.customError && field.validationMessage) return field.validationMessage;
  if (v.valueMissing) {
    if (type === "file") return "Pick a file first.";
    if (type === "date") return "Pick a date.";
    if (type.startsWith("select")) return "Choose one.";
    if (type === "checkbox" || type === "radio") return "Tick this to go on.";
    return "This can't be empty.";
  }
  if (v.badInput) return type === "date" ? "Pick a date." : "Numbers only.";
  if (v.typeMismatch) return type === "email" ? "That isn't an email address." : "That doesn't look right.";
  if (v.rangeUnderflow || v.rangeOverflow) {
    if (type === "date") return v.rangeUnderflow ? `Pick ${day(min ?? "")} or later.` : `Pick ${day(max ?? "")} or earlier.`;
    if (min && max) return `Between ${min} and ${max}.`;
    return v.rangeUnderflow ? `${min} or more.` : `${max} or less.`;
  }
  if (v.stepMismatch) return "Whole numbers only.";
  if (v.tooShort) return "That is too short.";
  return field.title || "That doesn't look right.";
}
