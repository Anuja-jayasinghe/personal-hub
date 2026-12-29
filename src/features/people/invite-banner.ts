import "server-only";
import { and, eq, gt, isNull } from "drizzle-orm";
import { after } from "next/server";
import { db } from "@/db";
import type { Db } from "@/db/read";
import { people } from "@/db/schema";
import { safeErrorSummary } from "@/lib/errors";
import { INVITE_CODE_RE } from "./invitation-config";

/**
 * The welcome on the sign-up page: "<first name> invited you to hub" (issue #236, DECISIONS C154).
 * The sign-up page is public: nobody is signed in, so this takes its authority from what it is given.
 * What it may know is tiny on purpose: the code is only a lookup key (it is NOT a credential, the gate is
 * the verified email at sign-in), it answers with the inviter's first name or nothing, it never returns
 * or confirms an address, and unknown, malformed, expired and already-used codes all look the same
 * (the burned-out page, C361 to C364). Marking the invitation "opened" is advisory (a link preview can do it too) and happens
 * after the response, once, and can never break the page.
 */
export type InvitationBanner = { inviterName: string | null };

/** The pure lookup (a database handle in, a banner or null out), for the page's wrapper and for tests. */
export async function findInvitationBanner(handle: Db, code: unknown, now: Date): Promise<InvitationBanner | null> {
  if (typeof code !== "string" || !INVITE_CODE_RE.test(code)) return null;
  const [row] = await handle
    .select({ inviterName: people.inviterName })
    .from(people)
    .where(and(eq(people.inviteCode, code), eq(people.status, "invited"), gt(people.inviteExpiresAt, now)));
  return row ? { inviterName: row.inviterName } : null;
}

/** Records the first time a valid invitation link was opened. Idempotent: only an empty `invite_opened_at` is set. */
export async function markInvitationOpened(handle: Db, code: string, now: Date): Promise<void> {
  await handle
    .update(people)
    .set({ inviteOpenedAt: now })
    .where(and(eq(people.inviteCode, code), eq(people.status, "invited"), gt(people.inviteExpiresAt, now), isNull(people.inviteOpenedAt)));
}

/**
 * What the sign-up page should show for `?invite=<code>`. "dead" is a code that ended, was used, was
 * withdrawn or never existed: which one is never told (C361). A lookup that failed is "none", never
 * "dead", so a database fault cannot tell a person their good invite has burned out. Never throws.
 */
export type Invitation = { state: "none" } | { state: "dead" } | ({ state: "valid" } & InvitationBanner);

export async function lookupInvitation(code: unknown, handle: Db = db): Promise<Invitation> {
  if (typeof code !== "string" || code === "") return { state: "none" };
  try {
    const banner = await findInvitationBanner(handle, code, new Date());
    if (!banner) return { state: "dead" };
    after(async () => {
      try {
        await markInvitationOpened(handle, code, new Date());
      } catch (err) {
        console.error(`Could not mark an invitation opened: ${safeErrorSummary(err)}`);
      }
    });
    return { state: "valid", ...banner };
  } catch (err) {
    console.error(`Could not look up an invitation: ${safeErrorSummary(err)}`);
    return { state: "none" };
  }
}
