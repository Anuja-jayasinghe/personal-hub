"use client";

import { ChevronDown, ChevronRight, Plus } from "lucide-react";
import { useActionState, useOptimistic, useRef, useState, useTransition, type ReactNode } from "react";
import { AvatarFace } from "@/components/avatars/avatar-face";
import { SwitchTrack } from "@/components/settings/switch-track";
import { GlidePill, useGlide } from "@/components/shared/glide";
import { HoldButton } from "@/components/shared/hold-button";
import { HOLD_SECONDS } from "@/components/shared/hold";
import { SaveButton } from "@/components/shared/save-button";
import { SheetButton, SheetPanel } from "@/components/shared/sheet-button";
import { SubmitButton } from "@/components/shared/submit-button";
import { useSaveForm } from "@/components/shared/use-save-form";
import { Input } from "@/components/ui/input";
import { addPerson, removePerson, setAccess, setPersonNotifications, setPersonStatus } from "@/features/people/actions";
import { AREAS, EVERYONE, type Area, type Level } from "@/features/people/access";
import type { AvatarKey } from "@/features/people/avatars";
import { summariseAccess } from "@/features/people/access-summary";
import { INVITE_PRESETS, DEFAULT_PRESET, presetFor } from "@/features/people/invite-presets";
import { resendInvitation, inviteSomeone, withdrawInvitation } from "@/features/people/invitation-actions";
import type { InviteView } from "@/features/people/invite-status";
import { initialActionState } from "@/features/shared/types";

/** Add someone by email, without sending anything (S.8, C114): they can use the hub once they sign in, seeing only what you give them. */
function AddPersonForm() {
  const { formRef, formProps, state, phase, error, finish } = useSaveForm(addPerson, { stays: "empty" });
  return (
    <form ref={formRef} {...formProps} className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] sm:items-end">
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="text-muted-foreground">Their email address</span>
          <Input name="email" type="email" required placeholder="name@example.com" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="text-muted-foreground">Name (optional)</span>
          <Input name="name" maxLength={80} placeholder="e.g. Thaththa" />
        </label>
        <SaveButton type="submit" phase={phase} busyLabel="Adding…" doneLabel="Added" onSaved={finish} className="h-11 text-sm sm:w-32">
          Add person
        </SaveButton>
      </div>
      <p className="text-xs text-muted-foreground">Nothing is sent. They sign in with this address (Google or an email code) and see nothing until you give them a section.</p>
      {error ? (
        <p role="alert" className="text-sm text-status-overdue">
          {error}
        </p>
      ) : state.ok ? (
        <p role="status" className="text-sm text-status-ok">
          Added. Now choose what they can see.
        </p>
      ) : null}
    </form>
  );
}

const CHOICES: { value: Level | "hidden"; label: string }[] = [
  { value: "hidden", label: "Hidden" },
  { value: "see", label: "Read only" },
  { value: "edit", label: "Edit" },
];

