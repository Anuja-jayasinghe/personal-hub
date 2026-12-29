import { expect, it, onTestFinished, vi } from "vitest";
import type { Db } from "@/db/read";
import { electricityMeters, electricityReadings } from "@/db/schema";
import { makeTestDb } from "@/test/pglite";

const state = vi.hoisted(() => ({ db: null as unknown as Db }));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ refresh: () => {} }));
vi.mock("@/lib/auth", () => ({ requireUser: async () => ({}) }));
vi.mock("@/db", () => ({ get db() { return state.db; } }));

const { updateReadingRow, deleteReadingRow, restoreReadings } = await import("./actions");

it("changes, deletes and brings back both meters' readings of one day", async () => {
  const { db, client } = await makeTestDb();
  state.db = db;
  onTestFinished(() => client.close());
  const [a, b] = await db.insert(electricityMeters).values([{ name: "A" }, { name: "B" }]).returning();
  await db.insert(electricityReadings).values([
    { meterId: a.id, readingDate: "2026-01-01", value: "100" },
    { meterId: b.id, readingDate: "2026-01-01", value: "200" },
  ]);
  const [ra, rb] = await db
    .insert(electricityReadings)
    .values([
      { meterId: a.id, readingDate: "2026-01-05", value: "110.40", note: "TEST note" },
      { meterId: b.id, readingDate: "2026-01-05", value: "210" },
    ])
    .returning();
  const stored = async () => (await db.select().from(electricityReadings)).filter((r) => r.readingDate === "2026-01-05").map((r) => r.value).sort();

  const form = new FormData();
  form.set("readingDate", "2026-01-05");
  for (const r of [ra, rb]) form.append("id", r.id);
  form.set(`value:${ra.id}`, "110");
  form.set(`value:${rb.id}`, "199"); // below the day before: nothing is saved
  expect(await updateReadingRow({ ok: false }, form)).toMatchObject({ ok: false });
  expect(await stored()).toEqual(["110.40", "210.00"]);
  form.set(`value:${rb.id}`, "212");
  expect(await updateReadingRow({ ok: false }, form)).toEqual({ ok: true });
  // The untouched whole number leaves the stored decimal as it was (C359).
  expect(await stored()).toEqual(["110.40", "212.00"]);

  const removal = new FormData();
  for (const r of [ra, rb]) removal.append("id", r.id);
  const { deleted } = await deleteReadingRow(removal);
  expect(await stored()).toEqual([]);
  expect(await restoreReadings(deleted!)).toEqual({ ok: true });
  expect(await stored()).toEqual(["110.40", "212.00"]);
  const [back] = (await db.select().from(electricityReadings)).filter((r) => r.id === ra.id);
  expect(back).toMatchObject({ note: "TEST note", createdAt: ra.createdAt });

  expect(await restoreReadings([{ ...deleted![0], value: "1e9" }])).toMatchObject({ ok: false });
}, 60_000);

it("edits, deletes and brings back the first of two readings on one day", async () => {
  const { db, client } = await makeTestDb();
  state.db = db;
  onTestFinished(() => client.close());
  const [a] = await db.insert(electricityMeters).values({ name: "A" }).returning();
  const [first] = await db.insert(electricityReadings).values({ meterId: a.id, readingDate: "2026-01-05", value: "910", createdAt: new Date("2026-01-05T08:00:00Z") }).returning();
  await db.insert(electricityReadings).values({ meterId: a.id, readingDate: "2026-01-05", value: "915", createdAt: new Date("2026-01-05T18:00:00Z") });

  const form = new FormData();
  form.set("readingDate", "2026-01-05");
  form.append("id", first.id);
  form.set(`value:${first.id}`, "912");
  expect(await updateReadingRow({ ok: false }, form)).toEqual({ ok: true });
  form.set(`value:${first.id}`, "916");
  expect(await updateReadingRow({ ok: false }, form)).toMatchObject({ ok: false });

  const removal = new FormData();
  removal.append("id", first.id);
  const { deleted } = await deleteReadingRow(removal);
  expect(await restoreReadings(deleted!)).toEqual({ ok: true });
  expect(await db.select().from(electricityReadings)).toHaveLength(2);
}, 60_000);

it("keeps a recorded meter swap when that reading is changed (C420)", async () => {
  const { db, client } = await makeTestDb();
  state.db = db;
  onTestFinished(() => client.close());
  const [a] = await db.insert(electricityMeters).values({ name: "A" }).returning();
  await db.insert(electricityReadings).values({ meterId: a.id, readingDate: "2026-01-01", value: "900" });
  const [swap] = await db.insert(electricityReadings).values({ meterId: a.id, readingDate: "2026-01-05", value: "5", replacedFinalValue: "950" }).returning();

  const form = new FormData();
  form.set("readingDate", "2026-01-05");
  form.append("id", swap.id);
  form.set(`value:${swap.id}`, "7");
  expect(await updateReadingRow({ ok: false }, form)).toEqual({ ok: true });
  const [after] = (await db.select().from(electricityReadings)).filter((r) => r.id === swap.id);
  expect(after).toMatchObject({ value: "7.00", replacedFinalValue: "950.00" });
}, 60_000);

it("fills in the meter that was not read that day, with the other or not at all (C422)", async () => {
  const { db, client } = await makeTestDb();
  state.db = db;
  onTestFinished(() => client.close());
  const [a, b] = await db.insert(electricityMeters).values([{ name: "A" }, { name: "B" }]).returning();
  await db.insert(electricityReadings).values([
    { meterId: b.id, readingDate: "2026-01-01", value: "200" },
    { meterId: b.id, readingDate: "2026-01-09", value: "220" },
  ]);
  const [only] = await db.insert(electricityReadings).values({ meterId: a.id, readingDate: "2026-01-05", value: "110" }).returning();
  const day = async () => (await db.select().from(electricityReadings)).filter((r) => r.readingDate === "2026-01-05").map((r) => r.value).sort();

  const form = new FormData();
  form.set("readingDate", "2026-01-05");
  form.append("id", only.id);
  form.set(`value:${only.id}`, "111");
  form.set(`add:${b.id}`, "230"); // above the later one: neither is saved
  expect(await updateReadingRow({ ok: false }, form)).toMatchObject({ ok: false, error: expect.stringMatching(/^B: .*later one/) });
  expect(await day()).toEqual(["110.00"]);
  form.set(`add:${b.id}`, ""); // still not known: only the first is changed
  expect(await updateReadingRow({ ok: false }, form)).toEqual({ ok: true });
  expect(await day()).toEqual(["111.00"]);
  form.set(`add:${b.id}`, "210");
  expect(await updateReadingRow({ ok: false }, form)).toEqual({ ok: true });
  expect(await day()).toEqual(["111.00", "210.00"]);
}, 60_000);
