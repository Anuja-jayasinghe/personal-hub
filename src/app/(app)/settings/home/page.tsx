import type { Metadata } from "next";
import { OnHome } from "@/components/settings/on-home";
import { OwnerOnly } from "@/components/settings/owner-only";
import { SettingsPageHeader } from "@/components/settings/settings-header";

export const metadata: Metadata = { title: "What Home shows" };

/** The owners' way to What Home shows; everyone else finds it on `/settings` itself (C200). */
export default function OnHomeSettingsPage() {
  // Owner only on its own, not just through the Settings layout (a partial request can skip it).
  return (
    <OwnerOnly>
      <>
        <SettingsPageHeader title="What Home shows" />
        <OnHome titled />
      </>
    </OwnerOnly>
  );
}
