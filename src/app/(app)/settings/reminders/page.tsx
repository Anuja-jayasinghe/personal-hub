import type { Metadata } from "next";
import { OwnerOnly } from "@/components/settings/owner-only";
import { ReminderSettings } from "@/components/settings/reminder-settings";
import { SettingsPageHeader } from "@/components/settings/settings-header";

export const metadata: Metadata = { title: "Reminder settings" };

/** Settings › Reminders (board Sm): when something is flagged. */
export default function ReminderSettingsPage() {
  // Owner only on its own, not just through the Settings layout (a partial request can skip it).
  return (
    <OwnerOnly>
      <>
        <SettingsPageHeader title="Reminders" />
        <ReminderSettings titled />
      </>
    </OwnerOnly>
  );
}
