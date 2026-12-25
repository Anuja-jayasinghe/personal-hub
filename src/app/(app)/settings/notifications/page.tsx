import type { Metadata } from "next";
import { HubNotifications } from "@/components/settings/hub-notifications";
import { OwnerOnly } from "@/components/settings/owner-only";
import { SettingsPageHeader } from "@/components/settings/settings-header";
import { SettingsColumns } from "@/components/settings/settings-ui";

export const metadata: Metadata = { title: "Notification settings" };

/** Settings › Notifications (C461): what the hub sends to everyone. Each person's own devices are under the bell. */
export default function NotificationSettingsPage() {
  // Owner only on its own, not just through the Settings layout (a partial request can skip it).
  return (
    <OwnerOnly>
      <>
        <SettingsPageHeader title="Notifications" />
        <SettingsColumns>
          <HubNotifications />
        </SettingsColumns>
      </>
    </OwnerOnly>
  );
}
