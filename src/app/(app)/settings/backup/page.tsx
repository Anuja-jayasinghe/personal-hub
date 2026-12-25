import { Download } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { OwnerOnly } from "@/components/settings/owner-only";
import { BackupStatus, StorageLine } from "@/components/settings/backup-panels";
import { HubFacts } from "@/components/settings/settings-sections";
import { SettingsColumn, SettingsColumns, SettingsSection } from "@/components/settings/settings-ui";
import { SettingsPageHeader } from "@/components/settings/settings-header";
import { Skeleton } from "@/components/ui/skeleton";
import { appConfig } from "@/config/app.config";
import { EXPORTS, type ExportKey } from "@/features/settings/exports";
import { newestLocalBackup, storageUsed } from "@/features/settings/queries";
import { todayInAppTz } from "@/lib/format";

export const metadata: Metadata = { title: "Data and backup" };

async function BackupPanel() {
  const backup = await newestLocalBackup();
  return <BackupStatus backup={backup} today={todayInAppTz()} />;
}

async function StoragePanel() {
  const { files, bytes } = await storageUsed();
  return <StorageLine files={files} bytes={bytes} allowance={appConfig.storage.allowanceBytes} />;
}

/**
 * Settings › Data and backup (R.6, board HSettingsMore). Backups and exports run on this computer
 * (BACKUP.md); this page says when the last one was made, lets you download spreadsheet copies (S.7, C113)
 * and shows how much is stored. Nothing here changes data.
 */
export default function DataAndBackupPage() {
  // Owner only on its own, not just through the Settings layout (a partial request can skip it).
  return (
    <OwnerOnly>
      <>
        <SettingsPageHeader title="Data and backup" />

        <SettingsColumns>
          <SettingsColumn>
            <SettingsSection label="Backups">
              <Suspense fallback={<Skeleton className="h-32 rounded-2xl" />}>
                <BackupPanel />
              </Suspense>
            </SettingsSection>
            <SettingsSection label="Files stored">
              <Suspense fallback={<Skeleton className="h-28 rounded-2xl" />}>
                <StoragePanel />
              </Suspense>
            </SettingsSection>
            <SettingsSection label="This hub">
              <HubFacts />
            </SettingsSection>
          </SettingsColumn>

          <SettingsColumn second>
            <SettingsSection label="Download a copy" note="Spreadsheet files (CSV) of what is in the hub right now, archived records included. Photos and documents are only in the full backup.">
              <ul className="flex flex-col divide-y divide-raised overflow-hidden rounded-2xl border bg-card">
                {(Object.keys(EXPORTS) as ExportKey[]).map((key) => (
                  <li key={key}>
                    <a
                      href={`/settings/backup/export/${key}`}
                      download
                      className="flex min-h-12 items-center gap-3 px-4 text-sm outline-none hover:bg-raised focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                    >
                      <span className="flex-1">{EXPORTS[key].label}</span>
                      <span className="font-mono text-[0.625rem] tracking-[0.12em] text-muted-foreground">CSV</span>
                      <Download aria-hidden className="size-4 text-muted-foreground" />
                    </a>
                  </li>
                ))}
              </ul>
            </SettingsSection>
          </SettingsColumn>
        </SettingsColumns>
      </>
    </OwnerOnly>
  );
}
