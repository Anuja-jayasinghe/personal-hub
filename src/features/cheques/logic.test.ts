import { describe, expect, it } from "vitest";
import type { ChequeStatus, ChequeStatusEvent } from "@/db/schema/cheques";
import { CHEQUE_STATUSES } from "@/db/schema/cheques";
import { canMove, finished, inTheBank, lookOf, staleDate, undoneState, unresolved, waitingFirst, type Seen } from "./logic";

describe("staleDate: the cheque date plus six calendar months", () => {
  it("adds six months to an ordinary date", () => {
    expect(staleDate("2026-12-10")).toBe("2027-06-10");
    expect(staleDate("2026-01-15")).toBe("2026-07-15");
  });

  it("keeps the end of the month: 31 Aug becomes 28 Feb", () => {
    expect(staleDate("2026-08-31")).toBe("2027-02-28");
    expect(staleDate("2026-12-31")).toBe("2027-06-30");
    expect(staleDate("2026-03-31")).toBe("2026-09-30");
  });

  it("knows leap years: 31 Aug 2027 becomes 29 Feb 2028, and 29 Feb 2028 becomes 29 Aug 2028", () => {
    expect(staleDate("2027-08-31")).toBe("2028-02-29");
    expect(staleDate("2027-08-30")).toBe("2028-02-29");
    expect(staleDate("2028-02-29")).toBe("2028-08-29");
    expect(staleDate("2028-08-29")).toBe("2029-02-28");
  });

  it("crosses the year", () => {
    expect(staleDate("2026-11-30")).toBe("2027-05-30");
    expect(staleDate("2026-07-01")).toBe("2027-01-01");
  });

  it("refuses something that is not a real day", () => {
    expect(() => staleDate("2026-02-31")).toThrow();
  });
});

describe("status changes", () => {
  const all = CHEQUE_STATUSES;
  const allowed = (from: ChequeStatus) => all.filter((to) => canMove(from, to));

  it("waiting goes to deposited or cancelled", () => {
    expect(allowed("waiting")).toEqual(["deposited", "cancelled"]);
    expect(all.filter((to) => canMove("waiting", to, "blank"))).toEqual(["returned_to_issuer", "discarded"]);
    expect(canMove("returned_to_issuer", "waiting", "blank")).toBe(true);
    expect(canMove("discarded", "waiting", "blank")).toBe(true);
  });

  it("deposited goes to cleared, ends as bounced or cancelled, or goes back to waiting", () => {
    expect(allowed("deposited")).toEqual(["waiting", "cleared", "bounced", "unrealised", "cancelled"]);
  });

  it("a finished cheque can only be put back to waiting (to correct a mistake)", () => {
    for (const s of ["cleared", "settled", "cancelled"] as const) expect(allowed(s)).toEqual(["waiting"]);
    expect(allowed("bounced")).toEqual(["waiting", "deposited", "settled"]);
    expect(allowed("unrealised")).toEqual(["waiting", "deposited", "settled"]);
  });

  it("nothing moves to itself, and waiting cannot jump to cleared", () => {
    for (const s of all) expect(canMove(s, s)).toBe(false);
    expect(canMove("waiting", "cleared")).toBe(false);
  });
});

const TODAY = "2026-12-22";
const dayOf = (iso: string) => iso.slice(0, 10);
const event = (from: ChequeStatus, to: ChequeStatus, more: Partial<ChequeStatusEvent> = {}): ChequeStatusEvent => ({ from, to, at: "2026-12-20T06:00:00.000Z", depositedOn: null, completedOn: null, ...more });
const seen = (more: Partial<Seen> = {}): Seen => ({ kind: "regular", status: "waiting", chequeDate: "2026-12-10", depositedOn: null, completedOn: null, statusHistory: [], ...more });
const look = (more: Partial<Seen> = {}) => lookOf(seen(more), TODAY, dayOf);

describe("lookOf: what a cheque is doing today (C296, C297, C301)", () => {
  it("is ready from the written date, with its age", () => {
    expect(look()).toMatchObject({ section: "waiting", text: "Ready to deposit · 12 days old", tone: "go", ready: true, closing: false, stamp: null });
    expect(look({ chequeDate: TODAY }).text).toBe("Ready to deposit");
    expect(look({ chequeDate: "2026-12-23" })).toMatchObject({ section: "waiting", text: "Deposit from 23 Dec", ready: false });
  });

  it("goes stale only after the stale date, and warns for thirty days before", () => {
    expect(look({ chequeDate: "2026-07-21" })).toMatchObject({ ready: true, closing: true });
    expect(look({ chequeDate: "2026-06-22" })).toMatchObject({ section: "waiting", ready: true });
    expect(look({ chequeDate: "2026-06-21" })).toMatchObject({ section: "review", tone: "warn", stamp: { word: "STALE" } });
  });

  it("flags a deposit still waiting after six days", () => {
    const bank = (depositedOn: string) => look({ status: "deposited", depositedOn });
    expect(bank("2026-12-17")).toMatchObject({ section: "bank", text: "Deposited Thu 17 Dec · 5 days", tone: "bank" });
    expect(bank("2026-12-16")).toMatchObject({ text: "Deposited Wed 16 Dec · 6 days · follow up", tone: "warn" });
    expect(bank(TODAY).text).toBe("Deposited Tue 22 Dec");
  });

  it("keeps both kinds of return unresolved", () => {
    for (const status of ["bounced", "unrealised"] as const) expect(look({ status, depositedOn: "2026-12-11" })).toMatchObject({ section: "bounced", tone: "bad", stamp: { word: "RETURNED" } });
  });

  it("names undated, blank and closed blank cheques", () => {
    expect(look({ chequeDate: null })).toMatchObject({ section: "undated", stamp: null });
    const blank = { kind: "blank" as const, chequeDate: null };
    expect(look(blank)).toMatchObject({ section: "held", text: "Held as security" });
    expect(look({ ...blank, status: "discarded", statusHistory: [event("waiting", "discarded", { discardReason: "damaged" })] })).toMatchObject({ section: "closed", text: "Damaged 20 Dec" });
    expect(look({ ...blank, status: "returned_to_issuer" }).text).toBe("Returned");
  });
});

