import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Settings is the owner's only (S.8, C114). The layout checks it, but a partial page request can render
 * a page without its layout, so every Settings page puts all of its content inside <OwnerOnly> (which
 * checks the owner before any of it renders), and the notification queries (which read the real
 * database through `readDb()`) check it too.
 */
const dir = path.join("src", "app", "(app)", "settings");

function pages(d: string): string[] {
  return readdirSync(d).flatMap((name) => {
    const full = path.join(d, name);
    return statSync(full).isDirectory() ? pages(full) : name === "page.tsx" ? [full] : [];
  });
}

describe("Settings pages", () => {
  const found = pages(dir);

  it("finds them", () => {
    expect(found.length).toBeGreaterThanOrEqual(5);
  });

  // `/settings` itself is also the shared people's page (C200), so it branches instead; it is checked below.
  const root = path.join(dir, "page.tsx");

  for (const page of found.filter((p) => p !== root)) {
    it(`${page} renders everything inside <OwnerOnly>`, () => {
      const source = readFileSync(page, "utf8");
      const body = source.split(/export default function \w+\([^)]*\)\s*\{/)[1] ?? "";
      expect(body).toMatch(/^\s*(\/\/[^\n]*\n\s*)*return \(\n\s*<OwnerOnly>\n[^]*\n\s*<\/OwnerOnly>\n\s*\);\n\}\s*$/);
    });
  }

  it("/settings checks the person is let in, and shows anyone but an owner only What Home shows", () => {
    const source = readFileSync(root, "utf8");
    expect(source.indexOf('state.status !== "ok") notFound()')).toBeGreaterThan(0);
    expect(source.indexOf('state.status !== "ok"')).toBeLessThan(source.indexOf("<PageHeader"));
    const [ownerBranch, sharedBranch] = source.split("{owner ? (")[1].split(") : (");
    expect(ownerBranch).toContain("<SettingsList />");
    expect(sharedBranch.split(")}")[0].trim()).toBe("<OnHome />");
  });

  it("<OwnerOnly> checks the owner before rendering its children", () => {
    const source = readFileSync(path.join("src", "components", "settings", "owner-only.tsx"), "utf8");
    expect(source).toMatch(/async function OwnerCheck[^]*?await requirePage\("owner"\);\s*return <>\{children\}<\/>;/);
  });

  it("the notification queries check the owner themselves", () => {
    const source = readFileSync(path.join("src", "features", "notifications", "queries.ts"), "utf8");
    for (const fn of ["getComingUp", "listRecentNotifications", "loadPushSetup"]) {
      const body = source.split(`export async function ${fn}(`)[1]?.split(/\n}\n/)[0] ?? "";
      expect(body, fn).toMatch(/await viewingOwner\(\)/);
      // (loadPushSetup reads through `pushSetupFor(await viewingOwner())`, so it has no readDb() of its own.)
      if (body.includes("readDb()")) expect(body.indexOf("viewingOwner()"), fn).toBeLessThan(body.indexOf("readDb()"));
    }
    // The shared helper that reads one recipient's devices is never exported: only the checked callers reach it (N.5).
    expect(source).not.toMatch(/export (async )?function pushSetupFor/);
    expect(source).toMatch(/pushSetupFor\(await viewingOwner\(\)\)/);
    expect(source).toMatch(/async function viewingOwner\(\)[^]*?await requirePage\("owner"\)/);
    expect(source).toMatch(/export const getPushSetup = cache\(loadPushSetup\);/);
  });

  it("the person's own notifications page reads only for a signed-in, allowed person, never the demo (N.5, C144)", () => {
    const source = readFileSync(path.join("src", "features", "notifications", "queries.ts"), "utf8");
    const body = source.split("export async function loadOwnNotifications(")[1]?.split(/\n}\n/)[0] ?? "";
    expect(body).toMatch(/await viewingPerson\(\)/);
    expect(body.indexOf("viewingPerson()")).toBeLessThan(body.indexOf("readDb()"));
    // `requirePage("signed-in")` lets the demo through (and readDb() would hand it the demo database), so the
    // check is the verified state itself: only "ok" (an owner or an active person) passes.
    const viewing = source.split("async function viewingPerson()")[1]?.split(/\n}\n/)[0] ?? "";
    expect(viewing).toMatch(/getAuthState\(\)/);
    expect(viewing).toMatch(/state\.status !== "ok"\) notFound\(\)/);
    expect(viewing).not.toMatch(/requirePage/);
    expect(source).toMatch(/export const getOwnNotifications = cache\(loadOwnNotifications\);/);
  });

  it("the hub's switches, forecast and send log are only on Settings › Notifications, never under the bell (C461)", () => {
    const sources = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((f) => /\.tsx?$/.test(f) && !f.includes(".test."));
    const users = sources.filter((f) => readFileSync(path.join("src", f), "utf8").includes("<HubNotifications"));
    // That page renders everything inside <OwnerOnly>, which the loop above checks.
    expect(users).toEqual([path.join("app", "(app)", "settings", "notifications", "page.tsx")]);
  });

  it("the bell reads a person's devices only once they are let in (C461)", () => {
    const source = readFileSync(path.join("src", "features", "notifications", "bell.ts"), "utf8");
    const own = source.split("async function own()")[1]?.split(/\n}\n/)[0] ?? "";
    expect(own.indexOf('.status !== "ok") return null')).toBeGreaterThan(0);
    expect(own.indexOf('.status !== "ok"')).toBeLessThan(own.indexOf("getOwnNotifications()"));
    expect(source).toMatch(/!allows\(access, "reminders", "see"\)\) return null;[^]*getReminders\(\)/);
  });
});
