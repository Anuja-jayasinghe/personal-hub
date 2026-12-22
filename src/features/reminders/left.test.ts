import { describe, expect, it } from "vitest";
import { leftSince, rowKey } from "./left";

const shown = (...rows: [string, string][]) => ({ groups: [{ rows: rows.map(([id, meta]) => ({ id, meta })) }] });

describe("leftSince", () => {
  it("finds what is no longer listed", () => {
    expect(leftSince(shown(["a", "1 Jan"], ["b", "2 Jan"]), shown(["b", "2 Jan"]))).toEqual(new Set([rowKey({ id: "a", meta: "1 Jan" })]));
  });

  it("counts a service done and due again later as the old one gone", () => {
    expect(leftSince(shown(["a", "1 Jan"]), shown(["a", "1 Jul"])).size).toBe(1);
  });

  it("finds nothing when nothing left", () => {
    expect(leftSince(shown(["a", "1 Jan"]), shown(["a", "1 Jan"], ["c", "3 Jan"])).size).toBe(0);
  });
});
