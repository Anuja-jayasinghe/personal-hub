import type { Metadata } from "next";
import { OwnerOnly } from "@/components/settings/owner-only";
import { ReminderSettings } from "@/components/settings/reminder-settings";
import { SettingsList } from "@/components/settings/settings-list";
import { PageHeader } from "@/components/shell/page-header";

export const metadata: Metadata = { title: "Settings" };

/**
 * Settings (board Sm, C315): on a phone, the list of sections; on a computer, where the list is already
 * on the left, the first section (Reminders).
 */
export default function SettingsPage() {
  // Owner only on its own, not just through the Settings layout (a partial request can skip it).
  return (
    <OwnerOnly>
      <>
        <PageHeader title="Settings" back={{ href: "/more", label: "More" }} />
        <div className="md:hidden">
          <SettingsList />
        </div>
        <div className="hidden md:block">
          <ReminderSettings />
        </div>
      </>
    </OwnerOnly>
  );
}
