import { notFound } from "next/navigation";
import { SettingsGrid } from "@/components/settings/settings-grid";
import { SettingsList } from "@/components/settings/settings-list";
import { getAuthState } from "@/lib/auth";

/**
 * Settings, for people who have been let in (never the demo). Owners get the grid with the sub-menu.
 * Anyone else has only What Home shows on `/settings` (C200), with no menu. This is not the guard of the other
 * pages: each one checks the owner itself (`<OwnerOnly>`, a test checks it).
 */
export default async function SettingsLayout({ children }: { children: React.ReactNode }) {
  const state = await getAuthState();
  if (state.status !== "ok") notFound();
  if (!state.access.owner) return <div className="flex min-w-0 flex-col gap-6">{children}</div>;
  return (
    <SettingsGrid menu={<SettingsList />}>
      {children}
    </SettingsGrid>
  );
}
