/**
 * What was typed into a sheet's form and not saved (C370): kept in memory only, so it is gone on the next
 * page load, and dropped as soon as the form is submitted.
 */
export type Draft = [name: string, value: string | boolean][];

type Field = { name: string; type: string; value: string; checked: boolean };

const SKIPPED = new Set(["hidden", "file", "submit", "button", "reset", "image", "password"]);

/** One sheet per record: the sheet's headings plus the record ids its form carries in hidden fields. */
export function draftKey(crumb: string, title: string, fields: ArrayLike<Field>): string {
  const ids = Array.from(fields)
    // Names starting with "$" are React's own Server Action fields.
    .filter((f) => f.type === "hidden" && f.name && !f.name.startsWith("$"))
    .map((f) => `${f.name}=${f.value}`);
  return JSON.stringify([crumb, title, ...ids]);
}

const tickable = (f: Field) => f.type === "checkbox" || f.type === "radio";

export function takeDraft(fields: ArrayLike<Field>): Draft {
  return Array.from(fields)
    .filter((f) => f.name && !SKIPPED.has(f.type))
    .map((f) => (tickable(f) ? [`${f.name}\n${f.value}`, f.checked] : [f.name, f.value]));
}

/** The fields whose typed value differs from what they show now, with the value to put back. */
export function draftChanges<F extends Field>(fields: ArrayLike<F>, draft: Draft): [F, string | boolean][] {
  const kept = new Map(draft);
  return Array.from(fields).flatMap((f): [F, string | boolean][] => {
    if (!f.name || SKIPPED.has(f.type)) return [];
    const value = kept.get(tickable(f) ? `${f.name}\n${f.value}` : f.name);
    if (value === undefined || value === (tickable(f) ? f.checked : f.value)) return [];
    return [[f, value]];
  });
}
