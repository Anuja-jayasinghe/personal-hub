import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";
import postgres from "postgres";

/**
 * Sharing, end to end (hosting 4.2's test person check; issue #139, C121):
 *   1. a TEST account signs in by itself: it is added as waiting and sees the demo, not real data;
 *   2. it is approved with Vehicles at See (the same rows Settings › People writes);
 *   3. after a reload it sees the hub with real data, Vehicles and everyone's Electricity, and nothing to change in Vehicles;
 *   4. given Vehicle documents at Add, it adds a small TEST paper to a vehicle through the one flow for papers
 *      (V.1b: the file goes straight to storage, C115, and is saved as a document, with no record since it may
 *      only see Vehicles) and the file opens.
 * The TEST account, its rows and the TEST file are always deleted at the end, even when a step fails.
 */

const EMAIL = "hub-test-person@anujajay.com";
const SAMPLE_PLATE = "DEM-1234"; // only ever in the demo's sample data
// The plate is drawn in pieces (series, a dash bar, digits; C130), so find it by its accessible name.
const samplePlate = (page: Page) => page.getByRole("img", { name: `Plate ${SAMPLE_PLATE}` });
// The hub names uploads itself (issue #179), so the TEST file is found by its title; the old name stays in the
// clean-up for files left by runs before that change.
const TEST_TITLE = "TEST upload";
const TEST_FILE = "TEST upload.pdf";
const TEST_DATE = "2000-01-01";
/** The smallest file a PDF reader accepts, made here so the test needs no file on disk. */
const TEST_PDF = Buffer.from("%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n");

const secret = process.env.E2E_CLERK_SECRET_KEY;
const databaseUrl = process.env.DATABASE_URL;

