import { describe, expect, it } from "vitest";
import { needsConnection } from "./offline-banner";

describe("a link tapped while offline (C474)", () => {
  const here = "https://hub.example.test/vehicles/abc?tab=documents";

  it("holds back links to other pages of the hub", () => {
    expect(needsConnection("/bills", here)).toBe(true);
    expect(needsConnection("/vehicles/abc", here)).toBe(true);
    expect(needsConnection("/files/1", here)).toBe(true);
  });

  it("lets through jumps within the page and links that leave the hub", () => {
    expect(needsConnection("#main", here)).toBe(false);
    expect(needsConnection("https://github.com/x", here)).toBe(false);
    expect(needsConnection("mailto:x@example.test", here)).toBe(false);
  });
});
