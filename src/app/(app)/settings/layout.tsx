import { requirePage } from "@/lib/auth";
import { SettingsGrid } from "@/components/settings/settings-grid";
import { SettingsList } from "@/components/settings/settings-list";

/** Settings and its sub-pages, the owner's only (S.8, C114), in the Settings grid with the sub-menu. */
export default async function SettingsLayout({ children }: { children: React.ReactNode }) {
  await requirePage("owner");
  return (
    <SettingsGrid menu={<SettingsList />}>
      {children}
    </SettingsGrid>
  );
}
