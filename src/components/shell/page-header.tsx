import Link from "next/link";
import { ArrowLeft, ChevronLeft } from "lucide-react";
import { getAuthState, getFullName } from "@/lib/auth";
import { allows } from "@/features/people/access";
import { getIcon } from "@/components/shell/icons";
import { ProfileBubble, type Profile } from "@/components/shell/profile-bubble";

const BellIcon = getIcon("bell");

/**
 * The reminders shortcut and your profile bubble, at the top right of every app page (S.1, C319).
 * Signed-out demo visitors have no bubble. The session is read here directly, with no Suspense of its
 * own: every page already sits inside the (app) layout's Suspense and gate, which read the same
 * memoised session, so nothing waits twice.
 */
export async function HeaderAccount() {
  const state = await getAuthState();
  const canSeeReminders = state.status === "ok" && allows(state.access, "reminders", "see");
  const profile: Profile | null =
    state.status === "ok"
      ? { name: await getFullName(), email: state.email, role: state.access.owner ? "Owner" : "Shared", notifications: true }
      : state.status === "pending"
        ? { name: await getFullName(), email: state.email, role: "Waiting", notifications: false }
        : null;
  return (
    <span className="flex shrink-0 items-center gap-1.5">
      {canSeeReminders ? (
        <Link href="/reminders" aria-label="Open reminders" title="Reminders" className="flex size-10 items-center justify-center rounded-full border bg-card outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:size-11">
          <BellIcon className="size-5" />
        </Link>
      ) : null}
      {profile ? <ProfileBubble profile={profile} /> : null}
    </span>
  );
}

/**
 * A page's title row: the page title, the page's
 * own buttons, and your profile circle at the far right, in the same place on every page.
 * `parent` adds the mono breadcrumb above the title on a sub-page ("/ Settings /"), linking back.
 */
export function PageHeader({
  title,
  description,
  parent,
  actions,
  back,
  stamp,
}: {
  title: string;
  /** The day in small mono above the title, as on Home ("WED 23 DEC", from `dayStamp`). */
  stamp?: string;
  description?: string;
  parent?: { href: string; label: string };
  /** On a phone, a round back button before the title, in place of the breadcrumb (boards Sm). */
  back?: { href: string; label: string };
  /** Buttons for this page (e.g. "Add vehicle"), shown before the profile circle. */
  actions?: React.ReactNode;
}) {
  return (
    <header className={`flex flex-wrap items-start gap-3 ${stamp ? "md:pb-2" : ""}`}>
      {back ? (
        <Link href={back.href} aria-label={`Back to ${back.label}`} className="flex size-11 shrink-0 items-center justify-center rounded-full border bg-card outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring md:hidden">
          <ArrowLeft aria-hidden className="size-4" />
        </Link>
      ) : null}
      {/* The title and its buttons wrap among themselves, so the profile stays at the top right. The title
          column has no min-w-0: it never gets narrower than its longest word, and a button that does not fit
          beside it moves to the next line instead of covering it. */}
      <div className="flex min-w-0 flex-1 flex-wrap items-start gap-3">
        <div className="flex flex-1 flex-col gap-1">
          {parent ? (
            // The round button stands in for the breadcrumb on a phone.
            <div className={back ? "hidden md:block" : undefined}>
              <Crumb parent={parent} />
            </div>
          ) : null}
          {stamp ? <p className="-mb-1 font-mono md:-mb-0.5 text-xs font-medium tracking-[0.08em] text-muted-foreground uppercase">{stamp}</p> : null}
          <h1 className={`flex items-center text-2xl font-semibold ${stamp ? "" : "min-h-11 leading-tight"}`}>
            {title}
          </h1>
          {description ? <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">{description}</p> : null}
        </div>
        {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
      </div>
      <HeaderAccount />
    </header>
  );
}

function Crumb({ parent }: { parent: { href: string; label: string } }) {
  return (
    <p className="text-sm text-muted-foreground">
      <Link href={parent.href} className="hit-44 inline-flex items-center gap-1 rounded-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
        <ArrowLeft aria-hidden className="size-3.5" />
        <span>{parent.label}</span>
      </Link>{" "}
    </p>
  );
}

/** The row above a page that draws its own title (the vehicle page): a breadcrumb back and the profile. */
export function PageTopBar({ parent, actions }: { parent: { href: string; label: string }; actions?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-1.5 md:gap-3">
      <div className="min-w-0 flex-1">
        {/* With buttons in the row, a phone has no room for the words: a round back button instead. */}
        {actions ? (
          <Link href={parent.href} aria-label={parent.label} className="flex size-11 items-center justify-center rounded-full border bg-card outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring md:hidden">
            <ChevronLeft aria-hidden className="size-4" />
          </Link>
        ) : null}
        <div className={actions ? "hidden md:block" : undefined}>
          <Link href={parent.href} className="hit-44 inline-flex items-center gap-1.5 rounded-sm font-mono text-[0.8125rem] text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
            <ChevronLeft aria-hidden className="size-3.5" />
            {parent.label}
          </Link>
        </div>
      </div>
      {actions}
      <HeaderAccount />
    </div>
  );
}

export function EmptyState({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="rounded-lg border border-dashed p-6 text-center">
      <p className="font-medium">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{hint}</p>
    </div>
  );
}
