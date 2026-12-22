import type { Metadata } from "next";
import { OnHome } from "@/components/settings/on-home";
import { OwnerOnly } from "@/components/settings/owner-only";
import { PageHeader } from "@/components/shell/page-header";

export const metadata: Metadata = { title: "On Home" };

/** The owners' way to On Home; everyone else finds it on `/settings` itself (C200). */
export default function OnHomeSettingsPage() {
  // Owner only on its own, not just through the Settings layout (a partial request can skip it).
  return (
    <OwnerOnly>
      <>
        <PageHeader title="On Home" parent={{ href: "/settings", label: "Settings" }} back={{ href: "/settings", label: "Settings" }} />
        <OnHome />
      </>
    </OwnerOnly>
  );
}
