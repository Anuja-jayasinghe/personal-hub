import Link from "next/link";
import { Archive, ArrowLeft, Bell, CarFront, FileCheck2, Gauge, ListChecks, ReceiptText, Settings2, ShieldCheck } from "lucide-react";
import { getAuthState } from "@/lib/auth";
import { allows } from "@/features/people/access";
import { Logo } from "@/components/brand/logo";
import { AccountMenu } from "@/components/shell/account-menu";

const pageIcons: Record<string, React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>> = {
  Electricity: Gauge,
  Vehicles: CarFront,
  "Bills & subscriptions": ReceiptText,
  "Archived bills": Archive,
  Cheques: FileCheck2,
  Warranties: ShieldCheck,
  Tasks: ListChecks,
  Reminders: Bell,
  Settings: Settings2,
};

/** The J mark on a phone (the rail carries it on desktop), linking to Home (S.1). */
export function PhoneMark() {
  return (
    <Link href="/" aria-label="hub, go to Home" className="hit-44 shrink-0 rounded-md pt-0.5 outline-none focus-visible:ring-2 focus-visible:ring-ring md:hidden">
      <Logo size={30} decorative />
    </Link>
  );
}

/**
 * Your profile circle, at the top right of every app page (S.1, owner's list items 9 and 10), with a
 * Notifications link in its menu for people the hub lets in (N.5, C144), the plain menu for visitors.
 * The session is read here directly, with no Suspense of its own: every page already sits inside the
 * (app) layout's Suspense and gate, which read the same memoised session, so nothing waits twice and the
 * avatar is drawn once, in one place, with no swap between two menus.
 */
export async function HeaderAccount() {
  const state = await getAuthState();
  const canSeeReminders = state.status === "ok" && allows(state.access, "reminders", "see");
  return (
    <span className="flex shrink-0 items-center gap-1.5">
      {canSeeReminders ? <Link href="/reminders" aria-label="Open reminders" title="Reminders" className="flex size-10 items-center justify-center rounded-full border border-border bg-card text-label outline-none transition-colors hover:bg-accent hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"><Bell aria-hidden className="size-[19px]" /></Link> : null}
      <AccountMenu notifications={state.status === "ok"} />
    </span>
  );
}

/**
 * A page's title row: the J mark on a phone, the page title, the page's
 * own buttons, and your profile circle at the far right, in the same place on every page.
 * `parent` adds the mono breadcrumb above the title on a sub-page ("/ Settings /"), linking back.
 */
export function PageHeader({
  title,
  description,
  parent,
  actions,
}: {
  title: string;
  description?: string;
  parent?: { href: string; label: string };
  /** Buttons for this page (e.g. "Add vehicle"), shown before the profile circle. */
  actions?: React.ReactNode;
}) {
  const Icon = pageIcons[title];
  return (
    <header className="flex flex-wrap items-start gap-3">
      <PhoneMark />
      {/* The title and its buttons wrap among themselves, so the profile stays at the top right. The title
          column has no min-w-0: it never gets narrower than its longest word, and a button that does not fit
          beside it moves to the next line instead of covering it. */}
      <div className="flex min-w-0 flex-1 flex-wrap items-start gap-3">
        <div className="flex flex-1 flex-col gap-1">
          {parent ? <Crumb parent={parent} /> : null}
          <h1 className="flex items-center gap-2.5 text-[1.75rem] leading-tight font-semibold tracking-tight md:text-3xl">
            {Icon ? <Icon aria-hidden className="size-5 shrink-0 text-primary" /> : null}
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

/** The row above a page that draws its own title (the vehicle page): the J mark, a breadcrumb back, the profile. */
export function PageTopBar({ parent }: { parent: { href: string; label: string } }) {
  return (
    <div className="flex items-center gap-3">
      <PhoneMark />
      <div className="min-w-0 flex-1">
        <Crumb parent={parent} />
      </div>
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
