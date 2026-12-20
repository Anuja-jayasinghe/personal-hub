import { expect, test, type Page } from "@playwright/test";
import postgres from "postgres";

/** A local signed-in walkthrough using only short-lived TEST records in the configured database. */
const LOCAL = process.env.E2E_BASE_URL?.startsWith("http://localhost:") ?? false;
const EMAIL = "hub-ui-flow-test@anujajay.com";
const TASK = "TEST UI flow task";
const EDITED_TASK = "TEST UI flow task updated";
const BILL = "TEST UI flow bill";
const secret = process.env.CLERK_SECRET_KEY;

function shiftDate(ymd: string, days: number): string {
  const date = new Date(`${ymd}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

async function clerk<T>(method: string, path: string, body?: unknown): Promise<T> {
  const response = await fetch(`https://api.clerk.com/v1${path}`, {
    method,
    headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`Clerk ${method} ${path} answered ${response.status}`);
  return (await response.json()) as T;
}

async function signIn(page: Page, userId: string) {
  const { token } = await clerk<{ token: string }>("POST", "/sign_in_tokens", { user_id: userId, expires_in_seconds: 300 });
  await page.goto(`/sign-in?__clerk_ticket=${token}`);
  await page.waitForURL((url) => !url.pathname.startsWith("/sign-in"), { timeout: 45_000 });
}

