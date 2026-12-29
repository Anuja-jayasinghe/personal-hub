import { Suspense } from "react";
import { ReminderRules } from "@/components/settings/rules-forms";
import { SectionShape } from "@/components/settings/settings-shape";
import { getRules } from "@/features/settings/queries";
import { todayInAppTz } from "@/lib/format";

async function Rules({ titled }: { titled?: boolean }) {
  return <ReminderRules rules={await getRules()} today={todayInAppTz()} titled={titled} />;
}

/** Settings › Reminders: the days before a due date, and how often the oil is changed (C107, C147). */
export function ReminderSettings({ titled }: { titled?: boolean }) {
  return (
    <Suspense fallback={<SectionShape rows={4} className="xl:mr-[calc(50%+0.75rem)]" />}>
      <Rules titled={titled} />
    </Suspense>
  );
}
