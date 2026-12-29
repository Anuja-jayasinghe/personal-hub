import { describe, expect, it } from "vitest";
import type { ReminderResult } from "@/features/reminders/engine";
import { billsTile, checkDots, chequesTile, dayStamp, dueWords, greetingFor, lineDots, meterCheckDue, nextUp, phoneRows, setupSteps, vehiclesTile } from "./home";

const today = "2026-12-21";
const reminder = (id: string, href: string, daysUntil: number, dueDate = today) => ({ item: { id, title: id, href, kind: "x", dueDate }, daysUntil }) as unknown as ReminderResult;
const cheque = (chequeDate: string | null, kind: "regular" | "blank" = "regular") => ({ kind, status: "waiting" as const, chequeDate, depositedOn: null, completedOn: null, statusHistory: [] });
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
    expect(checkDots([15], 30)).toEqual({ words: "Checked 15 days ago", filled: 5, of: 10 });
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

  it("names the first thing due without the vehicle, so the line fits its tile", () => {
    expect(vehiclesTile(nextUp({ reminders: [reminder("Insurance · Family car", "/vehicles/1", 9)], checks: [], today })).line).toBe("Insurance, 9 days");
  });

  it("shows three rows on a phone, and never holds back what is late or due today", () => {
    const rows = (days: number[]) => nextUp({ reminders: days.map((d, i) => reminder(`r${i}`, "/bills", d)), checks: [], today });
    expect(phoneRows(rows([1, 2, 3, 4, 5]))).toBe(3);
    expect(phoneRows(rows([-3, -2, -1, 0, 5]))).toBe(4);
  });

  it("counts cheques in hand", () => {
    expect(chequesTile([], today)).toEqual({ figure: "None", line: "to deposit" });
    expect(chequesTile([cheque("2026-12-24"), cheque(null), cheque(null, "blank")], today)).toEqual({ figure: "1 held", line: "next 24 Dec" });
    expect(chequesTile([cheque("2026-12-01")], today).line).toBe("one can go to the bank");
  });

  it("leaves stale and blank cheques out of the count, and says so when only stale ones are left", () => {
    expect(chequesTile([cheque("2026-01-05"), cheque("2026-12-24")], today).figure).toBe("1 held");
    expect(chequesTile([cheque("2026-01-05"), cheque(null, "blank")], today)).toEqual({ figure: "1 stale", line: "check with the bank" });
  });
});

describe("setupSteps", () => {
  it("marks what is done", () => {
    expect(setupSteps({ meters: 2, bills: 0, readingsSinceBill: 0 }).map((s) => s.done)).toEqual([true, false, false]);
  });
});
