import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { AuthScreen } from "@/components/brand/auth-screen";
import { StateScreen, statePrimary, stateSecondary } from "@/components/brand/state-screen";
import { appConfig } from "@/config/app.config";
import { lookupInvitation } from "@/features/people/invite-banner";

export const metadata: Metadata = { title: "Sign up" };

/**
 * Where an invitation link lands (issue #236, C154; boards In-*, Iv-*). A good code welcomes the person by
 * the inviter's first name. A code that no longer works gets the burned-out page, which never says why and
 * shows no name or address (C361 to C364). Sign-up is open (C115) and the hub does the gating in
 * src/lib/auth.ts: an invited person becomes active only when they sign up with the invited address.
 */
export default function SignUpPage(props: PageProps<"/sign-up/[[...sign-up]]">) {
  return (
    <Suspense fallback={null}>
      <SignUpBody params={props.params} searchParams={props.searchParams as Promise<Record<string, string | string[] | undefined>>} />
    </Suspense>
  );
}

async function SignUpBody({ params, searchParams }: { params: PageProps<"/sign-up/[[...sign-up]]">["params"]; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  // Request time, not prerender time: the lookup reads the clock.
  await connection();
  const [path, query] = await Promise.all([params, searchParams]);
  const invite = Array.isArray(query.invite) ? query.invite[0] : query.invite;
  // Only the link itself is judged, never Clerk's later steps under it.
  const invitation = path["sign-up"] ? { state: "none" as const } : await lookupInvitation(invite);

  if (invitation.state === "dead") {
    return (
      <StateScreen
        ring="fuse"
        title="This invite has burned out."
        actions={
          <>
            <Link href="/sign-up" className={statePrimary}>
              Ask to join
            </Link>
            <Link href="/sign-in" className={stateSecondary}>
              Sign in
            </Link>
          </>
        }
      >
        Ask to join, or ask the person who invited you for a new one. Already joined? Sign in.
      </StateScreen>
    );
  }
  if (invitation.state === "valid") {
    const name = invitation.inviterName;
    return (
      <AuthScreen
        page="sign-up"
        title={name ? `${name} invited you to ${appConfig.name}.` : `You have been invited to ${appConfig.name}.`}
        lead="Use the email address your invitation was sent to."
      />
    );
  }
  return <AuthScreen page="sign-up" title="Ask to join." lead="The owner approves new people." />;
}
