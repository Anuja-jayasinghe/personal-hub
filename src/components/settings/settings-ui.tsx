import Link from "next/link";

/**
 * Building blocks of the Settings pages (R.6; boards HSettings, HSettingsMore): a section with a mono
 * label, a card of rows, a row that links on, and a read-only value in Geist.
 */

/** The sections of Settings (board Sm, C315): a list that opens them. `key` names the summary under each row. */
export const SETTINGS_PAGES = [
  { key: "reminders", href: "/settings/reminders", label: "Reminders" },
  { key: "home", href: "/settings/home", label: "On Home" },
  { key: "meters", href: "/settings/meters", label: "Meters and rules" },
  { key: "backup", href: "/settings/backup", label: "Data and backup" },
  { key: "people", href: "/settings/people", label: "People and roles" },
] as const;

export type SettingsSummaries = Partial<Record<(typeof SETTINGS_PAGES)[number]["key"], string>>;

export function SettingsSection({ label, note, children }: { label: string; note?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section aria-label={label} className="flex flex-col gap-3">
      <h2 className="text-base font-semibold tracking-tight">{label}</h2>
      {note ? <p className="-mt-1 text-xs text-muted-foreground">{note}</p> : null}
      {children}
    </section>
  );
}

/** A section's page is one column beside the list (board Sm). */
export function SettingsColumns({ children }: { children: React.ReactNode }) {
  return <div className="flex min-w-0 max-w-3xl flex-col gap-6">{children}</div>;
}

/** A group of sections inside SettingsColumns. */
export function SettingsColumn({ children }: { children: React.ReactNode }) {
  return <div className="flex min-w-0 flex-col gap-6">{children}</div>;
}

/** A card holding rows, each separated by a thin line. */
export function RowCard({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col divide-y divide-raised rounded-xl border bg-card px-4">{children}</div>;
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
        <span className="text-[15px] font-semibold">{label}</span>
        {hint ? <span className="text-[12.5px] text-muted-foreground">{hint}</span> : null}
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
