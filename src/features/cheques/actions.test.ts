import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/db/read";
import { attachments, cheques } from "@/db/schema";
import { makeTestDb } from "@/test/pglite";

/**
 * The cheque actions (issue #178, C158) on a real in-memory database: only the owner may call any of them,
 * the status moves follow the rules, a deposit records its day, and deleting a cheque cleans up its photos.
 * The access check and the clock are fakes; everything is made up (public repo).
 */
const h = vi.hoisted(() => ({
  db: null as unknown as Db,
  today: "2026-11-24",
  owner: true,
  needs: [] as unknown[],
  cleaned: [] as [string, string][],
  logged: [] as string[],
  signed: [] as unknown[],
  verified: [] as unknown[],
  discarded: [] as string[],
  failPhotoInsert: false,
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ refresh: () => {} }));
vi.mock("@/db", () => ({
  get db() {
    return h.db;
  },
}));
vi.mock("@/lib/auth", async () => {
  const { ValidationError } = await import("@/features/shared/validation");
  return {
    requireUser: async (need: unknown) => {
      h.needs.push(need);
      if (!h.owner) throw new ValidationError("You do not have access to do that. Ask the owner if you need it.");
      return {};
    },
  };
});
vi.mock("@/features/shared/cleanup", () => ({
  deleteSharedDataOf: async (type: string, id: string) => void h.cleaned.push([type, id]),
}));
vi.mock("@/features/shared/files", () => ({
  signUpload: async (owner: { ownerId: string }, file: unknown) => {
    h.signed.push({ owner, file });
    return { path: `cheque/${owner.ownerId}/11111111-1111-4111-8111-111111111111-front.png`, signedUrl: "https://storage.test/upload" };
  },
  verifyUpload: async (owner: unknown, path: string) => {
    h.verified.push({ owner, path });
    return { size: 2000, mimeType: "image/png" };
  },
  insertAttachment: async (writer: Pick<Db, "insert">, owner: { ownerType: string; ownerId: string }, uploaded: { path: string; fileName: string }, stored: { size: number; mimeType: string }) => {
    if (h.failPhotoInsert) throw new Error("photo row failed");
    return writer.insert(attachments).values({ ownerType: owner.ownerType, ownerId: owner.ownerId, bucket: "attachments", storagePath: uploaded.path, fileName: uploaded.fileName, mimeType: stored.mimeType, sizeBytes: stored.size }).returning();
  },
  discardUpload: async (path: string) => void h.discarded.push(path),
}));
vi.mock("@/lib/format", async (original) => ({ ...(await original<typeof import("@/lib/format")>()), todayInAppTz: () => h.today }));

const { createCheque, prepareChequeSide, removeChequePhoto, saveChequePhoto, undoChequeMove, updateCheque, writeAndDepositCheque, setChequeStatus, deleteCheque } = await import("./actions");

const form = (fields: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
};
const made = { fromParty: "Made-Up Traders", amount: "25000.50", chequeDate: "2026-12-10", bank: "Test Bank", note: "a note" };
const rows = () => h.db.select().from(cheques);
const byId = async (id: string) => (await h.db.select().from(cheques).where(eq(cheques.id, id)))[0];
async function add(over: Partial<typeof cheques.$inferInsert> = {}) {
  const [row] = await h.db.insert(cheques).values({ fromParty: "Made-Up Traders", amount: "100.00", chequeDate: "2026-11-01", ...over, completedOn: over.status === "cleared" || over.status === "settled" ? (over.completedOn ?? "2026-11-24") : null }).returning();
  return row;
}
const move = (id: string, status: string, depositedOn?: string, settlementNote?: string) => setChequeStatus({ ok: false }, form({ id, status, ...(depositedOn ? { depositedOn } : {}), ...(settlementNote ? { settlementNote } : {}) }));

beforeEach(async () => {
  ({ db: h.db } = await makeTestDb());
  h.today = "2026-11-24";
  h.owner = true;
  h.needs = [];
  h.cleaned = [];
  h.logged = [];
  h.signed = [];
  h.verified = [];
  h.discarded = [];
  h.failPhotoInsert = false;
}, 60_000);

