import { SignOutButton } from "@clerk/nextjs";
import { StateScreen, stateSecondary } from "@/components/brand/state-screen";
import { getAuthState, isDemoState } from "@/lib/auth";

/** "Not on the list" (boards No-*, C347): signed in, but not on the list. The light circles and never gets in. */
export function NotAllowedScreen({ email }: { email: string | null }) {
  return (
    <StateScreen
      ring="orbit"
      title="This hub is invite-only."
      actions={
        <SignOutButton redirectUrl="/sign-in">
          <button type="button" className={stateSecondary}>
            Use another account
          </button>
        </SignOutButton>
      }
    >
      <p className="break-words">
        You are signed in{email ? <> as <span className="font-medium text-foreground">{email}</span></> : null}, but this account is not on the list. Ask
        the person who runs this hub to add you, then come back.
      </p>
    </StateScreen>
  );
}

/**
 * Wraps the whole app shell: a signed-in person on the allowed list sees the hub, and signed-out
 * visitors and people waiting for approval see the demo with sample data (S.9, C118). Anyone else
 * (blocked, not set up) gets a refusal and no page code runs (Phase 4.1, C61). Use inside <Suspense>.
 * The refusals are drawn as on the signing-in boards (C347).
 */
export async function AccessGate({ children }: { children: React.ReactNode }) {
  const state = await getAuthState();
  // Allowed people see the hub; visitors and people waiting for approval see the demo, which reads
  // only the in-memory sample database (S.9, C118: `readDb` in src/db/read.ts).
  if (state.status === "ok" || isDemoState(state)) return <>{children}</>;

  if (state.status === "not-configured") {
    return (
      <StateScreen ring="orbit" title="Login is not set up yet">
        <p>
          The hub stays closed until it knows who may use it. Add your email address to <code className="font-mono text-[0.8125rem]">ALLOWED_EMAILS</code> in{" "}
          <code className="font-mono text-[0.8125rem]">.env.local</code> and restart the app (see SETUP.md).
        </p>
      </StateScreen>
    );
  }

  return <NotAllowedScreen email={state.email} />;
}
