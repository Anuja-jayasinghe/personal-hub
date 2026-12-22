import { describe, expect, it } from "vitest";
import type { ReminderResult } from "@/features/reminders/engine";
import { billsTile, checkDots, chequesTile, dayStamp, dueWords, greetingFor, lineDots, meterCheckDue, nextUp, setupSteps, vehiclesTile } from "./home";

const today = "2026-12-21";
const reminder = (id: string, href: string, daysUntil: number, dueDate = today) => ({ item: { id, title: id, href, kind: "x", dueDate }, daysUntil }) as unknown as ReminderResult;
const money = (cents: number) => `LKR ${cents / 100}`;

describe("greetingFor and the date line", () => {
  it("greets by the hour", () => {
    expect([greetingFor(4), greetingFor(12), greetingFor(17), greetingFor(3)]).toEqual(["Morning", "Afternoon", "Evening", "Evening"]);
  });
  it("stamps the day", () => expect(dayStamp(today)).toBe("MON 21 DEC"));
});

describe("meter checks", () => {
  it("is due an interval after the last reading, or today", () => {
    expect(meterCheckDue("2026-12-18", 5, today)).toBe("2026-12-23");
    expect(meterCheckDue(null, 5, today)).toBe(today);
  });
  it("fills a dot per day left, judged by the meter seen longest ago", () => {
    expect(checkDots([1, 0], 5)).toEqual({ words: "Checked yesterday", filled: 4, of: 5 });
    expect(checkDots([9], 5)).toEqual({ words: "Checked 9 days ago", filled: 0, of: 5 });
    expect(checkDots([1, null], 5).words).toBe("Not checked yet");
  });
});

describe("Next up", () => {
  const rows = nextUp({
    reminders: [reminder("later", "/vehicles/1", 9), reminder("late", "/bills#item-1", -2), reminder("edge", "/cheques/1", 30), reminder("beyond", "/bills", 31)],
    checks: [{ meterName: "Annex", dueDate: today }, { meterName: "Main", dueDate: "2026-12-25" }],
    today,
  });

  it("lists late, due and due meter reads, soonest first, up to day 30", () => {
    expect(rows.map((r) => r.key)).toEqual(["late", "check:Annex", "later", "edge"]);
    expect(rows.map((r) => r.area)).toEqual(["bills", "electricity", "vehicles", "cheques"]);
    expect(rows.map((r) => r.tone)).toEqual(["late", "soon", "later", "later"]);
  });

  it("puts one dot per day, late ones at today in the late colour", () => {
    expect(lineDots(rows, today)).toEqual([
      { day: 0, tone: "late", text: "21" },
      { day: 9, tone: "later", text: "30" },
      { day: 30, tone: "later", text: "20" },
    ]);
  });

  it("leaves the figure off a dot too close to the one before", () => {
    const close = nextUp({ reminders: [reminder("a", "/bills", 3), reminder("b", "/bills", 4)], checks: [], today });
    expect(lineDots(close, today).map((d) => d.text)).toEqual(["24", null]);
  });

  it("says when", () => {
    expect([dueWords(0), dueWords(1), dueWords(3), dueWords(-1), dueWords(-4)]).toEqual(["today", "tomorrow", "3 days", "1 day late", "4 days late"]);
  });
});

describe("tiles", () => {
  it("says what is to pay, and what has no amount", () => {
    expect(billsTile({ cents: 1317100, count: 2, withoutAmount: 0 }, money)).toEqual({ figure: "LKR 13171", line: "2 bills" });
    expect(billsTile({ cents: 100, count: 2, withoutAmount: 1 }, money).line).toBe("2 bills, 1 without an amount");
    expect(billsTile({ cents: 0, count: 1, withoutAmount: 1 }, money)).toEqual({ figure: "1 bill", line: "amount not entered" });
    expect(billsTile({ cents: 0, count: 0, withoutAmount: 0 }, money)).toEqual({ figure: "Nothing", line: "to pay" });
  });

  it("sums up vehicles", () => {
    expect(vehiclesTile([])).toEqual({ figure: "All", line: "in date" });
    expect(vehiclesTile(nextUp({ reminders: [reminder("Insurance", "/vehicles/1", 9)], checks: [], today }))).toEqual({ figure: "1 due", line: "Insurance, 9 days" });
    expect(vehiclesTile(nextUp({ reminders: [reminder("Licence", "/vehicles/1", -1)], checks: [], today })).figure).toBe("1 late");
  });

  it("counts cheques in hand", () => {
    expect(chequesTile([], today)).toEqual({ figure: "None", line: "to deposit" });
    expect(chequesTile([{ chequeDate: "2026-12-24" }, { chequeDate: null }], today)).toEqual({ figure: "2 held", line: "next 24 Dec" });
    expect(chequesTile([{ chequeDate: "2026-12-01" }], today).line).toBe("one can go to the bank");
    expect(chequesTile([{ chequeDate: null }], today).line).toBe("no date written");
  });
});

describe("setupSteps", () => {
  it("marks what is done", () => {
    expect(setupSteps({ meters: 2, bills: 0, readingsSinceBill: 0 }).map((s) => s.done)).toEqual([true, false, false]);
  });
});
