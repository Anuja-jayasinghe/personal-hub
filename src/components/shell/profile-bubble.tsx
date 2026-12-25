"use client";

import { Popover } from "@base-ui/react/popover";
import { SignOutButton, useClerk } from "@clerk/nextjs";
import { Lock, Pencil } from "lucide-react";
import Link from "next/link";
import { useOptimistic, useState, useTransition, type ReactNode } from "react";
import { AvatarFace } from "@/components/avatars/avatar-face";
import { headerCard } from "@/components/shell/header-card";
import { getIcon } from "@/components/shell/icons";
import { setAvatar } from "@/features/people/avatar-actions";
import { ADMIN_AVATAR, AVATAR_KEYS, AVATARS, type AvatarKey } from "@/features/people/avatars";

export type Profile = {
  name: string | null;
  email: string;
  role: "Owner" | "Shared" | "Waiting";
  avatar: AvatarKey;
};

const SettingsIcon = getIcon("settings");
const SignOutIcon = getIcon("signout");
const row = "flex min-h-[2.875rem] w-full items-center gap-3 rounded-xl px-2.5 text-left text-sm outline-none hover:bg-foreground/7 focus-visible:ring-2 focus-visible:ring-ring";
const ring = "rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-popover";

/** One side of the card: the menu or the characters. The card's height glides from one to the other. */
function Side({ shown, children }: { shown: boolean; children: ReactNode }) {
  return (
    <div inert={!shown} className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.2,0.9,0.2,1)] motion-reduce:transition-none ${shown ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}

/** All the characters (C466). The admin's own stands apart at the end, locked for everyone else. */
function Faces({ mine, owner, pick, done, error }: { mine: AvatarKey; owner: boolean; pick: (key: AvatarKey) => void; done: () => void; error: string | null }) {
  const face = (key: AvatarKey, label: string) => (
    <button key={key} type="button" aria-label={label} title={label} aria-pressed={mine === key} onClick={() => pick(key)} className={`${ring} p-[0.1875rem] transition-shadow aria-pressed:shadow-[0_0_0_2px_var(--foreground)] active:scale-95`}>
      <AvatarFace avatar={key} className="size-[3.375rem] border border-foreground/15" />
    </button>
  );
  return (
    <div className="p-1.5">
      <div className="flex items-center justify-between pb-1">
        <p className="pl-1 text-sm font-semibold">Pick your face</p>
        <button type="button" onClick={done} className="min-h-11 rounded-xl px-2.5 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
          Done
        </button>
      </div>
      <div role="group" aria-label="Characters" className="grid grid-cols-4 justify-items-center gap-y-2.5">
        {AVATAR_KEYS.map((key) => face(key, AVATARS[key]))}
      </div>
      <div className="mt-3 flex items-center gap-3 border-t pt-3 pl-0.5">
        {owner ? (
          face(ADMIN_AVATAR, "The hub, the admin's own")
        ) : (
          <span className="p-[0.1875rem]">
            <AvatarFace avatar={ADMIN_AVATAR} className="size-[3.375rem] border border-foreground/15 brightness-60 grayscale" />
          </span>
        )}
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-sm font-semibold">The hub</span>
          <span className="text-xs text-muted-foreground">{owner ? "Only yours, as the admin" : "Only for the admin"}</span>
        </span>
        {owner ? null : <Lock role="img" aria-label="Locked" aria-hidden={false} className="mr-2 size-4 text-muted-foreground" />}
      </div>
      {error ? (
        <p role="alert" className="px-1 pt-2 text-xs text-status-overdue">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Your profile bubble, top right on every page (C316, C319): your character (C466), who you are (opening your account),
 * then Settings (everyone who has been let in) and Sign out. A glass card that grows out of the button, as the bell's
 * beside it does (C461, C465). Pressing the character shows them all in the same card.
 */
export function ProfileBubble({ profile }: { profile: Profile }) {
  const clerk = useClerk();
  const [open, setOpen] = useState(false);
  const [picking, setPicking] = useState(false);
  const [avatar, show] = useOptimistic(profile.avatar);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const close = () => setOpen(false);
  const waiting = profile.role === "Waiting";

  const pick = (key: AvatarKey) => {
    if (key === avatar) return;
    setError(null);
    // It changes at once and goes back if the save fails.
    startTransition(async () => {
      show(key);
      const res = await setAvatar(key).catch(() => ({ ok: false, error: "Could not save. Please try again." }));
      if (!res.ok) setError(res.error ?? "Could not save.");
    });
  };

  const big = <AvatarFace avatar={avatar} className="size-14 border border-input" />;
  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setPicking(false);
          setError(null);
        }
        setOpen(next);
      }}
    >
      <Popover.Trigger aria-label="Your account" className="shrink-0 rounded-full border border-input outline-none transition-colors hover:border-foreground/40 focus-visible:ring-2 focus-visible:ring-ring data-popup-open:border-foreground/60">
        <AvatarFace avatar={avatar} near className="size-[2.375rem] pointer-coarse:size-[2.625rem]" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner align="end" side="bottom" sideOffset={8} collisionPadding={12} className="isolate z-50">
          {/* Grows from the middle of the round button above its right corner. */}
          <Popover.Popup aria-label="Your account" className={`max-h-(--available-height) w-[min(calc(100vw-1.5rem),18.75rem)] origin-[calc(100%-1.25rem)_-0.5rem] overflow-y-auto overscroll-contain p-2 text-sm ${headerCard}`}>
            <Side shown={!picking}>
              <div className="mb-1.5 flex items-center gap-1 border-b p-1 pb-2">
                {waiting ? (
                  <span className="p-1">{big}</span>
                ) : (
                  <button type="button" aria-label="Change your face" onClick={() => setPicking(true)} className={`${ring} relative m-1 shrink-0 active:scale-95`}>
                    {big}
                    <span aria-hidden className="absolute -right-0.5 -bottom-0.5 grid size-5 place-items-center rounded-full bg-foreground text-background">
                      <Pencil className="size-2.5" strokeWidth={2.6} />
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    close();
                    clerk.openUserProfile();
                  }}
                  aria-label="Manage your account"
                  className="flex min-h-14 min-w-0 flex-1 flex-col justify-center gap-0.5 rounded-xl px-2 text-left outline-none hover:bg-foreground/7 focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {/* The address has the whole width under the name and the tag, so one of a usual length is not cut off. */}
                  <span className="flex items-center gap-2">
                    <span className={`min-w-0 flex-1 ${profile.name ? "truncate text-sm font-semibold" : "text-xs break-all text-muted-foreground"}`}>{profile.name ?? profile.email}</span>
                    <span className="shrink-0 rounded-full border px-2 py-0.5 font-mono text-[0.625rem] tracking-widest text-muted-foreground">{profile.role}</span>
                  </span>
                  {profile.name ? <span className="text-xs break-all text-muted-foreground">{profile.email}</span> : null}
                </button>
              </div>
              {/* A shared person's Settings holds only What Home shows (C200). On a phone both reach it from More. */}
              {waiting ? null : (
                <Link href="/settings" onClick={close} className={`${row} max-md:hidden`}>
                  <SettingsIcon className="size-5" />
                  Settings
                </Link>
              )}
              <SignOutButton>
                <button type="button" className={`${row} text-destructive`}>
                  <SignOutIcon className="size-5" />
                  Sign out
                </button>
              </SignOutButton>
            </Side>
            {waiting ? null : (
              <Side shown={picking}>
                <Faces mine={avatar} owner={profile.role === "Owner"} pick={pick} done={() => setPicking(false)} error={error} />
              </Side>
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
