import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/db/read";
import { accessGrants, appSettings, people } from "@/db/schema";
import { makeTestDb } from "@/test/pglite";

/**
 * Each person's Home choice (C196, C200), through the REAL `requireUser`, `requirePage` and `getAuthState`
 * (only Clerk's session and the database handle are faked), and what a shared person is still refused now
 * that they can open Settings. Everything is made up (public repo).
 */
const h = vi.hoisted(() => ({ db: null as unknown as Db, userId: null as string | null, email: "" }));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ refresh: () => {} }));
vi.mock("next/server", () => ({ connection: async () => {}, after: () => {} }));
vi.mock("@/db", () => ({
  get db() {
    return h.db;
  },
}));
vi.mock("@/db/demo", () => ({ demoDb: async () => h.db }));
vi.mock("@clerk/nextjs/server", () => ({
  auth: async () => ({ userId: h.userId, sessionClaims: { email: h.email } }),
  currentUser: async () => {
    if (!h.userId) return null;
    const address = { emailAddress: h.email, verification: { status: "verified" } };
    return { primaryEmailAddress: address, emailAddresses: [address] };
  },
}));

const { setHomeTile } = await import("./actions");
const { getHiddenTiles } = await import("./choices");
const { homeTilesKey } = await import("./store");
const { removePerson } = await import("@/features/people/actions");
const { requirePage } = await import("@/lib/auth");
const { GET } = await import("@/app/(app)/settings/backup/export/[file]/route");

const OWNER = "Owner@Example.com";
const ALICE = "alice@example.com";
const BOB = "bob@example.com";

const signIn = (email: string) => {
  h.userId = `user_${email}`;
  h.email = email;
};
const signOut = () => {
  h.userId = null;
  h.email = "";
};
const addPerson = async (email: string, areas: string[], status: "pending" | "active" = "active") => {
  const [person] = await h.db.insert(people).values({ email, status }).returning();
  if (areas.length) await h.db.insert(accessGrants).values(areas.map((area) => ({ personId: person.id, area, level: "see" as const })));
  return person;
};
const rows = () => h.db.select().from(appSettings);

let close: () => Promise<unknown>;
beforeEach(async () => {
  const made = await makeTestDb();
  h.db = made.db;
  close = () => made.client.close();
  vi.stubEnv("ALLOWED_EMAILS", OWNER.toLowerCase());
  signOut();
});
afterEach(async () => {
  vi.unstubAllEnvs();
  await close();
});

describe("setHomeTile and getHiddenTiles", () => {
  it("hides nothing until someone chooses, then keeps each choice to that person", async () => {
    await addPerson(ALICE, ["bills", "vehicles"]);
    await addPerson(BOB, ["bills"]);
    signIn(ALICE);
    expect(await getHiddenTiles()).toEqual([]);
    expect(await setHomeTile("bills", false)).toEqual({ ok: true });
    expect(await setHomeTile("vehicles", false)).toEqual({ ok: true });
    expect(await getHiddenTiles()).toEqual(["bills", "vehicles"]);
    expect(await setHomeTile("bills", true)).toEqual({ ok: true });
    expect(await getHiddenTiles()).toEqual(["vehicles"]);
    signIn(BOB);
    expect(await getHiddenTiles()).toEqual([]);
  });

  it("lets someone with only electricity bills choose the Bills tile", async () => {
    await addPerson(ALICE, ["electricity_bills"]);
    signIn(ALICE);
    expect(await setHomeTile("bills", false)).toEqual({ ok: true });
  });

  it("refuses cheques, a section not shared and an unknown key", async () => {
    await addPerson(ALICE, ["bills"]);
    signIn(ALICE);
    for (const key of ["cheques", "vehicles", "warranties", "__proto__"]) expect((await setHomeTile(key, false)).ok, key).toBe(false);
    expect(await rows()).toEqual([]);
  });

  it("lets an owner choose Cheques, whatever the case of their address", async () => {
    signIn(OWNER);
    expect(await setHomeTile("cheques", false)).toEqual({ ok: true });
    expect((await rows()).map((r) => r.key)).toEqual([homeTilesKey(OWNER)]);
    expect(await getHiddenTiles()).toEqual(["cheques"]);
  });

  it("stores and reads nothing for someone signed out or waiting", async () => {
    await h.db.insert(appSettings).values({ key: homeTilesKey(ALICE), value: { bills: true } });
    expect((await setHomeTile("bills", true)).ok).toBe(false);
    expect(await getHiddenTiles()).toEqual([]);
    await addPerson(ALICE, ["bills"], "pending");
    signIn(ALICE);
    expect((await setHomeTile("bills", true)).ok).toBe(false);
    expect(await getHiddenTiles()).toEqual([]);
    expect((await rows())[0].value).toEqual({ bills: true });
  });

  it("goes when the person is removed", async () => {
    const person = await addPerson(ALICE, ["bills"]);
    signIn(ALICE);
    await setHomeTile("bills", false);
    signIn(OWNER);
    const fd = new FormData();
    fd.set("id", person.id);
    await removePerson(fd);
    expect(await h.db.select().from(appSettings).where(eq(appSettings.key, homeTilesKey(ALICE)))).toEqual([]);
  });
});

describe("a shared person and the owner's Settings", () => {
  it("is refused the owner check of every other Settings page, and the export", async () => {
    await addPerson(ALICE, ["bills", "vehicles", "electricity_bills", "reminders", "warranties"]);
    signIn(ALICE);
    await expect(requirePage("owner")).rejects.toThrow();
    const res = await GET(new Request("http://localhost/x"), { params: Promise.resolve({ file: "meters" }) });
    expect(res.status).toBe(403);
  });
});