describe("every cheque action is for the owner alone", () => {
  it("asks for the owner (never a section) and refuses anyone else, changing nothing", async () => {
    const row = await add();
    h.owner = false;
    expect(await createCheque({ ok: false }, form(made))).toMatchObject({ ok: false, error: expect.stringContaining("do not have access") });
    expect(await updateCheque({ ok: false }, form({ ...made, id: row.id, fromParty: "Someone Else" }))).toMatchObject({ ok: false });
    expect(await writeAndDepositCheque({ ok: false }, form({ id: row.id, amount: "100", chequeDate: "2026-11-20" }))).toMatchObject({ ok: false });
    expect(await move(row.id, "cancelled")).toMatchObject({ ok: false });
    await expect(deleteCheque(form({ id: row.id }))).rejects.toThrow("do not have access");
    expect(h.needs).toEqual(["owner", "owner", "owner", "owner", "owner"]);
    expect(h.cleaned).toEqual([]);
    const all = await rows();
    expect(all).toHaveLength(1);
    expect(all[0]).toMatchObject({ fromParty: "Made-Up Traders", status: "waiting" });
  });
});

describe("createCheque and updateCheque", () => {
  it("prepares a private photo upload only for the owner and a saved cheque", async () => {
    const { id } = await add();
    const file = { fileName: "front.png", mimeType: "image/png", size: 2000 };
    expect((await prepareChequeSide({ id: crypto.randomUUID(), file })).ok).toBe(false);
    h.owner = false;
    expect((await prepareChequeSide({ id, file })).ok).toBe(false);
    expect(h.signed).toHaveLength(0);
  });

  it("saves a valid cheque as waiting", async () => {
    expect(await createCheque({ ok: false }, form(made))).toMatchObject({ ok: true });
    expect(await rows()).toMatchObject([{ fromParty: "Made-Up Traders", amount: "25000.50", chequeDate: "2026-12-10", bank: "Test Bank", status: "waiting", depositedOn: null }]);
  });

  it("saves a signed blank cheque without an amount or written date", async () => {
    expect(await createCheque({ ok: false }, form({ kind: "blank", bank: "Test Bank", note: "Insurance security" }))).toMatchObject({ ok: true });
    const [row] = await rows();
    expect(row).toMatchObject({ kind: "blank", amount: null, chequeDate: null, status: "waiting" });
    expect((await move(row.id, "deposited")).ok).toBe(false);
  });

  it("validates every input and saves nothing when one is wrong", async () => {
    for (const bad of [{ amount: "0" }, { amount: "x" }, { chequeDate: "2062-01-01" }, { chequeDate: "nonsense" }, { note: "4111 1111 1111 1111" }]) {
      const r = await createCheque({ ok: false }, form({ ...made, ...bad }));
      expect(r.ok).toBe(false);
    }
    expect(await rows()).toEqual([]);
  });

  it("edits the fields but never the status or the deposit date", async () => {
    const row = await add({ status: "deposited", depositedOn: "2026-11-20" });
    expect(await updateCheque({ ok: false }, form({ ...made, id: row.id, chequeDate: "2026-11-01", status: "cleared", depositedOn: "2020-01-01", fromParty: "Renamed" }))).toMatchObject({ ok: true });
    expect(await byId(row.id)).toMatchObject({ fromParty: "Renamed", status: "deposited", depositedOn: "2026-11-20" });
  });

  it("lets an old cheque be edited without questioning its unchanged date", async () => {
    const row = await add({ chequeDate: "2025-01-10", status: "cleared", depositedOn: "2025-01-12" });
    expect(await updateCheque({ ok: false }, form({ ...made, id: row.id, chequeDate: "2025-01-10", note: "fixed" }))).toMatchObject({ ok: true });
    expect((await byId(row.id)).note).toBe("fixed");
  });

  it("refuses an edit that moves the written date after an actual deposit", async () => {
    const row = await add({ status: "deposited", depositedOn: "2026-11-20" });
    expect(await updateCheque({ ok: false }, form({ ...made, id: row.id, chequeDate: "2026-11-21" }))).toEqual({ ok: false, error: "The cheque date cannot be after its recorded deposit date." });
    expect(await updateCheque({ ok: false }, form({ ...made, id: row.id, chequeDate: "2026-05-19" }))).toMatchObject({ ok: true });
    expect((await byId(row.id)).chequeDate).toBe("2026-05-19");
  });

  it("refuses a cheque that is not there", async () => {
    expect(await updateCheque({ ok: false }, form({ ...made, id: "99999999-9999-4999-8999-999999999999" }))).toEqual({ ok: false, error: "That cheque could not be found." });
    expect(await updateCheque({ ok: false }, form({ ...made, id: "not-an-id" }))).toEqual({ ok: false, error: "That item could not be found." });
  });
});

