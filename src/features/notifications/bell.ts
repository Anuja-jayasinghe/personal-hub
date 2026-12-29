import "server-only";
import { unstable_rethrow } from "next/navigation";
import { allows, type Access } from "@/features/people/access";
import { getReminders } from "@/features/reminders/load";
import { reminderGroups, type ReminderGroup } from "@/features/reminders/rows";
import { getRules } from "@/features/settings/queries";
import { getAccess, getAuthState } from "@/lib/auth";
import { safeErrorSummary } from "@/lib/errors";
import { getOwnNotifications, type PushSetup } from "./queries";
import { topicRows, topicsFor, topicsNeedingReminders } from "./topics";

export type BellData = {
  /** Whose list it is, so one person's is never compared with another's. */
  who: string;
  owner: boolean;
  /** When it was read. */
  at: number;
  /** What is due, or null for someone who does not have Reminders. */
  due: { groups: ReminderGroup[]; late: number; /** How far ahead it looks, in days. */ days: number; failedSources: string[] } | null;
  /** This person's own devices and what they are told about; null in the demo. */
  own: { setup: PushSetup; topics: string[]; heldBack: string[]; paused: boolean } | null;
};

async function due(access: Access | null): Promise<BellData["due"]> {
  if (!access || !allows(access, "reminders", "see")) return null;
  const [{ today, results, failedSources }, { leadDays }] = await Promise.all([getReminders(), getRules()]);
  return { groups: reminderGroups(results, today), late: results.filter((r) => r.daysUntil < 0).length, days: Math.max(...leadDays), failedSources };
}

async function own(): Promise<BellData["own"]> {
  // Never for the demo: the query answers "not found" for anyone who has not been let in.
  if ((await getAuthState()).status !== "ok") return null;
  const { setup, access, paused } = await getOwnNotifications();
  return { setup, topics: topicRows(topicsFor(access), access.owner), heldBack: topicsNeedingReminders(access).map((t) => t.label.toLowerCase()), paused };
}

/** What hangs from the bell on every page (C461). Null when it could not be read: the page itself is never harmed. */
export async function loadBell(): Promise<BellData | null> {
  try {
    const [state, access] = await Promise.all([getAuthState(), getAccess()]);
    const [dueNow, ownNow] = await Promise.all([due(access), own()]);
    return { who: state.status === "ok" ? state.userId : state.status, owner: access?.owner ?? false, at: Date.now(), due: dueNow, own: ownNow };
  } catch (err) {
    unstable_rethrow(err); // Next's own signals are not failures.
    console.error(`Could not read the bell: ${safeErrorSummary(err)}`);
    return null;
  }
}
