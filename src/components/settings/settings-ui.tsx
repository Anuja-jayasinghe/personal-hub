import Link from "next/link";
import type { CSSProperties } from "react";
import { Arrival } from "@/components/shared/arrival";
import motions from "@/components/shared/rise.module.css";
import { cn } from "@/lib/utils";

/**
 * Building blocks of the Settings pages (R.6; boards HSettings, HSettingsMore): a section with a mono
 * label, a card of rows, a row that links on, and a read-only value in Geist.
 */

/** The sections of Settings (board Sm, C315): a list that opens them. `key` names the summary under each row. */
export const SETTINGS_PAGES = [
  { key: "home", href: "/settings/home", label: "What Home shows" },
  { key: "reminders", href: "/settings/reminders", label: "Reminders" },
  { key: "notifications", href: "/settings/notifications", label: "Notifications" },
  { key: "meters", href: "/settings/meters", label: "Meters and rules" },
  { key: "backup", href: "/settings/backup", label: "Data and backup" },
  { key: "people", href: "/settings/people", label: "People and roles" },
] as const;

export type SettingsSummaries = Partial<Record<(typeof SETTINGS_PAGES)[number]["key"], string>>;

/**
 * `titled`: on a phone the page title already says `label`, so the heading shows only on a computer.
 * `action`: a button beside the heading, such as "+ Add".
 */
export function SettingsSection({ label, note, titled = false, action, children }: { label: string; note?: React.ReactNode; titled?: boolean; action?: React.ReactNode; children: React.ReactNode }) {
  const heading = <h2 className={`text-[0.9375rem] font-semibold ${titled ? "max-md:hidden" : ""}`}>{label}</h2>;
  return (
    <section aria-label={label} className="flex flex-col gap-2.5">
      {action ? (
        <div className="flex items-center justify-between gap-3">
          {heading}
          {action}
        </div>
      ) : (
        heading
      )}
      {note ? <p className="text-[0.78125rem] leading-snug text-muted-foreground">{note}</p> : null}
      {children}
    </section>
  );
}

/**
 * A section's page (C462): two columns beside the list where there is room for two, what you set on the left and
 * what it does on the right; one column on a phone and a small window. The columns rise in as the page opens.
 */
export function SettingsColumns({ children }: { children: React.ReactNode }) {
  return <Arrival className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-2 xl:items-start">{children}</Arrival>;
}

/** A group of sections inside SettingsColumns; `second` is the one that comes in after. */
export function SettingsColumn({ second = false, className, children }: { second?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <div style={{ "--i": second ? 2 : 0 } as CSSProperties} className={cn("flex min-w-0 flex-col gap-6", motions.rise, className)}>
      {children}
    </div>
  );
}

/** Around what a skeleton gives way to: it becomes clear instead of jumping in. */
export function Settle({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col gap-6 motion-safe:transition-opacity motion-safe:duration-300 motion-safe:starting:opacity-0">{children}</div>;
}

/** A card holding rows, each separated by a thin line. */
export function RowCard({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col divide-y divide-raised rounded-2xl border bg-card px-4">{children}</div>;
}

/** One row: a label with a hint underneath, and something on the right (a value, a state, an arrow). */
export function Row({
  label,
  hint,
  icon,
  end,
  href,
}: {
  label: React.ReactNode;
  hint?: React.ReactNode;
  icon?: React.ReactNode;
  end?: React.ReactNode;
  href?: string;
}) {
  const body = (
    <>
      {icon}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 py-3">
        <span className="text-sm">{label}</span>
        {hint ? <span className="text-xs text-muted-foreground">{hint}</span> : null}
      </span>
      {end}
      {href ? (
        <span aria-hidden className="text-quiet">
          ›
        </span>
      ) : null}
    </>
  );
  return href ? (
    <Link href={href} className="flex min-h-14 items-center gap-3 outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring">
      {body}
    </Link>
  ) : (
    <div className="flex min-h-14 items-center gap-3">{body}</div>
  );
}

/** A small mono tag on the right of a row ("2 METERS", "ON"). */
export function RowMeta({ children, tone = "label" }: { children: React.ReactNode; tone?: "label" | "blue" | "ok" | "quiet" }) {
  const colour = { label: "text-label", blue: "text-primary", ok: "text-status-ok", quiet: "text-label" }[tone];
  return <span className={`shrink-0 font-mono text-xs tracking-[0.08em] uppercase ${colour}`}>{children}</span>;
}
