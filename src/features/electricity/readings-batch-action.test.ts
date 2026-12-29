import { expect, it, onTestFinished, vi } from "vitest";
import type { Db } from "@/db/read";
import { electricityMeters, electricityReadings } from "@/db/schema";
import { makeTestDb } from "@/test/pglite";

const state = vi.hoisted(() => ({ db: null as unknown as Db }));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ refresh: () => {} }));
vi.mock("@/lib/auth", () => ({ requireUser: async () => ({}) }));
vi.mock("@/db", () => ({ get db() { return state.db; } }));

const { addReadings, updateReadingRow } = await import("./actions");

it("rejects partial or invalid batches and saves both readings on confirmation", async () => {
  const { db, client } = await makeTestDb();
  state.db = db;
  onTestFinished(() => client.close());
  const [a, b] = await state.db.insert(electricityMeters).values([{ name: "A" }, { name: "B" }]).returning();
  await state.db.insert(electricityReadings).values([
    { meterId: a.id, readingDate: "2026-01-01", value: "100" },
    { meterId: b.id, readingDate: "2026-01-01", value: "200" },
  ]);

  const batch = new FormData();
  batch.set("readingDate", "2026-01-02");
  batch.set(`value:${a.id}`, "101");
  expect(await addReadings({ ok: false }, batch)).toMatchObject({ ok: false, error: expect.stringContaining("B:") });
  batch.set(`value:${b.id}`, "199");
  expect(await addReadings({ ok: false }, batch)).toMatchObject({ ok: false, error: expect.stringContaining("B:") });
  expect(await state.db.select().from(electricityReadings)).toHaveLength(2);

  batch.set(`value:${b.id}`, "200");
  expect(await addReadings({ ok: false }, batch)).toEqual({ ok: true });
  const saved = (await state.db.select().from(electricityReadings)).filter((reading) => reading.readingDate === "2026-01-02");
  expect(saved).toEqual(expect.arrayContaining([
    expect.objectContaining({ meterId: a.id, value: "101.00" }),
    expect.objectContaining({ meterId: b.id, value: "200.00" }),
  ]));
}, 60_000);

it("saves the last reading for the meter left blank, refuses it once it is out of date, and corrects it in place (C477)", async () => {
  const { db, client } = await makeTestDb();
  state.db = db;
  onTestFinished(() => client.close());
  const [a, b] = await state.db.insert(electricityMeters).values([{ name: "A" }, { name: "B" }]).returning();
  await state.db.insert(electricityReadings).values([
    { meterId: a.id, readingDate: "2026-01-01", value: "100" },
    { meterId: b.id, readingDate: "2026-01-01", value: "200" },
  ]);
  const batch = new FormData();
  batch.set("readingDate", "2026-01-02");
  batch.set(`value:${a.id}`, "00101");
  batch.set(`value:${b.id}`, "");
  batch.set(`last:${b.id}`, "00199");
  expect(await addReadings({ ok: false }, batch)).toMatchObject({ ok: false, error: expect.stringContaining("B:") });
  expect(await state.db.select().from(electricityReadings)).toHaveLength(2);

  batch.set(`last:${b.id}`, "00200");
  const res = await addReadings({ ok: false }, batch);
  const ofDay = async () => (await state.db.select().from(electricityReadings)).filter((r) => r.readingDate === "2026-01-02");
  const filledIn = (await ofDay()).find((r) => r.meterId === b.id)!;
  expect(res).toEqual({ ok: true, id: filledIn.id });
  expect(filledIn.value).toBe("200.00");

  const real = new FormData();
  real.set("id", filledIn.id);
  real.set("readingDate", "2026-01-02");
  real.set(`value:${filledIn.id}`, "00207");
  expect(await updateReadingRow({ ok: false }, real)).toEqual({ ok: true });
  const saved = await ofDay();
  expect(saved).toHaveLength(2);
  expect(saved.find((r) => r.meterId === b.id)?.value).toBe("207.00");
}, 60_000);
