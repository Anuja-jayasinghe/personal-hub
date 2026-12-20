import { ArrowRight, Clock3, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { whenLabel, type NeedRow } from "@/features/home/home";

const SHOWN = 3;

/** The next actions on Home, ordered by their actual due state. */
export function NeedsPanel({ needs }: { needs: readonly NeedRow[] }) {
  if (needs.length === 0) return null;
  const shown = needs.slice(0, SHOWN);
  const more = needs.length - shown.length;
  return (
    <section aria-labelledby="needs-title" className="min-w-0">
      <div className="flex items-center justify-between gap-3 border-b border-border pb-2">
        <h2 id="needs-title" className="text-sm font-semibold">Needs attention</h2>
        <span className="text-xs text-muted-foreground">{needs.length}</span>
      </div>
      <ul className="divide-y divide-border">
        {shown.map((item) => {
          const late = item.daysUntil < 0;
          return (
            <li key={item.key}>
              <Link href={item.href} className="group flex min-h-12 items-center gap-3 py-2 outline-none focus-visible:ring-2 focus-visible:ring-ring">
                {late ? <TriangleAlert aria-hidden className="size-4 shrink-0 text-status-overdue" /> : <Clock3 aria-hidden className="size-4 shrink-0 text-status-soon" />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{item.label}</span>
                  <span className="mt-0.5 block truncate text-xs text-muted-foreground">{whenLabel(item.daysUntil, item.date)} · {item.sub}</span>
                </span>
                <ArrowRight aria-hidden className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              </Link>
            </li>
          );
        })}
      </ul>
      {more > 0 ? <Link href="/reminders" className="mt-2 inline-flex min-h-10 items-center text-sm font-medium text-primary hover:underline">View all {needs.length} reminders</Link> : null}
    </section>
  );
}
