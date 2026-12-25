import { Suspense } from "react";
import { OilChangeForm, ReminderDaysForm } from "@/components/settings/rules-forms";
import { SettingsColumns, SettingsSection } from "@/components/settings/settings-ui";
import { Skeleton } from "@/components/ui/skeleton";
import { getRules } from "@/features/settings/queries";

async function Forms({ titled }: { titled?: boolean }) {
  const rules = await getRules();
  return (
    <SettingsColumns>
      <SettingsSection label="Reminders" titled={titled} note="How many days before a due date something is flagged. It is always flagged on the day, and stays until done.">
        <ReminderDaysForm rules={rules} />
      </SettingsSection>
      <SettingsSection label="Engine oil change" note="Dates only: the odometer never sets a reminder.">
        <OilChangeForm rules={rules} />
      </SettingsSection>
    </SettingsColumns>
  );
}

/** Settings › Reminders: the days before a due date, and how often the oil is changed (C107, C147). */
export function ReminderSettings({ titled }: { titled?: boolean }) {
  return (
    <Suspense fallback={<Skeleton className="h-64 rounded-2xl" />}>
      <Forms titled={titled} />
    </Suspense>
  );
}