describe("setChequeStatus", () => {
  it("records a held blank cheque returned to its issuer, or damaged/lost, and allows correction", async () => {
    const blank = await add({ kind: "blank", amount: null, chequeDate: null, depositedOn: null });
    expect(await move(blank.id, "returned_to_issuer")).toMatchObject({ ok: true });
    expect(await byId(blank.id)).toMatchObject({ kind: "blank", status: "returned_to_issuer", depositedOn: null });
    expect((await updateCheque({ ok: false }, form({ id: blank.id, kind: "regular", amount: "50", chequeDate: "2026-11-20" }))).ok).toBe(false);
    expect(await move(blank.id, "waiting")).toMatchObject({ ok: true });
    expect(await setChequeStatus({ ok: false }, form({ id: blank.id, status: "discarded", discardReason: "lost" }))).toMatchObject({ ok: true });
    const closed = await byId(blank.id);
    expect(closed).toMatchObject({ kind: "blank", status: "discarded", depositedOn: null });
    expect(closed.statusHistory.at(-1)).toMatchObject({ from: "waiting", to: "discarded", discardReason: "lost" });
  });

  it("keeps blank-only outcomes off ordinary cheques", async () => {
    const regular = await add();
    expect((await move(regular.id, "returned_to_issuer")).ok).toBe(false);
    expect((await setChequeStatus({ ok: false }, form({ id: regular.id, status: "discarded", discardReason: "damaged" }))).ok).toBe(false);
    const blank = await add({ kind: "blank", amount: null, chequeDate: null });
    expect((await move(blank.id, "cancelled")).ok).toBe(false);
    expect((await move(blank.id, "deposited")).ok).toBe(false);
    expect((await setChequeStatus({ ok: false }, form({ id: blank.id, status: "discarded" }))).ok).toBe(false);
  });

  it("keeps returned cheques unresolved until settlement and preserves correction history", async () => {
    const row = await add();
    expect(await move(row.id, "deposited", "2026-11-20")).toMatchObject({ ok: true });
    expect(await move(row.id, "unrealised")).toMatchObject({ ok: true });
    expect(await move(row.id, "settled", undefined, "Paid by transfer")).toMatchObject({ ok: true });
    expect(await byId(row.id)).toMatchObject({ status: "settled", completedOn: "2026-11-24" });
    expect(await move(row.id, "waiting")).toMatchObject({ ok: true });
    const corrected = await byId(row.id);
    expect(corrected).toMatchObject({ status: "waiting", depositedOn: null, completedOn: null });
    expect(corrected.settlementNote).toBeNull();
    expect(corrected.statusHistory[2].settlementNote).toBe("Paid by transfer");
    expect(corrected.statusHistory.map((event) => [event.from, event.to, event.depositedOn])).toEqual([
      ["waiting", "deposited", "2026-11-20"],
      ["deposited", "unrealised", "2026-11-20"],
      ["unrealised", "settled", "2026-11-20"],
      ["settled", "waiting", null],
    ]);
  });
  it("waiting to deposited records the day, today when none is given", async () => {
    const a = await add({ chequeDate: "2026-11-01" });
    const b = await add({ chequeDate: "2026-11-01" });
    expect(await move(a.id, "deposited")).toMatchObject({ ok: true });
    expect(await move(b.id, "deposited", "2026-11-20")).toMatchObject({ ok: true });
    expect(await byId(a.id)).toMatchObject({ status: "deposited", depositedOn: "2026-11-24" });
    expect(await byId(b.id)).toMatchObject({ status: "deposited", depositedOn: "2026-11-20" });
  });

  it("refuses a deposit date in the future", async () => {
    const a = await add();
    expect(await move(a.id, "deposited", "2026-11-25")).toEqual({ ok: false, error: "The deposit date cannot be in the future." });
    expect((await byId(a.id)).status).toBe("waiting");
  });

  it("deposited to realised keeps the deposit date; returned stays unresolved", async () => {
    const a = await add({ chequeDate: "2026-11-01" });
    await move(a.id, "deposited", "2026-11-20");
    expect(await move(a.id, "cleared")).toMatchObject({ ok: true });
    expect(await byId(a.id)).toMatchObject({ status: "cleared", depositedOn: "2026-11-20", completedOn: "2026-11-24" });
    const w = await add();
    expect((await move(w.id, "bounced")).ok).toBe(false);
    await move(w.id, "deposited");
    expect(await move(w.id, "bounced")).toMatchObject({ ok: true });
    expect((await byId(w.id)).status).toBe("bounced");
    const d = await add({ chequeDate: "2026-11-01" });
    await move(d.id, "deposited");
    expect(await move(d.id, "cancelled")).toMatchObject({ ok: true });
    expect(await byId(d.id)).toMatchObject({ status: "cancelled", depositedOn: "2026-11-24" });
  });

  it("refuses a move the rules do not allow, and changes nothing", async () => {
    const a = await add();
    expect((await move(a.id, "cleared")).ok).toBe(false); // waiting cannot clear
    expect((await move(a.id, "waiting")).ok).toBe(false); // nor move to itself
    expect((await move(a.id, "paid")).ok).toBe(false);
    expect(await byId(a.id)).toMatchObject({ status: "waiting", depositedOn: null });
    const done = await add({ status: "cleared", depositedOn: "2026-11-01" });
    expect((await move(done.id, "bounced")).ok).toBe(false);
    expect((await move(done.id, "deposited")).ok).toBe(false);
  });

  it("puts a finished or deposited cheque back to waiting and forgets the deposit date (a corrected mistake)", async () => {
    const a = await add({ status: "cleared", depositedOn: "2026-11-01" });
    expect(await move(a.id, "waiting")).toMatchObject({ ok: true });
    expect(await byId(a.id)).toMatchObject({ status: "waiting", depositedOn: null });
    const b = await add({ status: "cancelled" });
    expect(await move(b.id, "waiting")).toMatchObject({ ok: true });
    const c = await add({ status: "deposited", depositedOn: "2026-11-02" });
    expect(await move(c.id, "waiting")).toMatchObject({ ok: true });
    expect(await byId(c.id)).toMatchObject({ status: "waiting", depositedOn: null });
  });

  it("two taps at once cannot both win: the second finds the status already changed", async () => {
    const a = await add({ chequeDate: "2026-11-01" });
    const results = await Promise.all([move(a.id, "deposited"), move(a.id, "cancelled")]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect((await rows()).length).toBe(1);
  });

  it("refuses a cheque that is not there", async () => {
    expect(await move("99999999-9999-4999-8999-999999999999", "deposited")).toEqual({ ok: false, error: "That cheque could not be found." });
  });
});

describe("writeAndDepositCheque", () => {
  it("fills in and deposits the same blank cheque, retaining its identity and history", async () => {
    const blank = await add({ kind: "blank", amount: null, chequeDate: null, bank: "Test Bank" });
    await h.db.insert(attachments).values({ ownerType: "cheque", ownerId: blank.id, bucket: "attachments", storagePath: `cheque/${blank.id}/11111111-1111-4111-8111-111111111111-front.png`, fileName: "cheque_undated_1.png", mimeType: "image/png", sizeBytes: 2000 });
    const result = await writeAndDepositCheque({ ok: false }, form({ id: blank.id, amount: "1250.50", chequeDate: "2026-11-20", depositedOn: "2026-11-24" }));
    expect(result).toMatchObject({ ok: true });
    const saved = await byId(blank.id);
    expect(saved).toMatchObject({ id: blank.id, kind: "regular", amount: "1250.50", chequeDate: "2026-11-20", depositedOn: "2026-11-24", status: "deposited", bank: "Test Bank" });
    expect(saved.statusHistory.at(-1)).toMatchObject({ from: "waiting", to: "deposited", kindFrom: "blank", kindTo: "regular", depositedOn: "2026-11-24" });
    expect(await h.db.select().from(attachments)).toMatchObject([{ ownerId: blank.id, fileName: "cheque_undated_1.png" }]);
  });

  it("requires the written amount and date and an actual deposit no earlier than the cheque date", async () => {
    const blank = await add({ kind: "blank", amount: null, chequeDate: null });
    for (const fields of [
      { amount: "", chequeDate: "2026-11-20", depositedOn: "2026-11-24" },
      { amount: "100", chequeDate: "", depositedOn: "2026-11-24" },
      { amount: "100", chequeDate: "2026-11-24", depositedOn: "2026-11-20" },
      { amount: "100", chequeDate: "2026-11-24", depositedOn: "2026-11-25" },
    ]) expect((await writeAndDepositCheque({ ok: false }, form({ id: blank.id, ...fields }))).ok).toBe(false);
    expect(await byId(blank.id)).toMatchObject({ kind: "blank", status: "waiting", amount: null, chequeDate: null });
  });

  it("refuses to write a blank cheque that was returned to its issuer", async () => {
    const blank = await add({ kind: "blank", amount: null, chequeDate: null });
    await move(blank.id, "returned_to_issuer");
    expect((await writeAndDepositCheque({ ok: false }, form({ id: blank.id, amount: "100", chequeDate: "2026-11-20", depositedOn: "2026-11-24" }))).ok).toBe(false);
    expect(await byId(blank.id)).toMatchObject({ kind: "blank", status: "returned_to_issuer" });
  });
});

describe("deleteCheque", () => {
  it("removes the cheque after cleaning up its photos (and tasks and notes) in storage", async () => {
    const a = await add();
    const b = await add();
    await deleteCheque(form({ id: a.id }));
    expect(h.cleaned).toEqual([["cheque", a.id], ["cheque_return", a.id]]);
    expect((await rows()).map((r) => r.id)).toEqual([b.id]);
  });

  it("refuses a bad id before touching anything", async () => {
    await expect(deleteCheque(form({ id: "nope" }))).rejects.toThrow("could not be found");
    expect(h.cleaned).toEqual([]);
  });
});

describe("what the actions log", () => {
  it("never logs a cheque's name, amount or number when something unexpected fails", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation((...args) => void h.logged.push(args.map(String).join(" ")));
    h.db = { select: () => { throw Object.assign(new Error('insert into "cheques" values (Made-Up Traders, 25000.50)'), { code: "08006" }); } } as unknown as Db;
    const r = await updateCheque({ ok: false }, form({ ...made, id: "11111111-1111-4111-8111-111111111111" }));
    spy.mockRestore();
    expect(r).toEqual({ ok: false, error: "Something went wrong. Please try again." });
    expect(h.logged.join("\n")).toMatch(/Cheque action failed: Error \(08006\)/);
    expect(h.logged.join("\n")).not.toMatch(/Made-Up|25000/);
  });
});

