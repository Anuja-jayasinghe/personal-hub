import "server-only";
import { lte } from "drizzle-orm";
import { appSettings } from "@/db/schema";
import { safeErrorSummary } from "@/lib/errors";
import { LAST_CLEAN_NOTIFICATION_RUN, LAST_NOTIFICATION_RUN, type RunHealth } from "./run-health";
import { db } from "@/db";
import { runDaily, type RunReport } from "./daily";
import { buildSenders } from "./senders";

/**
 * The silent daily run (Notifications N.1, DECISIONS C139), called by /api/notify once a day.
 *
 * There is no signed-in person here, so it cannot use `readDb()` (which would hand it the DEMO
 * database). It reads the REAL database explicitly: the client from "@/db" is passed to the run, which
 * passes it to every reminder source as `{ db, today }` (`ReminderSource.load(from)`), to the send log
 * and to the senders (senders.ts: email, and since N.3 the iPhone push sender, C140). Only the cron
 * route imports this file, after checking CRON_SECRET and that it is production (a test in
 * src/db/read-guard.test.ts checks who imports it).
 */
export type { RunReport };

async function saveRunHealth(key: string, value: RunHealth, startedAt: Date) {
  try {
    await db.insert(appSettings).values({ key, value, updatedAt: startedAt }).onConflictDoUpdate({
      target: appSettings.key,
      set: { value, updatedAt: startedAt },
      setWhere: lte(appSettings.updatedAt, startedAt),
    });
  } catch (err) {
    // A status write should not prevent sending reminders.
    console.error(`Could not record notification check: ${safeErrorSummary(err)}`);
  }
}

export async function runNotifications(now: Date = new Date()): Promise<RunReport> {
  await saveRunHealth(LAST_NOTIFICATION_RUN, { status: "running" }, now);
  try {
    const report = await runDaily({ db, now, allowedEmails: process.env.ALLOWED_EMAILS, senders: buildSenders(db) });
    const partial = report.failedSources + report.failedRecipients + report.rows.failed + report.rows.unknown > 0;
    const health: RunHealth = {
      status: partial ? "partial" : "complete",
      emailMessages: report.messages.email,
      emailLive: report.modes.email === "live",
      pushMessages: report.messages.push,
      pushLive: report.modes.push === "live",
      held: report.held,
    };
    await saveRunHealth(LAST_NOTIFICATION_RUN, health, now);
    if (!partial) await saveRunHealth(LAST_CLEAN_NOTIFICATION_RUN, health, now);
    return report;
  } catch (err) {
    await saveRunHealth(LAST_NOTIFICATION_RUN, { status: "failed" }, now);
    throw err;
  }
}
