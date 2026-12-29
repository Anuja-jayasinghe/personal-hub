import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { demoDb } = await import(".");

describe("the demo database", () => {
  // Every signed-out page reads it, so a table that cannot be filled takes the whole demo down.
  it("builds from the migrations and the sample data", async () => {
    await expect(demoDb()).resolves.toBeDefined();
  }, 60_000);
});