describe("undoChequeMove", () => {
  const undo = (id: string) => undoChequeMove(form({ id }));

  it("takes back two moves in a row and keeps every entry", async () => {
    const { id } = await add();
    await move(id, "deposited", "2026-11-20");
    await setChequeStatus({ ok: false }, form({ id, status: "cleared", completedOn: "2026-11-23" }));
    expect(await undo(id)).toMatchObject({ ok: true });
    expect(await byId(id)).toMatchObject({ status: "deposited", depositedOn: "2026-11-20", completedOn: null });
    expect(await undo(id)).toMatchObject({ ok: true });
    const row = await byId(id);
    expect(row).toMatchObject({ status: "waiting", depositedOn: null });
    expect(row.statusHistory.map((e) => [e.to, e.undo ?? false])).toEqual([["deposited", false], ["cleared", false], ["deposited", true], ["waiting", true]]);
    expect((await undo(id)).ok).toBe(false);
  });

  it.each(["bounced", "cancelled"] as const)("puts a %s cheque back where it was", async (to) => {
    const { id } = await add();
    await move(id, "deposited", "2026-11-20");
    await move(id, to);
    expect(await undo(id)).toMatchObject({ ok: true });
    expect(await byId(id)).toMatchObject({ status: "deposited", depositedOn: "2026-11-20" });
  });

  it("takes back a settlement, and a move back to waiting", async () => {
    const { id } = await add();
    await move(id, "deposited", "2026-11-20");
    await move(id, "bounced");
    await move(id, "settled", undefined, "Paid in cash");
    expect(await undo(id)).toMatchObject({ ok: true });
    expect(await byId(id)).toMatchObject({ status: "bounced", completedOn: null, settlementNote: null });
    await move(id, "waiting");
    expect(await undo(id)).toMatchObject({ ok: true });
    expect(await byId(id)).toMatchObject({ status: "bounced", depositedOn: "2026-11-20" });
  });

  it("makes a written and deposited blank cheque blank again", async () => {
    const { id } = await add({ kind: "blank", amount: null, chequeDate: null });
    await writeAndDepositCheque({ ok: false }, form({ id, amount: "500", chequeDate: "2026-11-20", depositedOn: "2026-11-21" }));
    expect(await undo(id)).toMatchObject({ ok: true });
    expect(await byId(id)).toMatchObject({ kind: "blank", status: "waiting", amount: null, chequeDate: null, depositedOn: null });
  });

  it("is the owner's alone", async () => {
    const { id } = await add();
    await move(id, "cancelled");
    h.owner = false;
    expect((await undo(id)).ok).toBe(false);
    expect((await byId(id)).status).toBe("cancelled");
  });
});

