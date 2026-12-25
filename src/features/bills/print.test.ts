import { describe, expect, it } from "vitest";
import { linePrints } from "./print";

const today = "2026-12-21";
const item = { id: "net", kind: "bill" as const, frequency: "monthly" as const, anchorDay: 6, autopay: false, paymentMethod: "Bank app", nextDueDate: "2027-01-06" };
const bill = { id: "e1", meterId: "m1", billDate: "2026-11-02", previousReading: "10412.00", currentReading: "10561.00", units: "149.00" };
const paid = (over: object) => ({ key: "k", anchor: null, kind: "item" as const, recordId: "p1", itemId: "net", name: "x", paidDate: "2026-12-01", cents: 1, ...over });
const owed = (over: object) => ({ key: "k", anchor: null, kind: "item" as const, recordId: "net", name: "x", date: "2027-01-06", days: 16, cents: 1, autopay: false, settles: null, ...over });
const print = (paper: { toPay?: object[]; paid?: object[] }, items: object[] = [item], account: string | null = "41 0000 1234") =>
  linePrints({
    paper: { toPay: (paper.toPay ?? []) as never, months: [{ month: "2026-12", lines: (paper.paid ?? []) as never }] },
    items: items as never,
    payments: [{ id: "p1", dueDate: "2026-12-06" }],
    electricityBills: [bill],
    meters: [{ id: "m1", accountNumber: account }],
    today,
  }).k;

describe("linePrints", () => {
  it("prints an electricity bill's readings, units, bill date and account, owed or paid", () => {
    const expected = { lines: ["Reading 10,412 to 10,561 · 149 units", "Billed 2 Nov · account 41 0000 1234"], units: 14900 };
    expect(print({ paid: [paid({ kind: "electricity", recordId: "e1", itemId: null })] })).toEqual(expected);
    expect(print({ toPay: [owed({ kind: "electricity", recordId: "e1" })] })).toEqual(expected);
    expect(print({ paid: [paid({ kind: "electricity", recordId: "e1", itemId: null })] }, [], null).lines[1]).toBe("Billed 2 Nov");
  });

  it("prints how often, how it is paid and which bill a payment settled", () => {
    expect(print({ paid: [paid({})] }).lines).toEqual(["Every month · Bank app", "Bill of 6 Nov"]);
    expect(print({ toPay: [owed({})] }).lines).toEqual(["Every month · Bank app", "Bill of 6 Dec"]);
  });

  it("prints the due date of a payment without a bill day, and does not repeat it on an owed line", () => {
    const yearly = { ...item, frequency: "yearly", paymentMethod: null };
    expect(print({ paid: [paid({})] }, [yearly]).lines).toEqual(["Every year", "Due 6 Dec"]);
    expect(print({ toPay: [owed({})] }, [yearly]).lines).toEqual(["Every year"]);
  });

  it("prints nothing for a record that is not there", () => {
    expect(print({ paid: [paid({ itemId: "gone" })] }).lines).toEqual([]);
  });
});
