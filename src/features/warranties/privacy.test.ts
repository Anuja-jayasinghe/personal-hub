import { eq } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/db/read";
import { attachments, warrantyCovers, warrantyItems } from "@/db/schema";
import { accessFromGrants, AREAS, type Access } from "@/features/people/access";
import { makeTestDb } from "@/test/pglite";

/**
 * A private item must not reach anyone but the owners (WARR-003): not by list, page, form, private file
 * or reminder. The other person here holds every section at Edit, the strongest non-owner there is.
 * A real in-memory database; who is asking and the storage service are fakes. Made-up data only.
 */
const h = vi.hoisted(() => ({ db: null as unknown as Db, access: { owner: true } as unknown, signed: [] as string[], cleaned: [] as string[] }));

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/cache", () => ({ refresh: () => {}, unstable_cache: (make: unknown) => make }));
vi.mock("next/navigation", () => ({ redirect: () => {} }));
vi.mock("@/db", () => ({ get db() { return h.db; } }));
vi.mock("@/db/read", () => ({ readDb: async () => h.db }));
vi.mock("@/lib/auth", () => ({
  requireUser: async () => ({ access: h.access }),
  getAuthState: async () => ({ status: "ok", access: h.access }),
}));
vi.mock("@/features/shared/cleanup", () => ({ deleteSharedDataOf: async (_type: string, id: string) => void h.cleaned.push(id) }));
vi.mock("@/lib/storage", () => ({
  MAX_ATTACHMENT_BYTES: 10 * 1024 * 1024,
  storageClient: () => ({
    storage: { from: () => ({ createSignedUrl: async (path: string) => (h.signed.push(path), { data: { signedUrl: "https://storage.example/signed" }, error: null }) }) },
  }),
}));

const { canSeeWarranty, getWarranty, listWarranties } = await import("./queries");
const actions = await import("./actions");
const { GET } = await import("@/app/files/[id]/route");

const owner: Access = { owner: true };
const other: Access = accessFromGrants(AREAS.map((a) => ({ area: a.key, level: "edit" })));
const reader: Access = accessFromGrants([{ area: "warranties", level: "see" }]);
const none: Access = accessFromGrants([]);

const SECRET = "11111111-1111-4111-8111-111111111111";
const SHARED = "22222222-2222-4222-8222-222222222222";
const FILE = "55555555-5555-4555-8555-555555555555";

const form = (fields: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
};
const open = (id: string) => GET(new Request(`http://localhost/files/${id}`), { params: Promise.resolve({ id }) } as never);
const secretRow = async () => (await h.db.select().from(warrantyItems).where(eq(warrantyItems.id, SECRET)))[0];

beforeAll(async () => {
  ({ db: h.db } = await makeTestDb());
  await h.db.insert(warrantyItems).values([
    { id: SECRET, name: "TEST safe", visibility: "private" },
    { id: SHARED, name: "TEST kettle", visibility: "shared" },
  ]);
  await h.db.insert(warrantyCovers).values({ itemId: SECRET, label: "Whole item", endsOn: "2027-01-01" });
  await h.db.insert(attachments).values({ id: FILE, ownerType: "warranty", ownerId: SECRET, storagePath: `warranty/${SECRET}/x.jpg`, fileName: "x.jpg", mimeType: "image/jpeg", sizeBytes: 1 });
}, 60_000);

beforeEach(() => {
  h.access = other;
  h.signed = [];
});

describe("reading", () => {
  it("lists private items for owners only, and nothing without the section", async () => {
    expect((await listWarranties(owner)).map((i) => i.id).sort()).toEqual([SECRET, SHARED]);
    expect((await listWarranties(other)).map((i) => i.id)).toEqual([SHARED]);
    expect((await listWarranties(reader)).map((i) => i.id)).toEqual([SHARED]);
    expect(await listWarranties(none)).toEqual([]);
  });
  it("answers a private item's address as if it were not there", async () => {
    expect(await getWarranty(SECRET, other)).toBeNull();
    expect(await getWarranty(SECRET, owner)).toMatchObject({ name: "TEST safe" });
    expect(await canSeeWarranty(SECRET, reader)).toBe(false);
    expect(await canSeeWarranty(SHARED, none)).toBe(false);
  });
});

