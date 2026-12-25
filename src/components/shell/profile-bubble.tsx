"use client";

import { SignOutButton, useClerk } from "@clerk/nextjs";
import Link from "next/link";
import { useState } from "react";
import { getIcon } from "@/components/shell/icons";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export type Profile = {
  name: string | null;
  email: string;
  role: "Owner" | "Shared" | "Waiting";
  /** The hub lets this person in, so they have their own Notifications page. */
  notifications: boolean;
};

/** Two letters for the round button: from the name, or else the email address. */
export function initialsOf(name: string | null, email: string): string {
  const words = (name?.trim() || email.split("@")[0]).split(/[\s._-]+/).filter(Boolean);
  const letters = words.length > 1 ? words[0][0] + words[words.length - 1][0] : (words[0] ?? "").slice(0, 2);
  return letters.toUpperCase();
}

const BellIcon = getIcon("bell");
const SettingsIcon = getIcon("settings");
const SignOutIcon = getIcon("signout");
const row = "flex min-h-[2.875rem] w-full items-center gap-3 rounded-xl px-2.5 text-left text-sm outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring";

/**
 * Your profile bubble, top right on every page (C316, C319): who you are (opening your account), then
 * Notifications, Settings (owners) and Sign out.
 */
export function ProfileBubble({ profile }: { profile: Profile }) {
  const clerk = useClerk();
  const [open, setOpen] = useState(false);
  const initials = initialsOf(profile.name, profile.email);
  const close = () => setOpen(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger aria-label="Your account" className="flex size-10 shrink-0 items-center justify-center rounded-full border border-input bg-raised font-mono text-xs font-medium tracking-wide outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:size-11">
        {initials}
      </PopoverTrigger>
      <PopoverContent align="end" arrow={false} className="w-[min(calc(100vw-1.5rem),18.75rem)] rounded-[1.25rem]">
        <button
          type="button"
          onClick={() => {
            close();
            clerk.openUserProfile();
          }}
          aria-label="Manage your account"
          className="mb-1.5 flex w-full items-center gap-3 rounded-t-xl border-b p-2 pb-3 text-left outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span aria-hidden className="flex size-[2.625rem] shrink-0 items-center justify-center rounded-full border border-input bg-raised font-mono text-xs font-medium">
            {initials}
          </span>
          <span className="flex min-w-0 flex-col">
            {profile.name ? <span className="truncate text-sm font-semibold">{profile.name}</span> : null}
            <span className="truncate text-xs text-muted-foreground">{profile.email}</span>
          </span>
          <span className="ml-auto rounded-full border px-2 py-0.5 font-mono text-[0.625rem] tracking-widest text-muted-foreground">{profile.role}</span>
        </button>
        {profile.notifications ? (
          <Link href="/notifications" onClick={close} className={row}>
            <BellIcon className="size-5" />
            Notifications
          </Link>
        ) : null}
        {profile.role === "Owner" ? (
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
      </PopoverContent>
    </Popover>
  );
}