describe("undo the last move", () => {
  it("takes moves back one at a time, keeping every entry", () => {
    const deposit = event("waiting", "deposited", { depositedOn: "2026-12-11" });
    const realise = event("deposited", "cleared", { depositedOn: "2026-12-11", completedOn: "2026-12-14" });
    const cleared = seen({ status: "cleared", depositedOn: "2026-12-11", completedOn: "2026-12-14", statusHistory: [deposit, realise] });
    expect(undoneState(cleared)).toEqual({ ok: true, value: { status: "deposited", kind: "regular", depositedOn: "2026-12-11", completedOn: null, settlementNote: null, clearsWriting: false } });
    const back = seen({ status: "deposited", depositedOn: "2026-12-11", statusHistory: [deposit, realise, event("cleared", "deposited", { depositedOn: "2026-12-11", undo: true })] });
    expect(undoneState(back)).toMatchObject({ ok: true, value: { status: "waiting", depositedOn: null } });
    expect(undoneState(seen({ statusHistory: [deposit, event("deposited", "waiting", { undo: true })] }))).toBeNull();
  });

  it("makes a filled-in blank cheque blank again", () => {
    const written = seen({ status: "deposited", depositedOn: "2026-12-12", statusHistory: [event("waiting", "deposited", { depositedOn: "2026-12-12", kindFrom: "blank", kindTo: "regular" })] });
    expect(undoneState(written)).toMatchObject({ ok: true, value: { kind: "blank", status: "waiting", clearsWriting: true } });
  });

  it("restores a settlement after an undone correction, and refuses a deposit before the written date", () => {
    const history = [event("waiting", "deposited", { depositedOn: "2026-12-11" }), event("deposited", "bounced", { depositedOn: "2026-12-11" }), event("bounced", "waiting")];
    expect(undoneState(seen({ statusHistory: history }))).toMatchObject({ ok: true, value: { status: "bounced", depositedOn: "2026-12-11" } });
    expect(undoneState(seen({ chequeDate: "2026-12-15", statusHistory: history }))).toMatchObject({ ok: false });
  });

  it("uses the move's own deposit day when nothing earlier was recorded", () => {
    for (const from of ["deposited", "bounced"] as const) {
      const row = seen({ status: "cleared", depositedOn: "2026-12-11", completedOn: "2026-12-14", statusHistory: [event(from, "cleared", { depositedOn: "2026-12-11", completedOn: "2026-12-14" })] });
      expect(undoneState(row)).toMatchObject({ ok: true, value: { status: from, depositedOn: "2026-12-11", completedOn: null } });
    }
  });

  it("refuses a blank cheque's outcome once it has become a deposit cheque", () => {
    const history = [event("waiting", "returned_to_issuer"), event("returned_to_issuer", "waiting")];
    expect(undoneState(seen({ statusHistory: history }))).toMatchObject({ ok: false, error: expect.stringContaining("type was changed") });
  });

  it("offers nothing when the history does not reach where the cheque is", () => {
    expect(undoneState(seen({ status: "cancelled" }))).toBeNull();
    expect(undoneState(seen({ status: "cancelled", statusHistory: [event("waiting", "deposited")] }))).toBeNull();
  });
});

describe("grouping and order", () => {
  const row = (id: string, status: ChequeStatus, chequeDate: string, depositedOn: string | null = null) => ({ id, status, chequeDate, depositedOn });
  const rows = [
    row("a", "waiting", "2026-12-20"),
    row("b", "waiting", "2026-12-01"),
    row("c", "deposited", "2026-11-01", "2026-11-20"),
    row("d", "deposited", "2026-11-05", "2026-11-10"),
    row("e", "cleared", "2026-10-01", "2026-10-02"),
    row("f", "bounced", "2026-10-15", "2026-10-16"),
    row("g", "cancelled", "2026-09-01"),
  ];

  it("waiting: the earliest date first", () => expect(waitingFirst(rows).map((r) => r.id)).toEqual(["b", "a"]));
  it("deposited: the longest in the bank first", () => expect(inTheBank(rows).map((r) => r.id)).toEqual(["d", "c"]));
  it("finished: only realised or settled", () => expect(finished(rows).map((r) => r.id)).toEqual(["e"]));
  it("returned cheques stay unresolved", () => expect(unresolved(rows).map((r) => r.id)).toEqual(["f"]));
});
