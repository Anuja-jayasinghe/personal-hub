/**
 * Pictures of the hub as it looked in a given version, for docs/HISTORY.md (C475).
 *
 *   pnpm history:pictures v2.0.0            one version
 *   pnpm history:pictures v1.2.1 v2.0.0     several
 *   pnpm history:pictures v3.0.0=staging    a version that is not tagged yet, taken from a branch or commit
 *
 * Each version is checked out in a temporary folder, built and opened signed out, so only the demo's made-up
 * data can appear. The database and storage addresses are dead on purpose. The only real settings used are the
 * sign-in TEST keys from .env.local: they are passed to that process, never printed or written.
 * Add `--workdir <folder>` to keep the checkouts and reuse them on the next run.
 */
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sharp = createRequire(path.join(root, "node_modules/next/package.json"))("sharp");

const args = process.argv.slice(2);
const at = args.indexOf("--workdir");
const kept = at >= 0 ? path.resolve(args.splice(at, 2)[1]) : null;
if (args.length === 0) {
  console.error("Which version? For example: pnpm history:pictures v2.0.0");
  process.exit(1);
}

if (existsSync(path.join(root, ".env.local"))) process.loadEnvFile(path.join(root, ".env.local"));
const { NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: publicKey, CLERK_SECRET_KEY: secretKey } = process.env;
if (!publicKey?.startsWith("pk_test_") || !secretKey?.startsWith("sk_test_")) {
  console.error("Needs the sign-in TEST keys in .env.local. Live keys are refused.");
  process.exit(1);
}

const env = {
  PATH: process.env.PATH,
  HOME: process.env.HOME,
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: publicKey,
  CLERK_SECRET_KEY: secretKey,
  DATABASE_URL: "postgres://none:none@127.0.0.1:1/none",
  SUPABASE_URL: "http://127.0.0.1:1",
  SUPABASE_SECRET_KEY: "none",
  SUPABASE_DB_PASSWORD: "none",
  ALLOWED_EMAILS: "nobody@example.test",
  CRON_SECRET: "none",
  NEXT_TELEMETRY_DISABLED: "1",
};

/** The same pages in every version. A page a version does not have is skipped. */
const pages = [
  ["home", "/"],
  ["electricity", "/electricity"],
  ["bills", "/bills"],
  ["vehicles", "/vehicles"],
  ["vehicle", "/vehicles/dm-5678"],
  ["warranties", "/warranties"],
];

async function picture(page, base, address, file) {
  const response = await page.goto(base + address, { waitUntil: "load", timeout: 40_000 });
  if (response.status() === 404) return false;
  await page.waitForTimeout(3500); // the opening motion has settled
  await sharp(await page.screenshot()).resize({ width: page.viewportSize().width }).webp({ quality: 88 }).toFile(file);
  return true;
}

/** A port nothing uses, so two runs never picture each other's version. */
function freePort() {
  return new Promise((done) => {
    const probe = createServer().listen(0, "localhost", () => {
      const { port } = probe.address();
      probe.close(() => done(port));
    });
  });
}

async function take(version, ref, workdir) {
  const folder = path.join(workdir, version);
  const next = path.join(folder, "node_modules/next/dist/bin/next");
  if (!existsSync(folder)) execFileSync("git", ["worktree", "add", "--detach", folder, ref], { cwd: root, stdio: "ignore" });
  if (!existsSync(next)) execFileSync("pnpm", ["install", "--frozen-lockfile", "--prefer-offline"], { cwd: folder, stdio: "ignore" });
  if (!existsSync(path.join(folder, ".next/BUILD_ID"))) execFileSync("node", [next, "build"], { cwd: folder, env, stdio: "ignore" });

  const port = await freePort();
  const base = `http://localhost:${port}`;
  const server = spawn("node", [next, "start", "-p", String(port), "-H", "localhost"], { cwd: folder, env, stdio: "ignore" });
  const browser = await chromium.launch();
  try {
    for (let i = 0; i < 60; i++) {
      if (await fetch(`${base}/robots.txt`).then(() => true, () => false)) break;
      await new Promise((done) => setTimeout(done, 500));
    }
    const out = path.join(root, "docs/history", version);
    mkdirSync(out, { recursive: true });
    const look = { colorScheme: "dark", timezoneId: "Asia/Colombo", deviceScaleFactor: 2 };
    const computer = await (await browser.newContext({ ...look, viewport: { width: 1440, height: 900 } })).newPage();
    for (const [name, address] of pages) {
      const taken = await picture(computer, base, address, path.join(out, `${name}.webp`));
      console.log(`${version}  ${name}${taken ? "" : "  not in this version"}`);
    }
    const phone = await (
      await browser.newContext({ ...look, viewport: { width: 430, height: 826 }, isMobile: true, hasTouch: true })
    ).newPage();
    await picture(phone, base, "/", path.join(out, "phone.webp"));
    console.log(`${version}  phone`);
  } finally {
    await browser.close();
    server.kill();
  }
}

const wanted = args.map((arg) => {
  const [version, ref = version] = arg.split("=");
  return { version, ref };
});
const workdir = kept ?? mkdtempSync(path.join(tmpdir(), "hub-history-"));
try {
  for (const { version, ref } of wanted) await take(version, ref, workdir);
} finally {
  if (!kept) {
    for (const { version } of wanted) {
      const folder = path.join(workdir, version);
      if (existsSync(folder)) execFileSync("git", ["worktree", "remove", "--force", folder], { cwd: root });
    }
    rmSync(workdir, { recursive: true, force: true });
  }
}