/** Hidden / Read only / Edit for one section; the highlight glides to the one picked (C473). */
function AccessChoice({ area, current, onChoose }: { area: (typeof AREAS)[number]; current: Level | "hidden"; onChoose: (area: Area, value: Level | "hidden") => void }) {
  const row = useGlide<HTMLSpanElement>(current);
  return (
    <span ref={row} role="radiogroup" aria-label={`${area.label} access`} className="isolate grid w-full grid-cols-3 gap-1 rounded-xl bg-deepest p-1 ring-1 ring-border sm:w-auto">
      {CHOICES.map((c) => {
        const on = current === c.value;
        return (
          <button
            key={c.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => (on ? null : onChoose(area.key, c.value))}
            className={`relative min-h-11 rounded-lg px-2.5 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8 ${on ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            <GlidePill id={c.value} on={on} className={c.value === "hidden" ? "bg-raised" : "bg-accent ring-1 ring-primary/45"} />
            {c.label}
          </button>
        );
      })}
    </span>
  );
}

/**
 * A row per section with Hidden / Read only / Edit (S.8, C114; board HAdmin). Edit permits all actions
 * in that section, including adding, changing and deleting. It only reports the tap: the caller decides what to do
 * with it (save it for a person, or hold it in the Invite form).
 */
function AccessLevelsGrid({ levels, onChoose, error, busy }: { levels: Partial<Record<Area, Level>>; onChoose: (area: Area, value: Level | "hidden") => void; error?: string | null; busy?: boolean }) {
  return (
    <div className="flex flex-col divide-y divide-raised" aria-busy={busy}>
      {AREAS.map((a) => {
        const always = EVERYONE[a.key] !== undefined;
        const current = levels[a.key] ?? "hidden";
        return (
          <div key={a.key} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2.5">
            <span className="flex min-w-48 flex-1 flex-col">
              <span className="text-sm font-semibold">{a.label}</span>
              <span className="text-xs text-muted-foreground">{a.hint}</span>
            </span>
            {always ? (
              <span className="text-xs text-muted-foreground">Everyone has this</span>
            ) : (
              <AccessChoice area={a} current={current} onChoose={onChoose} />
            )}
          </div>
        );
      })}
      {error ? (
        <p role="alert" className="pt-2 text-sm text-status-overdue">
          {error}
        </p>
      ) : null}
    </div>
  );
}

const withLevel = (levels: Partial<Record<Area, Level>>, area: Area, value: Level | "hidden") => {
  const next = { ...levels };
  if (value === "hidden") delete next[area];
  else next[area] = value;
  return next;
};

/** One person's access: a tap saves that section straight away. */
function AccessGrid({ personId, grants }: { personId: string; grants: Partial<Record<Area, Level>> }) {
  const [levels, setLevels] = useState<Partial<Record<Area, Level>>>(grants);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const choose = (area: Area, value: Level | "hidden") =>
    startTransition(async () => {
      const before = levels;
      setLevels((l) => withLevel(l, area, value));
      const fd = new FormData();
      fd.set("personId", personId);
      fd.set("area", area);
      fd.set("level", value);
      const res = await setAccess(fd);
      if (!res.ok) {
        setLevels(before);
        setError(res.error ?? "Could not save.");
      } else setError(null);
    });

  return <AccessLevelsGrid levels={levels} onChoose={choose} error={error} busy={pending} />;
}

/**
 * Invite someone (issue #236): their email, what they will be able to do, and Send. The access is chosen
 * BEFORE sending, from a few presets, with the full grid tucked away under "Customise access". The words
 * under the presets say, in plain language, exactly what the person will get.
 */
function InviteForm() {
  // After a saved invitation the form is ready for the next person (the access choice stays).
  const { formRef, formProps, state, phase, error, finish } = useSaveForm(inviteSomeone, { stays: "empty" });
  const [levels, setLevels] = useState<Partial<Record<Area, Level>>>(DEFAULT_PRESET.grants);
  const selected = presetFor(levels);
  const summary = summariseAccess(levels);

  return (
    <form ref={formRef} {...formProps} className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="text-muted-foreground">Their email address</span>
          <Input name="email" type="email" required placeholder="name@example.com" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" className="h-11" />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="text-muted-foreground">Name (optional)</span>
          <Input name="name" maxLength={80} placeholder="e.g. Thaththa" autoComplete="off" className="h-11" />
        </label>
      </div>

      <fieldset className="flex flex-col gap-2.5">
        <legend className="mb-2.5 text-sm text-muted-foreground">What can they do?</legend>
        <div role="radiogroup" aria-label="Access" className="flex flex-wrap gap-2">
          {INVITE_PRESETS.map((p) => {
            const on = selected?.id === p.id;
            return (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setLevels(p.grants)}
                className={`min-h-11 rounded-full border px-4 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  on ? "border-primary/60 bg-accent text-foreground" : "border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {p.label}
              </button>
            );
          })}
          {selected ? null : <span className="inline-flex min-h-11 items-center rounded-full border border-primary/60 bg-accent px-4 text-sm font-medium">Custom</span>}
        </div>
        <p className="text-sm">
          {summary.length > 0 ? (
            summary.map((line, i) => (
              <span key={line}>
                {i > 0 ? <span className="text-muted-foreground"> · </span> : null}
                {line}
              </span>
            ))
          ) : (
            <span className="text-status-overdue">Choose at least one section.</span>
          )}
        </p>
        {selected ? <p className="text-xs text-muted-foreground">{selected.hint}</p> : null}
      </fieldset>

      <details className="group rounded-xl border border-border bg-deepest/40 px-3 dark:border-raised">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
          Customise access
          <ChevronDown aria-hidden className="size-4 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none" />
        </summary>
        <div className="pb-2">
          <AccessLevelsGrid levels={levels} onChoose={(area, value) => setLevels((l) => withLevel(l, area, value))} />
        </div>
      </details>

      {AREAS.map((a) => (
        <input key={a.key} type="hidden" name={`access:${a.key}`} value={levels[a.key] ?? "hidden"} />
      ))}

      <div className="flex flex-col gap-2">
        <SaveButton type="submit" phase={phase} busyLabel="Sending…" disabled={summary.length === 0} onSaved={finish}>
          Send invitation
        </SaveButton>
        <p className="text-xs text-muted-foreground">They get an email with a sign-up link that works for 14 days. Nothing is shared until they sign up with that address.</p>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-status-overdue">
          {error}
        </p>
      ) : state.notice ? (
        <p role="status" className="text-sm text-status-ok">
          {state.notice}
        </p>
      ) : null}
    </form>
  );
}

