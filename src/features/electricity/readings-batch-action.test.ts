import { expect, it, onTestFinished, vi } from "vitest";
import type { Db } from "@/db/read";
import { electricityMeters, electricityReadings } from "@/db/schema";
import { makeTestDb } from "@/test/pglite";

const state = vi.hoisted(() => ({ db: null as unknown as Db }));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ refresh: () => {} }));
vi.mock("@/lib/auth", () => ({ requireUser: async () => ({}) }));
vi.mock("@/db", () => ({ get db() { return state.db; } }));

const { addReadings } = await import("./actions");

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
