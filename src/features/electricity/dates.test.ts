import { describe, expect, it } from "vitest";
import { electricityDueDate, electricityReminderDate } from "./dates";

describe("electricity bill dates", () => {
  it("sets due date 30 calendar days and first reminder 10 days after issue", () => {
    expect(electricityDueDate("2026-11-05")).toBe("2026-12-05");
    expect(electricityReminderDate("2026-11-05")).toBe("2026-11-15");
  });

  it("handles month and year boundaries as calendar dates", () => {
    expect(electricityDueDate("2026-12-15")).toBe("2027-01-14");
    expect(electricityReminderDate("2026-12-25")).toBe("2027-01-04");
  });
});
