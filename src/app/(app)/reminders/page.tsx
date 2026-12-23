import type { Metadata } from "next";
import { Suspense } from "react";
import { RemindersView } from "@/components/reminders/reminders-view";
import { EmptyState, PageHeader } from "@/components/shell/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { getRules } from "@/features/settings/queries";
import { groupByLevel, type ReminderLevel } from "@/features/reminders/engine";
import { getReminders } from "@/features/reminders/load";
import { reminderRow } from "@/features/reminders/rows";
import { reminderStrip } from "@/features/reminders/strip";
import { getAuthState, requirePage } from "@/lib/auth";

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
  const byLevel = groupByLevel(results);
  const groups = groupOrder.filter((level) => byLevel[level].length > 0).map((level) => ({ level, title: groupTitles[level], rows: byLevel[level].map((r) => reminderRow(r, today)) }));
  const { days, late } = reminderStrip(results, today);
  const { leadDays } = await getRules();
  const state = await getAuthState();

  return (
    <>
      {failedSources.length > 0 ? (
        <p role="alert" className="text-sm text-destructive">
          Couldn&apos;t load reminders from: {failedSources.join(", ")}. The rest are shown below.
        </p>
      ) : null}
      <RemindersView
        days={days}
        late={late}
        groups={groups}
        who={state.status === "ok" ? state.userId : state.status}
        complete={failedSources.length === 0}
        empty={<EmptyState title="Nothing due" hint={`Nothing is overdue or due within ${Math.max(...leadDays)} days.`} />}
      />
    </>
  );
}

export default function RemindersPage() {
  return (
    <>
      <PageHeader title="Reminders" />
      <Suspense
        fallback={<div role="status" aria-label="Loading reminders" className="flex flex-col gap-4"><Skeleton className="h-36 rounded-3xl" /><div className="grid gap-4 md:grid-cols-2"><Skeleton className="h-36 rounded-2xl" /><Skeleton className="h-36 rounded-2xl" /></div></div>}
      >
        <Reminders />
      </Suspense>
    </>
  );
}
