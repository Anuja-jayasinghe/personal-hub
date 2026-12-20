import { connection } from "next/server";
import { UserRound } from "lucide-react";
import { getAuthState } from "@/lib/auth";
import { AccountMenu } from "@/components/shell/account-menu";

/** Who is signed in, with Clerk's account menu (More page). Reads the session, so render it inside Suspense. */
export async function AccountCard() {
  await connection();
  const state = await getAuthState();
  const signedIn = state.status !== "signed-out" && state.status !== "not-configured";
  const email = "email" in state ? state.email : null;
  const title = email ?? (signedIn ? "Your account" : "Demo visitor");
  const detail = state.status === "ok" ? "Signed in" : state.status === "pending" ? "Waiting for approval" : signedIn ? "Access unavailable" : "Browsing sample data";
  return (
    <section aria-label="Your account" className="flex min-w-0 items-center gap-3 rounded-xl border bg-card p-3.5">
      <span className="flex size-9 shrink-0 items-center justify-center">
        {signedIn ? <AccountMenu notifications={state.status === "ok"} /> : <span aria-hidden className="flex size-8 items-center justify-center rounded-full border bg-raised text-muted-foreground"><UserRound className="size-4" /></span>}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="break-all text-[15px] leading-snug font-semibold">{title}</span>
        <span className="break-words font-mono text-[10px] leading-tight tracking-[0.08em] text-label uppercase">{detail}</span>
      </span>
    </section>
  );
}
