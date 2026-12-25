"use client";

import { Popover } from "@base-ui/react/popover";
import { SignOutButton, useClerk } from "@clerk/nextjs";
import Link from "next/link";
import { useState } from "react";
import { headerCard } from "@/components/shell/header-card";
import { getIcon } from "@/components/shell/icons";

export type Profile = {
  name: string | null;
  email: string;
  role: "Owner" | "Shared" | "Waiting";
};

/** Two letters for the round button: from the name, or else the email address. */
export function initialsOf(name: string | null, email: string): string {
  const words = (name?.trim() || email.split("@")[0]).split(/[\s._-]+/).filter(Boolean);
  const letters = words.length > 1 ? words[0][0] + words[words.length - 1][0] : (words[0] ?? "").slice(0, 2);
  return letters.toUpperCase();
}

const SettingsIcon = getIcon("settings");
const SignOutIcon = getIcon("signout");
const row = "flex min-h-[2.875rem] w-full items-center gap-3 rounded-xl px-2.5 text-left text-sm outline-none hover:bg-foreground/7 focus-visible:ring-2 focus-visible:ring-ring";

/**
 * Your profile bubble, top right on every page (C316, C319): who you are (opening your account), then
 * Settings (everyone who has been let in) and Sign out. A glass card that grows out of your initials, as the bell's beside it does (C461, C465).
 */
export function ProfileBubble({ profile }: { profile: Profile }) {
  const clerk = useClerk();
  const [open, setOpen] = useState(false);
  const initials = initialsOf(profile.name, profile.email);
  const close = () => setOpen(false);

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger aria-label="Your account" className="flex size-10 shrink-0 items-center justify-center rounded-full border border-input bg-raised font-mono text-xs font-medium tracking-wide outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring data-popup-open:bg-secondary pointer-coarse:size-11">
        {initials}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner align="end" side="bottom" sideOffset={8} collisionPadding={12} className="isolate z-50">
          {/* Grows from the middle of the round button above its right corner. */}
          <Popover.Popup aria-label="Your account" className={`w-[min(calc(100vw-1.5rem),18.75rem)] origin-[calc(100%-1.25rem)_-0.5rem] p-2 text-sm ${headerCard}`}>
            <button
              type="button"
              onClick={() => {
                close();
                clerk.openUserProfile();
              }}
              aria-label="Manage your account"
              className="mb-1.5 flex w-full items-center gap-3 rounded-t-2xl border-b p-2 pb-3 text-left outline-none hover:bg-foreground/7 focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span aria-hidden className="flex size-[2.625rem] shrink-0 items-center justify-center rounded-full border border-input bg-raised font-mono text-xs font-medium">
                {initials}
              </span>
              {/* The address has the whole width under the name and the tag, so one of a usual length is not cut off. */}
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="flex items-center gap-2">
                  <span className={`min-w-0 flex-1 ${profile.name ? "truncate text-sm font-semibold" : "text-xs break-all text-muted-foreground"}`}>{profile.name ?? profile.email}</span>
                  <span className="shrink-0 rounded-full border px-2 py-0.5 font-mono text-[0.625rem] tracking-widest text-muted-foreground">{profile.role}</span>
                </span>
                {profile.name ? <span className="text-xs break-all text-muted-foreground">{profile.email}</span> : null}
              </span>
            </button>
            {/* A shared person's Settings holds only What Home shows (C200). On a phone both reach it from More. */}
            {profile.role !== "Waiting" ? (
              <Link href="/settings" onClick={close} className={`${row} max-md:hidden`}>
                <SettingsIcon className="size-5" />
                Settings
              </Link>
            ) : null}
            <SignOutButton>
              <button type="button" className={`${row} text-destructive`}>
                <SignOutIcon className="size-5" />
                Sign out
              </button>
            </SignOutButton>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
