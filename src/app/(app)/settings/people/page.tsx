import { ChevronDown } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { OwnerOnly } from "@/components/settings/owner-only";
import { ActivePerson, InviteButton, InvitedPerson, RemovePerson, type PersonRow } from "@/components/settings/people";
import { AvatarFace } from "@/components/avatars/avatar-face";
import { SettingsColumn, SettingsColumns, SettingsSection } from "@/components/settings/settings-ui";
import { SubmitButton } from "@/components/shared/submit-button";
import { SettingsPageHeader } from "@/components/settings/settings-header";
import { SectionShape } from "@/components/settings/settings-shape";
import { setPersonStatus } from "@/features/people/actions";
import { AREAS } from "@/features/people/access";
import { getAvatar } from "@/features/people/avatar";
import { ADMIN_AVATAR } from "@/features/people/avatars";
import { listPeople, type PersonWithAccess } from "@/features/people/queries";
import { formatDate } from "@/lib/format";
import { parseAllowedEmails } from "@/lib/allowed-emails";

export const metadata: Metadata = { title: "People and roles" };

function StatusForm({ id, status, label, variant = "outline" }: { id: string; status: "active" | "blocked"; label: string; variant?: "outline" | "default" }) {
  return (
    <form action={setPersonStatus}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <SubmitButton variant={variant}>{label}</SubmitButton>
    </form>
  );
}

const seen = (person: PersonWithAccess) => (person.lastSeenAt ? `last here ${formatDate(person.lastSeenAt)}` : "has not signed in yet");

function rowOf(person: PersonWithAccess): PersonRow {
  const { id, email, name, avatar, access, invite } = person;
  const count = Object.keys(access.grants).length;
  if (invite) return { id, email, name, avatar, grants: access.grants, line: `${invite.ended ? "" : "Invited · "}${invite.opened.toLowerCase()}`, tag: invite.ended ? "Expired" : "" };
  return { id, email, name, avatar, grants: access.grants, line: `${seen(person)}${person.notificationsEnabled ? "" : " · notifications off"}`, tag: count === 0 ? "sees nothing" : `${count} of ${AREAS.length}` };
}

/** Someone with no sheet of their own: waiting to be let in, or blocked. */
function Who({ person, note }: { person: PersonWithAccess; note?: string }) {
  return (
    <span className="flex min-w-40 flex-1 flex-col">
      <span className="text-sm font-medium break-all">{person.name ?? person.email}</span>
      <span className="text-xs break-all text-muted-foreground">
        {person.name ? `${person.email} · ` : ""}
        {seen(person)}
        {note ? ` · ${note}` : ""}
      </span>
    </span>
  );
}

const card = "flex flex-col divide-y divide-raised rounded-2xl border bg-card px-4";

async function PeopleLists() {
  const [all, mine] = await Promise.all([listPeople(), getAvatar()]);
  const waiting = all.filter((p) => p.status === "pending");
  const invited = all.filter((p) => p.status === "invited" || p.status === "expired");
  const active = all.filter((p) => p.status === "active");
  const blocked = all.filter((p) => p.status === "blocked");
  const owners = parseAllowedEmails(process.env.ALLOWED_EMAILS);

  return (
    <SettingsColumns>
      <SettingsColumn>
        {waiting.length > 0 ? (
          <SettingsSection label={`Waiting for you · ${waiting.length}`} note="They signed in by themselves. Approve to give them a place here, then choose what they see.">
            <div className={card}>
              {waiting.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center gap-2 py-3">
                  <Who person={p} />
                  <StatusForm id={p.id} status="active" label="Approve" variant="default" />
                  <StatusForm id={p.id} status="blocked" label="Block" />
                </div>
              ))}
            </div>
          </SettingsSection>
        ) : null}

        <SettingsSection label="People" action={<InviteButton />}>
          <ul className={card}>
            <li className="flex min-h-16 items-center gap-3 py-2">
              <AvatarFace avatar={mine ?? ADMIN_AVATAR} near className="size-9 border" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-sm font-medium">You</span>
                <span className="text-xs break-all text-muted-foreground">{owners.join(", ")}</span>
              </span>
              <span className="shrink-0 rounded-full border px-2 py-0.5 font-mono text-[0.625rem] tracking-[0.12em] text-muted-foreground">OWNER</span>
            </li>
            {active.map((p) => (
              <li key={p.id} className="flex">
                <ActivePerson person={rowOf(p)} notifications={p.notificationsEnabled} devices={p.devices} />
              </li>
            ))}
          </ul>
          {active.length === 0 ? <p className="text-sm text-muted-foreground">Nobody else yet.</p> : null}
        </SettingsSection>
      </SettingsColumn>

      <SettingsColumn second>
        {invited.length > 0 ? (
          <SettingsSection label={`Invited · ${invited.length}`} note="They have no access yet. It starts when they sign up with the address you invited. An invitation ends after 14 days.">
            <ul className={card}>
              {invited.map((p) => (p.invite ? <li key={p.id}><InvitedPerson person={rowOf(p)} invite={p.invite} /></li> : null))}
            </ul>
          </SettingsSection>
        ) : null}

        {blocked.length > 0 ? (
          <details className="group/blocked rounded-2xl border bg-card px-4">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-sm text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
              Blocked ({blocked.length})
              <ChevronDown aria-hidden className="size-4 transition-transform group-open/blocked:rotate-180 motion-reduce:transition-none" />
            </summary>
            <div className="flex flex-col divide-y divide-raised border-t border-raised">
              {blocked.map((p) => (
                <div key={p.id} className="flex flex-col gap-3 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Who person={p} />
                    <StatusForm id={p.id} status="active" label="Let back in" />
                  </div>
                  <RemovePerson id={p.id} />
                </div>
              ))}
            </div>
          </details>
        ) : null}
      </SettingsColumn>
    </SettingsColumns>
  );
}

/**
 * Settings › People and roles (S.8, C114; board HAdmin): who the hub is shared with and what each person
 * may see and do, section by section. Owner only (the Settings layout checks). Someone who signs in by
 * themselves waits here for approval and sees the demo meanwhile (S.9, C118).
 */
export default function PeoplePage() {
  // Owner only on its own, not just through the Settings layout (a partial request can skip it).
  return (
    <OwnerOnly>
      <>
        <SettingsPageHeader title="People and roles" />
        <Suspense fallback={<SectionShape label="People" rows={3} className="xl:mr-[calc(50%+0.75rem)]" />}>
          <PeopleLists />
        </Suspense>
      </>
    </OwnerOnly>
  );
}