test.describe("local signed-in task and bill flows", () => {
  test.skip(!LOCAL || !secret || !process.env.DATABASE_URL, "run only against the local app with its development Clerk key");

  let sql: postgres.Sql;
  let userId: string;

  async function cleanRecords() {
    await sql`delete from tasks where title in (${TASK}, ${EDITED_TASK})`;
    const bills = await sql<{ id: string }[]>`select id from bill_items where name = ${BILL}`;
    for (const bill of bills) {
      await sql`delete from bill_payments where item_id = ${bill.id}`;
      await sql`delete from bill_items where id = ${bill.id}`;
    }
  }

  async function cleanAccount() {
    const users = await clerk<{ id: string }[]>("GET", `/users?email_address=${encodeURIComponent(EMAIL)}`);
    for (const user of users) await clerk("DELETE", `/users/${user.id}`);
    await sql`delete from people where email = ${EMAIL}`;
  }

  test.beforeAll(async () => {
    sql = postgres(process.env.DATABASE_URL!, { max: 1, prepare: false });
    await cleanRecords();
    await cleanAccount();
    const [person] = await sql<{ id: string }[]>`insert into people (email, status) values (${EMAIL}, 'active') returning id`;
    await sql`insert into access_grants (person_id, area, level) values (${person.id}, 'tasks_notes', 'edit'), (${person.id}, 'bills', 'edit'), (${person.id}, 'electricity_readings', 'edit'), (${person.id}, 'electricity_bills', 'edit'), (${person.id}, 'reminders', 'see')`;
    const user = await clerk<{ id: string }>("POST", "/users", { email_address: [EMAIL], first_name: "TEST", last_name: "Flow", skip_password_requirement: true });
    userId = user.id;
  });

  test.afterAll(async () => {
    if (!sql) return;
    try {
      await cleanRecords();
      await cleanAccount();
    } finally {
      await sql.end();
    }
  });

  test("adds an electricity bill once and sees it on the meter", async ({ page }) => {
    const meterId = crypto.randomUUID();
    const meterName = "TEST electricity bill entry";
    await sql`insert into electricity_meters (id, name) values (${meterId}, ${meterName})`;
    try {
      await signIn(page, userId);
      await page.goto("/bills");
      await page.getByRole("button", { name: "Add to Bills" }).click();
      const sheet = page.getByRole("dialog", { name: "What are you adding?" });
      await sheet.getByRole("button", { name: /^Electricity bill/ }).click();
      await sheet.getByLabel("Meter on the bill").selectOption(meterId);
      const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Colombo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
      const issueDate = shiftDate(today, -14);
      await sheet.getByLabel("Issue date").fill(issueDate);
      await sheet.getByLabel("Previous reading (kWh)", { exact: false }).fill("300");
      await sheet.getByLabel("Current reading (kWh)").fill("350");
      await sheet.getByLabel("Amount (optional)").fill("125.00");
      await sheet.getByRole("button", { name: "Save the bill" }).click();
      await expect(sheet).toBeHidden();

      const [bill] = await sql<{ id: string; currentReading: string; billDate: string; dueDate: string }[]>`
        select id, current_reading as "currentReading", bill_date as "billDate", due_date as "dueDate" from electricity_bills where meter_id = ${meterId}`;
      expect(Number(bill.currentReading)).toBe(350);
      expect(bill.billDate).toBe(issueDate);
      expect(bill.dueDate).toBe(shiftDate(issueDate, 30));
      const billRow = page.locator(`#electricity-bill-${bill.id}`);
      await expect(billRow).toContainText("50 kWh");
      await expect(billRow).toContainText("due ");
      await expect(billRow).not.toContainText("Due date not set");
      const total = page.getByRole("region", { name: "To pay now" });
      await expect(total).not.toContainText(/scheduled payment|unpaid electricity bill/);
      await expect(total.getByText("Electricity bills")).toBeVisible();
      await expect(total.getByText("Bills & subscriptions")).toBeVisible();
      await expect(total).toContainText("All unpaid statements");
      await expect(total).toContainText("Overdue and due this period");
      await page.goto("/reminders");
      await expect(page.getByText(new RegExp(`Electricity bill.*${meterName}`))).toBeVisible();
      await page.goto(`/electricity?meter=${meterId}`);
      await expect(page.locator(`a[href="/bills#electricity-bill-${bill.id}"]`).first()).toBeVisible();

      await page.getByRole("button", { name: "Read the meters" }).click();
      const readings = page.getByRole("dialog", { name: "Read the meters" });
      const typedReading = readings.locator(`input[name="value:${meterId}"]`);
      await typedReading.fill("351");
      await readings.getByRole("button", { name: "Save readings" }).click();
      await expect(readings.getByRole("button", { name: "Confirm and save readings" })).toBeVisible();
      const suggestion = readings.getByText("Filled from the last reading. Check that it is still correct.").first();
      await expect(suggestion).toBeVisible();
      const suggestedField = readings.locator(`input[aria-describedby="${await suggestion.locator("..").getAttribute("id")}"]`);
      await expect(suggestedField).toBeEditable();
      await expect(suggestedField).toHaveValue(/^[0-9]+\.[0-9]{2}$/);
      await expect(typedReading).toHaveValue("351");
      const saved = await sql`select id from electricity_readings where meter_id = ${meterId}`;
      expect(saved).toHaveLength(0);

    } finally {
      await sql`delete from electricity_meters where id = ${meterId}`;
    }
  });

  test("validates a reading, saves and edits a task, and records a payment", async ({ page }) => {
    test.setTimeout(180_000);
    await signIn(page, userId);
    await page.goto("/electricity");
    await page.getByRole("button", { name: "Read the meters" }).click();
    const readingSheet = page.getByRole("dialog", { name: "Read the meters" });
    await readingSheet.locator('input[name^="value:"]').first().fill("1");
    await expect(readingSheet.getByText(/Lower than the last reading/)).toBeVisible();
    await readingSheet.getByRole("button", { name: "Close" }).click();
    await expect(page.getByRole("button", { name: "Read the meters" })).toBeFocused();

    await page.goto("/tasks");
    await page.getByRole("button", { name: "Add a task" }).click();
    const taskSheet = page.getByRole("dialog", { name: "Add a task" });
    await taskSheet.getByLabel("Title").fill(TASK);
    await taskSheet.getByLabel("Estimated cost").fill("not-a-number");
    await taskSheet.getByRole("button", { name: "Save task" }).click();
    await expect(taskSheet.getByRole("alert")).toBeVisible();
    await expect(taskSheet.getByLabel("Title")).toHaveValue(TASK);
    await taskSheet.getByLabel("Estimated cost").fill("125.00");
    await taskSheet.getByRole("button", { name: "Save task" }).click();
    await expect(taskSheet).toBeHidden();
    const task = page.locator("li").filter({ hasText: TASK });
    await expect(task).toBeVisible();
    await task.getByRole("button", { name: "Start" }).click();
    await expect(task.getByText("In progress")).toBeVisible();
    await task.locator("summary").filter({ hasText: "Edit" }).click();
    await task.getByLabel("Title").fill(EDITED_TASK);
    await task.getByRole("button", { name: "Save changes" }).click();
    await expect(page.locator("li").filter({ hasText: EDITED_TASK })).toBeVisible();

    await page.goto("/bills");
    await page.getByRole("button", { name: "Add to Bills" }).click();
    const billSheet = page.getByRole("dialog", { name: "What are you adding?" });
    await billSheet.getByRole("button", { name: "A one-time bill" }).click();
    await billSheet.getByLabel("Name").fill(BILL);
    await billSheet.getByLabel("Amount (optional, LKR)").fill("125.00");
    await billSheet.getByRole("button", { name: "Save the bill" }).click();
    await expect(billSheet).toBeHidden();
    const bill = page.locator("li[id^=item-]").filter({ hasText: BILL });
    await expect(bill).toBeVisible();
    await bill.locator("summary").filter({ hasText: "Mark paid" }).click();
    await bill.getByRole("button", { name: "Mark paid" }).click();
    await expect(bill.getByText(/Last paid/)).toBeVisible();

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.evaluate(() => { document.documentElement.style.zoom = "2"; });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });
});
