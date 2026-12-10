import { requirePage } from "@/lib/auth";
import { getRules } from "@/features/settings/queries";
import type { Metadata } from "next";
import { Suspense } from "react";
import { ReminderList } from "@/components/reminders/reminder-list";
import { ReminderStrip } from "@/components/reminders/reminder-strip";
import { EmptyState, PageHeader } from "@/components/shell/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { appConfig } from "@/config/app.config";
import { groupByLevel, type ReminderLevel } from "@/features/reminders/engine";
import { getReminders } from "@/features/reminders/load";
import { reminderStrip } from "@/features/reminders/strip";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Reminders" };

const groupTitles: Record<ReminderLevel, string> = {
  overdue: "Overdue",
  today: "Today",
  soon: "Next 7 days",
  upcoming: "Next 30 days",
};
const groupOrder: ReminderLevel[] = ["overdue", "today", "soon", "upcoming"];

async function Reminders() {
  await requirePage({ area: "reminders", level: "see" });
  const { today, results, failedSources } = await getReminders();
  const groups = groupByLevel(results);
  const visibleGroups = groupOrder.filter((level) => groups[level].length > 0);
  const { leadDays } = await getRules();
  const strip = reminderStrip(results, today);

  return (
    <>
      {failedSources.length > 0 ? (
        <p role="alert" className="text-sm text-destructive">
          Couldn&apos;t load reminders from: {failedSources.join(", ")}. The
          rest are shown below.
        </p>
      ) : null}

      <div className="flex flex-col gap-6">
        <div className="order-2 md:order-1"><ReminderStrip strip={strip} /></div>
        {results.length === 0 ? (
          <div className="order-1 md:order-2">
            <EmptyState
              title="Nothing due"
              hint={`Nothing is overdue or due within ${Math.max(...leadDays)} days. Tasks with a due date appear here as the date gets close.`}
            />
          </div>
        ) : (
          // The groups sit side by side when there is room, so the page uses its width (issue #159).
          <div className="order-1 @container md:order-2">
            <div className={`grid items-start gap-6 ${visibleGroups.length === 3 ? "@[66rem]:grid-cols-3" : "@4xl:grid-cols-2 @[110rem]:grid-cols-3"}`}>
              {visibleGroups.map((level) => (
                  <section
                    key={level}
                    aria-labelledby={`g-${level}`}
                    className="flex min-w-0 flex-col gap-2"
                  >
                    <h2
                      id={`g-${level}`}
                      className={`flex items-center justify-between border-b border-border pb-2 text-base font-semibold tracking-tight ${level === "overdue" ? "text-status-overdue" : "text-foreground"}`}
                    >
                      <span>{groupTitles[level]}</span><span className="font-mono text-xs font-normal tabular-nums text-muted-foreground">{groups[level].length}</span>
                    </h2>
                    <ReminderList results={groups[level]} />
                  </section>
                ))}
            </div>
          </div>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        Today is {formatDate(today)} ({appConfig.timeZone}). Items are flagged{" "}
        {leadDays.filter((d) => d > 0).join(", ")} days before the due date and
        on the day; overdue items stay until done.
      </p>
    </>
  );
}

export default function RemindersPage() {
  return (
    <>
      <PageHeader
        title="Reminders"
        description="Everything overdue or coming up soon, across all modules."
      />
      <Suspense
        fallback={<div role="status" aria-label="Loading reminders" className="flex flex-col gap-4"><Skeleton className="h-24 rounded-3xl" /><div className="grid gap-4 md:grid-cols-2"><Skeleton className="h-36 rounded-2xl" /><Skeleton className="h-36 rounded-2xl" /></div></div>}
      >
        <Reminders />
      </Suspense>
    </>
  );
}
