import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { OnHome } from "@/components/settings/on-home";
import { ReminderSettings } from "@/components/settings/reminder-settings";
import { SettingsList } from "@/components/settings/settings-list";
import { PageHeader } from "@/components/shell/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { getAuthState } from "@/lib/auth";

export const metadata: Metadata = { title: "Settings" };

/**
 * For an owner: on a phone, the list of sections; on a computer, where the list is already on the left,
 * the first section (Reminders). For anyone else who has been let in: only On Home (C200).
 */
async function SettingsHome() {
  // Checked here, not only in the Settings layout (a partial request can skip it). Never the demo.
  const state = await getAuthState();
  if (state.status !== "ok") notFound();
  const owner = state.access.owner;
  return (
    <>
      <PageHeader title="Settings" back={{ href: "/more", label: "More" }} />
      {owner ? (
        <>
          <div className="md:hidden">
            <SettingsList />
          </div>
          <div className="hidden md:block">
            <ReminderSettings />
          </div>
        </>
      ) : (
        <OnHome />
      )}
    </>
  );
}

/** Settings (boards Sm, C315, and H-settings-shared). */
export default function SettingsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-40 rounded-2xl" />}>
      <SettingsHome />
    </Suspense>
  );
}
