import { existsSync, readFileSync } from "node:fs";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/db/read";
import { appSettings, people } from "@/db/schema";
import { makeTestDb } from "@/test/pglite";
import { avatarKey } from "./avatar-store";
import { ADMIN_AVATAR, AVATAR_KEYS, firstAvatar, mayUse } from "./avatars";

/** Everyone's character (C466), through the REAL sign-in check (only Clerk's session and the database are faked). */
const h = vi.hoisted(() => ({ db: null as unknown as Db, email: "", later: [] as (() => unknown)[] }));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ refresh: () => {} }));
vi.mock("next/server", () => ({ connection: async () => {}, after: (work: () => unknown) => h.later.push(work) }));
vi.mock("@/db", () => ({
  get db() {
    return h.db;
  },
}));
vi.mock("@/db/demo", () => ({ demoDb: async () => h.db }));
vi.mock("@clerk/nextjs/server", () => ({
  auth: async () => ({ userId: h.email ? `user_${h.email}` : null, sessionClaims: { email: h.email } }),
  currentUser: async () => {
    if (!h.email) return null;
    const address = { emailAddress: h.email, verification: { status: "verified" } };
    return { primaryEmailAddress: address, emailAddresses: [address] };
  },
}));

const { getAvatar } = await import("./avatar");
const { setAvatar } = await import("./avatar-actions");
const { removePerson } = await import("./actions");

const OWNER = "Owner@Example.com";
const ALICE = "alice@example.com";
const BOB = "bob@example.com";
const saved = async (email: string) => (await h.db.select().from(appSettings).where(eq(appSettings.key, avatarKey(email))))[0]?.value;
const addPerson = async (email: string, status: "active" | "pending" | "blocked" = "active") => (await h.db.insert(people).values({ email, status, lastSeenAt: new Date() }).returning())[0];
/** One visit, with what runs after the page is sent. */
const visit = async (email: string) => {
  h.email = email;
  const got = await getAvatar();
  for (const work of h.later.splice(0)) await work();
  return got;
};

let close: () => Promise<unknown>;
beforeEach(async () => {
  const made = await makeTestDb();
  h.db = made.db;
  h.later = [];
  h.email = "";
  close = () => made.client.close();
  vi.stubEnv("ALLOWED_EMAILS", OWNER.toLowerCase());
});
afterEach(async () => {
  vi.unstubAllEnvs();
  await close();
});

describe("the characters", () => {
  it("has a drawing for each, with nothing loaded from elsewhere", () => {
    for (const key of [...AVATAR_KEYS, ADMIN_AVATAR]) {
      const file = `src/components/avatars/faces/${key}.svg`;
      expect(existsSync(file), file).toBe(true);
      expect(readFileSync(file, "utf8").replace("http://www.w3.org/2000/svg", ""), file).not.toMatch(/https?:|<script|<image/);
    }
  });

  it("gives a different one to each of the first twelve people, whoever they are, and never the admin's", () => {
    const taken: string[] = [];
    for (let i = 0; i < 12; i++) taken.push(firstAvatar(`person${i}@example.com`, taken, false));
    expect(new Set(taken).size).toBe(12);
    expect(taken).not.toContain(ADMIN_AVATAR);
    expect(AVATAR_KEYS).toContain(firstAvatar("thirteen@example.com", taken, false));
  });

  it("spreads people about when nobody has one yet", () => {
    const drawn = new Set(Array.from({ length: 60 }, (_, i) => firstAvatar(`someone.${i}@example.com`, [], false)));
    expect(drawn.size).toBeGreaterThan(8);
  });

  it("refuses anything that is not one of ours", () => {
    for (const key of ["", "toString", "__proto__", "https://example.com/a.png", null, 3, ["car"]]) expect(mayUse(key, true), String(key)).toBe(false);
    expect(mayUse(ADMIN_AVATAR, false)).toBe(false);
    expect(mayUse(ADMIN_AVATAR, true)).toBe(true);
  });
});

describe("each person's character", () => {
  it("is given on the first visit and then kept", async () => {
    await addPerson(ALICE);
    const first = await visit(ALICE);
    expect(AVATAR_KEYS).toContain(first);
    expect(await saved(ALICE)).toBe(first);
    expect(await visit(ALICE)).toBe(first);
  });

  it("starts the owner with the admin's own, and changes when they pick another", async () => {
    expect(await visit(OWNER)).toBe(ADMIN_AVATAR);
    expect(await setAvatar("car")).toEqual({ ok: true });
    expect(await visit(OWNER)).toBe("car");
    expect(await setAvatar(ADMIN_AVATAR)).toEqual({ ok: true });
    expect(await saved(OWNER)).toBe(ADMIN_AVATAR);
  });

  it("refuses the admin's own to a shared person, and changes nobody else's", async () => {
    await addPerson(ALICE);
    await addPerson(BOB);
    const bobs = await visit(BOB);
    const alices = await visit(ALICE);
    expect(alices).not.toBe(bobs);
    expect((await setAvatar(ADMIN_AVATAR)).ok).toBe(false);
    expect(await saved(ALICE)).toBe(alices);
    expect(await setAvatar("helmet")).toEqual({ ok: true });
    expect(await saved(ALICE)).toBe("helmet");
    expect(await saved(BOB)).toBe(bobs);
  });

  it("does not show the admin's own to someone who is no longer an owner", async () => {
    await addPerson(ALICE);
    await h.db.insert(appSettings).values({ key: avatarKey(ALICE), value: ADMIN_AVATAR });
    expect(AVATAR_KEYS).toContain(await visit(ALICE));
  });

  it("saves nothing for someone waiting, blocked or signed out", async () => {
    await addPerson(ALICE, "pending");
    await addPerson(BOB, "blocked");
    expect(AVATAR_KEYS).toContain(await visit(ALICE));
    expect((await setAvatar("car")).ok).toBe(false);
    expect(await visit(BOB)).toBeNull();
    expect((await setAvatar("car")).ok).toBe(false);
    expect(await visit("")).toBeNull();
    expect((await setAvatar("car")).ok).toBe(false);
    expect(await h.db.select().from(appSettings)).toEqual([]);
  });

  it("goes when the person is removed", async () => {
    const { id } = await addPerson(ALICE);
    await visit(ALICE);
    h.email = OWNER;
    const fd = new FormData();
    fd.set("id", id);
    await removePerson(fd);
    expect(await saved(ALICE)).toBeUndefined();
  });
});
