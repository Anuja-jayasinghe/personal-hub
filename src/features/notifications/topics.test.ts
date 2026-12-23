import { describe, expect, it } from "vitest";
import { TOPICS, topicRows, topicsFor } from "./topics";

describe("topicRows (boards Sm)", () => {
  it("gives an owner the board's six rows, both kinds of bill as one", () => {
    expect(topicRows(TOPICS, true)).toEqual(["Bills due", "Vehicle papers and services", "Cheques to deposit", "A meter reading is missed", "A meter is near its slab limit", "Someone is waiting for approval"]);
  });
  it("never promises a shared person the owner's rows", () => {
    expect(topicRows(topicsFor({ owner: false, grants: { bills: "see", reminders: "see" } }), false)).toEqual(["Bills due"]);
  });
});