describe("GET /files/<id> for a private item's receipt", () => {
  it("never signs a link for someone else", async () => {
    expect((await open(FILE)).status).toBe(404);
    expect(h.signed).toEqual([]);
  });
  it("opens the original for an owner, not a cached resized copy", async () => {
    h.access = owner;
    const res = await open(FILE);
    expect(res.status).toBe(302);
    expect(res.headers.get("cache-control")).toBe("no-store");
  });
});

describe("actions by someone else on a private item", () => {
  it("cannot change or delete the item, by any id", async () => {
    expect(await actions.updateWarranty({ ok: false }, form({ id: SECRET, name: "changed", visibility: "shared" }))).toEqual({ ok: false, error: "That item could not be found." });
    await expect(actions.deleteWarranty(form({ id: SECRET }))).rejects.toThrow("could not be found");
    expect(h.cleaned).toEqual([]);
    expect(await secretRow()).toMatchObject({ name: "TEST safe", visibility: "private" });
  });

  it("cannot make anything private: what they add is shared, and visibility stays as it was", async () => {
    const created = await actions.createWarranty({ ok: false }, form({ name: "TEST iron", visibility: "private", months: "12", purchasedOn: "2026-12-01" }));
    expect(created.ok).toBe(true);
    expect(await getWarranty(created.id!, other)).toMatchObject({ visibility: "shared", covers: [{ endsOn: "2027-12-01" }] });
    await actions.updateWarranty({ ok: false }, form({ id: SHARED, name: "TEST kettle", visibility: "private" }));
    expect(await canSeeWarranty(SHARED, other)).toBe(true);
  });

  it("lets an owner do it", async () => {
    h.access = owner;
    expect(await actions.updateWarranty({ ok: false }, form({ id: SHARED, name: "TEST kettle", visibility: "private" }))).toEqual({ ok: true });
    expect(await canSeeWarranty(SHARED, other)).toBe(false);
  });

  it("keeps the details the form no longer shows, and the cover's own words", async () => {
    h.access = owner;
    const id = "66666666-6666-4666-8666-666666666666";
    await h.db.insert(warrantyItems).values({ id, name: "TEST pump", brand: "TEST brand", price: "100.00", notes: "TEST note", room: "TEST room", purchasedOn: "2026-01-01" });
    await h.db.insert(warrantyCovers).values({ itemId: id, label: "Motor", provider: "TEST maker", startsOn: "2026-01-01", months: 12, endsOn: "2027-01-01", conditions: "TEST terms" });
    await actions.updateWarranty({ ok: false }, form({ id, name: "TEST pump 2", kind: "pump", purchasedOn: "2026-01-01", months: "24" }));
    expect(await getWarranty(id, owner)).toMatchObject({
      name: "TEST pump 2",
      kind: "pump",
      brand: "TEST brand",
      price: "100.00",
      notes: "TEST note",
      room: "TEST room",
      covers: [{ label: "Motor", provider: "TEST maker", conditions: "TEST terms", months: 24, endsOn: "2028-01-01" }],
    });
    await actions.updateWarranty({ ok: false }, form({ id, name: "TEST pump 2", mode: "end", endsOn: "2028-01-01" }));
    expect(await getWarranty(id, owner)).toMatchObject({ purchasedOn: "2026-01-01", covers: [{ months: 24, endsOn: "2028-01-01" }] });
    // The same end date counted from the purchase again: the length is kept.
    await actions.updateWarranty({ ok: false }, form({ id, name: "TEST pump 2", mode: "end", endsOn: "2027-01-01" }));
    await actions.updateWarranty({ ok: false }, form({ id, name: "TEST pump 2", purchasedOn: "2026-01-01", months: "12" }));
    expect(await getWarranty(id, owner)).toMatchObject({ covers: [{ months: 12, endsOn: "2027-01-01" }] });
    expect(await actions.updateWarranty({ ok: false }, form({ id, name: "TEST pump 2", mode: "end", endsOn: "2025-12-31" }))).toEqual({ ok: false, error: "The end date is before the day you bought it." });
  });
});
