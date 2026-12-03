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
    <section aria-label="Your account" className="flex items-center gap-3 rounded-xl border bg-card p-3.5">
      {signedIn ? <AccountMenu notifications={state.status === "ok"} /> : <span aria-hidden className="flex size-7 items-center justify-center rounded-full border bg-raised text-muted-foreground"><UserRound className="size-4" /></span>}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[15px] font-semibold">{title}</span>
        <span className="font-mono text-[10.5px] tracking-[0.12em] text-label uppercase">{detail}</span>
      </span>
    </section>
  );
}
