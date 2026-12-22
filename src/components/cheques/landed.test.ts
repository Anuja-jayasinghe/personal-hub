import { describe, expect, it } from "vitest";
import { setLanded, takeLanded, takeTabSwitch } from "./landed";

describe("a cheque landing in the bank", () => {
  it("switches the tab once, and leaves the card to claim its drop later", () => {
    expect(takeTabSwitch()).toBe(false);
    setLanded("a");
    expect(takeTabSwitch()).toBe(true);
    expect(takeTabSwitch()).toBe(false);
    expect(takeLanded("a")).toBe(true);
    expect(takeLanded("a")).toBe(false);
  });

  it("switches again when the same cheque is deposited again", () => {
    setLanded("a");
    takeTabSwitch();
    setLanded("a");
    expect(takeTabSwitch()).toBe(true);
  });
});
