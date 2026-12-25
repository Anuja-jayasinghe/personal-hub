import { describe, expect, it } from "vitest";
import { startAt } from "./glide";

describe("startAt (C473)", () => {
  it("starts over the tab that was picked before, whatever the two widths", () => {
    expect(startAt({ left: 0, width: 200 }, { left: 204, width: 200 })).toEqual({ translate: "-102% 0", scale: "1 1" });
    expect(startAt({ left: 100, width: 50 }, { left: 0, width: 100 })).toEqual({ translate: "100% 0", scale: "0.5 1" });
  });
});