/** "+ Invite" beside the people (C462): the invitation, and under it the quiet way without an email. */
export function InviteButton() {
  return (
    <SheetButton
      label={
        <>
          <Plus aria-hidden className="size-4" /> Invite<span className="sr-only"> someone</span>
        </>
      }
      title="Invite someone"
      crumb="/ People / Invite"
      bare
      grow
      plus={false}
      variant="default"
      className="min-h-11 rounded-[0.875rem]"
    >
      <div className="flex flex-col gap-5">
        <InviteForm />
        <details className="group/add border-t border-raised">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-sm text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
            Add without an email
            <ChevronDown aria-hidden className="size-4 transition-transform group-open/add:rotate-180 motion-reduce:transition-none" />
          </summary>
          <AddPersonForm />
        </details>
      </div>
    </SheetButton>
  );
}

const dataOf = (id: string, more: Record<string, string> = {}) => {
  const fd = new FormData();
  for (const [name, value] of Object.entries({ id, ...more })) fd.set(name, value);
  return fd;
};

/** What a row of the list needs of a person. */
export type PersonRow = {
  id: string;
  email: string;
  name: string | null;
  /** Their character; their initials stand in until their first visit. */
  avatar: AvatarKey | null;
  /** The small line under the name. */
  line: string;
  /** What stands at the end of the row: "4 of 7", "Invited". */
  tag: string;
  grants: Partial<Record<Area, Level>>;
};

/** Two letters for the round mark: from the name, or from the address. */
function initials({ name, email }: PersonRow): string {
  const words = (name ?? email.split("@")[0]).split(/[\s._-]+/).filter(Boolean);
  return ((words[0]?.[0] ?? "") + (words[1]?.[0] ?? words[0]?.[1] ?? "")).toUpperCase();
}

function PersonMark({ text }: { text: string }) {
  return (
    <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full border bg-raised font-mono text-[0.6875rem]">
      {text}
    </span>
  );
}

/** One person: the whole row opens their sheet, which grows out of it (C462). */
function PersonSheet({ person, children }: { person: PersonRow; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const row = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={row} type="button" onClick={() => setOpen(true)} className="flex min-h-16 min-w-0 flex-1 items-center gap-3 rounded-md py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
        {person.avatar ? <AvatarFace avatar={person.avatar} near className="size-9 border" /> : <PersonMark text={initials(person)} />}
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-medium">{person.name ?? person.email}</span>
          <span className="text-xs text-muted-foreground">{person.line}</span>
        </span>
        <span className="shrink-0 font-mono text-[0.6875rem] text-muted-foreground">{person.tag}</span>
        <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      </button>
      <SheetPanel open={open} onOpenChange={setOpen} title={person.name ?? person.email} crumb={`/ People / ${person.id}`} bare growFrom={row}>
        {(close) => (
          <div className="flex flex-col gap-4">
            {person.name ? <p className="-mt-3 text-[0.8125rem] break-all text-muted-foreground">{person.email}</p> : null}
            {children(close)}
          </div>
        )}
      </SheetPanel>
    </>
  );
}

