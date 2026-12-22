import { describe, expect, it } from "vitest";
import { draftChanges, draftKey, takeDraft } from "./sheet-draft";

const field = (name: string, value: string, type = "text", checked = false) => ({ name, value, type, checked });

describe("sheet drafts (C370)", () => {
  it("keeps one draft per record", () => {
    const a = draftKey("/ Vehicles", "Edit service", [field("id", "1", "hidden"), field("$ACTION_ID", "x", "hidden")]);
    const b = draftKey("/ Vehicles", "Edit service", [field("id", "2", "hidden")]);
    expect(a).not.toBe(b);
    expect(a).not.toContain("ACTION");
  });

  it("puts back only what differs, ticks included, and never files or hidden values", () => {
    const typed = [field("cost", "9800"), field("paid", "on", "checkbox", true), field("kind", "a", "radio"), field("kind", "b", "radio", true), field("id", "1", "hidden"), field("photo", "x", "file")];
    const fresh = [field("cost", ""), field("paid", "on", "checkbox"), field("kind", "a", "radio", true), field("kind", "b", "radio"), field("id", "2", "hidden"), field("photo", "", "file")];
    expect(draftChanges(fresh, takeDraft(typed)).map(([f, v]) => [f.name, f.value, v])).toEqual([
      ["cost", "", "9800"],
      ["paid", "on", true],
      ["kind", "a", false],
      ["kind", "b", true],
    ]);
    expect(draftChanges(typed, takeDraft(typed))).toEqual([]);
  });
});
