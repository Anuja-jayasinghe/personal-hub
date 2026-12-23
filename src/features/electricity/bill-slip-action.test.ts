import { expect, it, onTestFinished, vi } from "vitest";
import type { Db } from "@/db/read";
import { electricityBills, electricityMeters } from "@/db/schema";
import { makeTestDb } from "@/test/pglite";

const state = vi.hoisted(() => ({ db: null as unknown as Db }));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ refresh: () => {} }));
vi.mock("@/lib/auth", () => ({ requireUser: async () => ({}) }));
vi.mock("@/db", () => ({ get db() { return state.db; } }));

const { updateBillPaid, updateBillReading } = await import("./actions");

it("changes a bill's reading and amount, and leaves the rest of the bill alone", async () => {
  const { db, client } = await makeTestDb();
  state.db = db;
  onTestFinished(() => client.close());
  const [meter] = await db.insert(electricityMeters).values({ name: "A" }).returning();
  const [bill] = await db
    .insert(electricityBills)
    .values({ meterId: meter.id, billDate: "2026-12-01", readingDate: "2026-11-30", previousReading: "100", currentReading: "150", units: "7", amount: "900", paidDate: "2026-12-05", notes: "TEST" })
    .returning();
  const save = (currentReading: string, amount: string) => {
    const fd = new FormData();
    fd.set("id", bill.id);
    fd.set("currentReading", currentReading);
    fd.set("amount", amount);
    return updateBillReading({ ok: false }, fd);
  };
  const stored = async () => (await db.select().from(electricityBills))[0];

  // An unchanged reading keeps the units typed from the paper bill.
  expect(await save("150", "950")).toEqual({ ok: true });
  expect(await stored()).toMatchObject({ units: "7.00", amount: "950.00" });

  expect(await save("180.5", "950")).toMatchObject({ ok: false });
  expect(await save("100000", "950")).toMatchObject({ ok: false });
  expect(await save("90", "950")).toMatchObject({ ok: false });
  expect(await save("180", "950")).toEqual({ ok: true });
  expect(await stored()).toMatchObject({ currentReading: "180.00", units: "80.00", billDate: "2026-12-01", readingDate: "2026-11-30", paidDate: "2026-12-05", notes: "TEST" });

  const paid = new FormData();
  paid.set("id", bill.id);
  paid.set("paidDate", "2026-12-03");
  paid.set("amount", "875");
  expect(await updateBillPaid({ ok: false }, paid)).toEqual({ ok: true });
  expect(await stored()).toMatchObject({ paidDate: "2026-12-03", amount: "875.00", currentReading: "180.00" });
}, 30_000); // the first query builds the in-memory database, slow on a busy machine