/** Someone who is in: what they may see, their notifications (N.5, C144), and at the foot Block and Remove. */
export function ActivePerson({ person, notifications, devices }: { person: PersonRow; notifications: boolean; devices: number }) {
  const [on, setOn] = useOptimistic(notifications);
  const [busy, startTransition] = useTransition();
  return (
    <PersonSheet person={person}>
      {(close) => (
        <>
          <AccessGrid personId={person.id} grants={person.grants} />
          <button
            type="button"
            role="switch"
            aria-checked={on}
            disabled={busy}
            onClick={() =>
              startTransition(async () => {
                setOn(!on);
                await setPersonNotifications(dataOf(person.id, { enabled: String(!on) }));
              })
            }
            className="flex min-h-14 items-center gap-3 border-y border-raised py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-sm font-semibold">Notifications</span>
              <span className="text-xs text-muted-foreground">
                Pushes only, for what they can see. {devices === 0 ? "No device yet." : `${devices} ${devices === 1 ? "device" : "devices"}.`}
              </span>
            </span>
            <SwitchTrack on={on} />
          </button>
          <HoldButton label="Hold to block" doneLabel="Blocked" seconds={HOLD_SECONDS.undoable} disabled={busy} onDone={() => startTransition(async () => { await setPersonStatus(dataOf(person.id, { status: "blocked" })); close(); })} />
          <RemovePerson id={person.id} close={close} />
        </>
      )}
    </PersonSheet>
  );
}

/** Remove: they and their access go; signing in again puts them back among those who wait. */
export function RemovePerson({ id, close }: { id: string; close?: () => void }) {
  const [busy, startTransition] = useTransition();
  return (
    <div className="flex flex-col gap-2">
      <HoldButton label="Hold to remove" doneLabel="Removed" seconds={HOLD_SECONDS.forGood} disabled={busy} className="border-status-overdue/45" onDone={() => startTransition(async () => { await removePerson(dataOf(id)); close?.(); })} />
      <p className="text-xs text-muted-foreground">Removing takes their access with it. If they sign in again they wait for your approval.</p>
    </div>
  );
}

/** Someone invited who has not signed up (issue #236): Resend on the row; how it stands, their access and Withdraw in the sheet. */
export function InvitedPerson({ person, invite }: { person: PersonRow; invite: InviteView }) {
  const [resent, resend] = useActionState(resendInvitation, initialActionState);
  const [withdrawn, setWithdrawn] = useState<string>();
  const [busy, startTransition] = useTransition();
  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-2">
        <PersonSheet person={person}>
          {(close) => (
            <>
              <p className="text-[0.8125rem] text-muted-foreground">
                {invite.line} · {invite.opened}
              </p>
              <AccessGrid personId={person.id} grants={person.grants} />
              <HoldButton
                label="Hold to withdraw"
                doneLabel="Withdrawn"
                seconds={HOLD_SECONDS.undoable}
                disabled={busy}
                className="border-status-overdue/45"
                onDone={() =>
                  startTransition(async () => {
                    const res = await withdrawInvitation(initialActionState, dataOf(person.id));
                    if (res.ok) close();
                    else setWithdrawn(res.error ?? "Could not withdraw it.");
                  })
                }
              />
              {withdrawn ? (
                <p role="alert" className="text-sm text-status-overdue">
                  {withdrawn}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">Withdrawing deletes the invitation. Nothing was shared yet.</p>
              )}
            </>
          )}
        </PersonSheet>
        <form action={resend}>
          <input type="hidden" name="id" value={person.id} />
          <SubmitButton variant={invite.ended ? "default" : "outline"} pendingLabel="Sending…" disabled={!invite.canResend}>
            Resend
          </SubmitButton>
        </form>
      </div>
      {resent.error ?? resent.notice ? (
        <p role={resent.error ? "alert" : "status"} className={`pb-3 text-xs ${resent.error ? "text-status-overdue" : "text-status-ok"}`}>
          {resent.error ?? resent.notice}
        </p>
      ) : !invite.canResend && invite.resendNote ? (
        <p className="pb-3 text-xs text-muted-foreground">{invite.resendNote}</p>
      ) : null}
    </div>
  );
}