describe("cheque photos", () => {
  const files = () => h.db.select().from(attachments);
  const pathFor = (id: string, n: number) => `cheque/${id}/11111111-1111-4111-8111-11111111111${n}-photo.png`;

  it("replaces one side while both are full, and only then removes the old file", async () => {
    const { id } = await add();
    await saveChequePhoto({ id, side: 1, path: pathFor(id, 1) });
    await saveChequePhoto({ id, side: 2, path: pathFor(id, 2) });
    expect((await prepareChequeSide({ id, file: { fileName: "a.png", mimeType: "image/png", size: 2000 } })).ok).toBe(true);
    expect(await saveChequePhoto({ id, side: 1, path: pathFor(id, 3) })).toMatchObject({ ok: true });
    expect((await files()).map((f) => [f.fileName, f.storagePath]).sort()).toEqual([["cheque_2026-11-01_1.png", pathFor(id, 3)], ["cheque_2026-11-01_2.png", pathFor(id, 2)]]);
    expect(h.discarded).toEqual([pathFor(id, 1)]);
  });

  it("keeps the old photo when the new one cannot be saved", async () => {
    const { id } = await add();
    await saveChequePhoto({ id, side: 1, path: pathFor(id, 1) });
    h.failPhotoInsert = true;
    expect((await saveChequePhoto({ id, side: 1, path: pathFor(id, 2) })).ok).toBe(false);
    expect((await files()).map((f) => f.storagePath)).toEqual([pathFor(id, 1)]);
    expect(h.discarded).toEqual([pathFor(id, 2)]);
  });

  it("keeps the sides apart when two old names end alike", async () => {
    const { id } = await add();
    const old = (n: number, fileName: string) => ({ ownerType: "cheque", ownerId: id, bucket: "attachments", storagePath: pathFor(id, n), fileName, mimeType: "image/png", sizeBytes: 1, createdAt: new Date(2026, 0, n) });
    await h.db.insert(attachments).values([old(1, "cheque_undated_1.png"), old(2, "cheque_2026-11-01_1.png")]);
    expect(await saveChequePhoto({ id, side: 1, path: pathFor(id, 3) })).toEqual({ ok: true });
    expect((await files()).map((f) => [f.fileName, f.storagePath]).sort()).toEqual([["cheque_2026-11-01_1.png", pathFor(id, 3)], ["cheque_2026-11-01_2.png", pathFor(id, 2)]]);
  });

  it("leaves the back as the back when the front is removed", async () => {
    const { id } = await add();
    const old = (n: number, fileName: string) => ({ ownerType: "cheque", ownerId: id, bucket: "attachments", storagePath: pathFor(id, n), fileName, mimeType: "image/png", sizeBytes: 1, createdAt: new Date(2026, 0, n) });
    const [front] = await h.db.insert(attachments).values([old(1, "cheque_undated_1.png"), old(2, "cheque_2026-11-01_1.png")]).returning();
    await removeChequePhoto(form({ id: front.id }));
    expect((await files()).map((f) => f.fileName)).toEqual(["cheque_2026-11-01_2.png"]);
    expect(h.discarded).toEqual([pathFor(id, 1)]);
  });

  it("refuses another cheque's folder and a path already saved", async () => {
    const { id } = await add();
    expect((await saveChequePhoto({ id, side: 1, path: pathFor(crypto.randomUUID(), 1) })).ok).toBe(false);
    await saveChequePhoto({ id, side: 1, path: pathFor(id, 1) });
    expect((await saveChequePhoto({ id, side: 2, path: pathFor(id, 1) })).ok).toBe(false);
    expect(h.discarded).toEqual([]);
  });
});
