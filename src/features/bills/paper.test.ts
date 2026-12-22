import { describe, expect, it } from "vitest";
import { billsPaper, type PaperElectricityBill, type PaperItem } from "./paper";

const today = "2026-12-21";
const item = (id: string, over: Partial<PaperItem> = {}): PaperItem => ({
  id,
  name: id,
  kind: "subscription",
  frequency: "monthly",
  nextDueDate: "2026-12-24",
  anchorDay: 24,
  amount: "100.00",
  autopay: false,
  archivedAt: null,
  ...over,
});
const bill = (id: string, over: Partial<PaperElectricityBill> = {}): PaperElectricityBill => ({
  id,
  meterId: "m1",
  billDate: "2026-12-01",
  dueDate: "2026-12-31",
  paidDate: null,
  amount: "50.50",
  ...over,
});
const paper = (items: PaperItem[], electricityBills: PaperElectricityBill[] = [], payments: { id: string; itemId: string; paidDate: string; amount: string | null }[] = []) =>
  billsPaper({ items, payments, itemNames: new Map(items.map((i) => [i.id, i.name])), electricityBills, meters: [{ id: "m1", name: "Main", accountNumber: null }], today });

describe("billsPaper", () => {
  it("prints bills and every unpaid electricity bill in due order, and the total is their sum", () => {
    const p = paper([item("fibre"), item("water", { nextDueDate: "2026-12-18", anchorDay: 18 })], [bill("e1"), bill("e2", { billDate: "2027-02-01", amount: null })]);
    expect(p.toPay.map((l) => l.name)).toEqual(["water", "fibre", "Electricity · Main", "water", "Electricity · Main"]);
    expect(p.toPayCents).toBe(p.toPay.reduce((sum, l) => sum + (l.cents ?? 0), 0));
    expect(p.withoutAmount).toBe(1);
  });

  it("offers Mark paid and the link anchor on the oldest line of an item only", () => {
    const lines = paper([item("water", { nextDueDate: "2026-12-18", anchorDay: 18 })]).toPay;
    expect(lines.map((l) => [l.days, l.canPay, l.anchor])).toEqual([
      [-3, true, "item-water"],
      [28, false, null],
    ]);
  });

  it("does not offer Mark paid on an autopay line that shows a later charge than the stored date", () => {
    const [line] = paper([item("auto", { autopay: true, nextDueDate: "2026-11-24" })]).toPay;
    expect([line.date, line.canPay]).toEqual(["2026-12-24", false]);
  });

  it("keeps everything with nothing to pay under Later", () => {
    const p = paper([
      item("insurance", { frequency: "yearly", nextDueDate: "2027-06-01" }),
      item("repair", { frequency: "one_off", nextDueDate: null }),
      item("broadband", { kind: "bill", nextDueDate: "2027-01-24", anchorDay: 24 }),
    ]);
    expect(p.toPay).toEqual([]);
    expect(p.later.map((l) => [l.name, l.when.state])).toEqual([
      ["broadband", "payable-from"],
      ["insurance", "next"],
      ["repair", "finished"],
    ]);
  });

  it("splits paid into this month and earlier, counting archived items' payments", () => {
    const p = billsPaper({
      items: [item("old", { archivedAt: new Date() })],
      payments: [
        { id: "p1", itemId: "old", paidDate: "2026-12-02", amount: "10.00" },
        { id: "p2", itemId: "old", paidDate: "2026-11-02", amount: "10.00" },
      ],
      itemNames: new Map([["old", "Old plan"]]),
      electricityBills: [bill("e1", { paidDate: "2026-12-05" }), bill("e2", { paidDate: "2026-10-05" })],
      meters: [{ id: "m1", name: "Main", accountNumber: "123" }],
      today,
    });
    expect(p.paid.map((l) => l.name)).toEqual(["Electricity · Main", "Old plan"]);
    expect(p.paidCents).toBe(6050);
    expect(p.earlierElectricity.map((l) => l.recordId)).toEqual(["e2"]);
    expect(p.toPay).toEqual([]);
    expect(p.later).toEqual([]);
  });
});