async function clerk<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`https://api.clerk.com/v1${path}`, {
    method,
    headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Clerk ${method} ${path} answered ${res.status}`);
  return (await res.json()) as T;
}

/** Removes every TEST upload: the stored file first, then its row. */
async function deleteTestFiles(sql: postgres.Sql) {
  const rows = await sql<{ id: string; bucket: string; storage_path: string }[]>`select id, bucket, storage_path from attachments where title = ${TEST_TITLE} or file_name = ${TEST_FILE}`;
  if (rows.length === 0) return;
  const storage = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } }).storage;
  for (const r of rows) {
    const { error } = await storage.from(r.bucket).remove([r.storage_path]);
    if (error) throw new Error(`Could not delete the TEST file from storage: ${error.message}`);
    await sql`delete from attachments where id = ${r.id}`;
  }
}

async function deleteTestAccount(sql: postgres.Sql) {
  const found = await clerk<{ id: string }[]>("GET", `/users?email_address=${encodeURIComponent(EMAIL)}`);
  for (const u of found) await clerk("DELETE", `/users/${u.id}`);
  await sql`delete from app_settings where key in (${`avatar:${EMAIL}`}, ${`home-tiles:${EMAIL}`})`; // their character and Home choice
  await sql`delete from people where email = ${EMAIL}`; // access_grants go with it (on delete cascade)
}

/** Signs the TEST account in with a one-time sign-in token, the way a magic link would. */
async function signIn(page: Page, userId: string) {
  const { token } = await clerk<{ token: string }>("POST", "/sign_in_tokens", { user_id: userId, expires_in_seconds: 300 });
  await page.goto(`/sign-in?__clerk_ticket=${token}`);
  await page.waitForURL((url) => !url.pathname.startsWith("/sign-in"), { timeout: 45_000 });
}

test.describe("sharing with a person who signs in by themselves", () => {
  test.skip(!secret || !databaseUrl || !process.env.SUPABASE_SECRET_KEY, "needs E2E_CLERK_SECRET_KEY, DATABASE_URL and SUPABASE_SECRET_KEY in .env.local");

  let sql: postgres.Sql;
  let userId: string;

  test.beforeAll(async ({}, testInfo) => {
    // A retry starts at once, but the live database pool (15 clients, issue #253) needs a minute or two to free up
    // after a burst: wait before trying again (issue #273). The hook gets extra time for the wait.
    if (testInfo.retry > 0) {
      testInfo.setTimeout(testInfo.timeout + 70_000);
      await new Promise((resolve) => setTimeout(resolve, 60_000));
    }
    sql = postgres(databaseUrl!, { max: 1, prepare: false });
    await deleteTestFiles(sql); // a run that was cut short may have left these behind
    await deleteTestAccount(sql);
    const user = await clerk<{ id: string }>("POST", "/users", { email_address: [EMAIL], first_name: "TEST", last_name: "Person", skip_password_requirement: true });
    userId = user.id;
  });

  test.afterAll(async () => {
    if (sql) {
      await deleteTestFiles(sql);
      await deleteTestAccount(sql);
      await sql.end();
    }
  });

  test("waits in the demo, then sees only what was shared", async ({ page }) => {
    await signIn(page, userId);

    // 1. Waiting: the demo, with the sample data, and the person is on the list as waiting.
    await expect(page.getByRole("status").filter({ hasText: /waiting\s*for approval/i })).toBeVisible();
    await page.getByRole("button", { name: "Your account" }).click();
    await expect(page.getByRole("dialog", { name: "Your account" }).getByText(EMAIL)).toBeVisible();
    const [waiting] = await sql<{ id: string; status: string }[]>`select id, status from people where email = ${EMAIL}`;
    expect(waiting?.status).toBe("pending");
    await page.goto("/vehicles");
    await expect(samplePlate(page).first()).toBeVisible();

    // 2. Approve with Vehicles at See.
    await sql`update people set status = 'active' where id = ${waiting.id}`;
    await sql`insert into access_grants (person_id, area, level) values (${waiting.id}, 'vehicles', 'see')`;

    // 3. Real hub: Vehicles, and Electricity like everyone.
    await page.reload();
    await expect(page.getByRole("heading", { name: "Vehicles", level: 1 })).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: /sample data/i })).toHaveCount(0);
    await expect(samplePlate(page)).toHaveCount(0);
    await expect(page.getByRole("link", { name: /add vehicle/i })).toHaveCount(0);

    const sections = page.getByRole("navigation", { name: "Sections" });
    await expect(sections.getByRole("link", { name: /vehicles/i })).toBeVisible();
    // Electricity is everyone's (C188); every other section has to be given.
    await expect(sections.getByRole("link", { name: /electricity/i })).toBeVisible();
    await expect(sections.getByRole("link", { name: /bills/i })).toHaveCount(0);

    await page.goto("/bills");
    await expect(page.getByText("This page fell in.")).toBeVisible();
    // Settings holds only their own Home choice (C200); the owner's pages stay closed.
    await page.goto("/settings");
    await expect(page.getByRole("switch", { name: "Vehicles" })).toBeVisible();
    await expect(page.getByRole("switch", { name: "Cheques" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /people and roles/i })).toHaveCount(0);
    await page.goto("/settings/meters");
    await expect(page.getByText("This page fell in.")).toBeVisible();

    // 4. An upload: allowed to add documents, it puts a TEST file on a vehicle and the file opens.
    await sql`insert into access_grants (person_id, area, level) values (${waiting.id}, 'vehicle_documents', 'edit')`;
    const [vehicle] = await sql<{ id: string }[]>`select id from vehicles where archived_at is null order by created_at limit 1`;
    test.skip(!vehicle, "the hub has no vehicle to attach the TEST file to");
    // The one flow for papers (V.1b, C148): Add, "A paper", the file, what it is, its details, Save. This person may add
    // documents but only see vehicles, so the paper is kept as an "Other" document with no record.
    await page.goto(`/vehicles/${vehicle.id}`);
    await page.getByRole("button", { name: "+ Add", exact: true }).click();
    await page.getByRole("button", { name: /^A paper/ }).click();
    const sheet = page.getByRole("dialog", { name: "Add a paper" });
    await sheet.locator('input[type="file"]').setInputFiles({ name: TEST_FILE, mimeType: "application/pdf", buffer: TEST_PDF });
    await sheet.getByRole("button", { name: "Other", exact: true }).click();
    await sheet.getByLabel("What is it called?").fill(TEST_TITLE);
    await sheet.locator('input[name="date"]').fill(TEST_DATE);
    await expect(sheet.getByText(/Saved as .*_test-upload_2000-01-01\.pdf/)).toBeVisible();
    await sheet.getByRole("button", { name: "Save the paper" }).click();
    await expect(sheet).toBeHidden({ timeout: 45_000 });
    // It shows under Other on the Documents tab, as a paper that opens in the viewer (issue #187).
    // The page has two tabs (V.3, C150): Overview and Documents, which this person may see.
    await page.goto(`/vehicles/${vehicle.id}`);
    const tabs = page.getByRole("navigation", { name: "Vehicle sections" });
    await expect(tabs.getByRole("link")).toHaveText(["Overview", "Documents"]);
    // An old Renewals link still lands on the Overview.
    await page.goto(`/vehicles/${vehicle.id}?tab=renewals`);
    await expect(tabs.getByRole("link", { name: "Overview" })).toHaveAttribute("aria-current", "page");
    await tabs.getByRole("link", { name: "Documents" }).click();
    await expect(tabs.getByRole("link", { name: "Documents" })).toHaveAttribute("aria-current", "page");
    // The papers lie in piles, one per kind: the TEST paper is in "Other".
    await page.getByRole("list", { name: "Papers by kind" }).getByRole("button", { name: /^Other/ }).click();
    const paper = page.getByRole("button", { name: new RegExp(`^View other, ${TEST_TITLE}`) });
    await expect(paper).toBeVisible({ timeout: 45_000 });

    // The hub named it PLATE_test-upload_2000-01-01.pdf, not the uploader's "TEST upload.pdf".
    const [stored] = await sql<{ id: string; size_bytes: number; mime_type: string; file_name: string }[]>`select id, size_bytes, mime_type, file_name from attachments where title = ${TEST_TITLE}`;
    expect(stored?.file_name).toMatch(/^[A-Z0-9-]+_test-upload_2000-01-01\.pdf$/);
    expect(stored?.mime_type).toBe("application/pdf");
    expect(Number(stored?.size_bytes)).toBe(TEST_PDF.length);
    // The live database pooler only has a few client slots (issue #253): a burst of requests can briefly answer 500
    // ("max clients reached"), so ask again for up to 30 seconds. A file that really cannot be opened still fails.
    let opened = await page.request.get(`/files/${stored.id}`);
    for (let attempt = 0; attempt < 6 && opened.status() !== 200; attempt++) {
      await page.waitForTimeout(5_000);
      opened = await page.request.get(`/files/${stored.id}`);
    }
    expect(opened.status()).toBe(200);
    expect((await opened.body()).subarray(0, 8).toString()).toBe("%PDF-1.4");
  });
});
