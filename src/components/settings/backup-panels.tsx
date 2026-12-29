import { Row } from "@/components/settings/settings-ui";
import { storageShare, type BackupStamp } from "@/features/settings/backup";
import { formatBytes, formatDate } from "@/lib/format";

/** The panels on Settings › Data and backup (R.6, board HSettingsMore). Display only; the page reads the data. */

export function Command({ children }: { children: string }) {
  return <code className="rounded-md border bg-background px-1.5 py-0.5 font-mono text-[0.75rem] text-foreground">{children}</code>;
}

function Value({ children }: { children: React.ReactNode }) {
  return <span className="shrink-0 text-right font-mono text-xs">{children}</span>;
}

export function BackupStatus({ backup, today }: { backup: BackupStamp | null; today: string }) {
  return (
    <div className="flex flex-col divide-y divide-raised rounded-2xl border bg-card px-4">
      <Row label="Last backup" end={<Value>{backup ? `${backup.date === today ? "Today" : formatDate(backup.date)} ${backup.time}` : "None on this computer yet"}</Value>} />
      {backup ? <Row label="Where" end={<Value>This computer</Value>} /> : null}
      <p className="py-3 text-[0.78125rem] leading-relaxed text-muted-foreground">
        Run <Command>pnpm backup</Command> on this computer. It writes one zip of every table and every file into the <code className="font-mono">backups/</code>{" "}
        folder, and <Command>pnpm backup:restore</Command> puts one back (see BACKUP.md). A backup holds your real data: keep it somewhere safe and never share
        it.
      </p>
    </div>
  );
}

export function StorageLine({ files, bytes, allowance }: { files: number; bytes: number; allowance: number }) {
  const share = storageShare(bytes, allowance);
  const pct = Math.max(share * 100, bytes > 0 ? 1 : 0);
  const allowanceLabel = allowance >= 1024 ** 3 ? `${Math.round((allowance / 1024 ** 3) * 10) / 10} GB` : formatBytes(allowance);
  return (
    <div className="rounded-2xl border bg-card px-4">
      <div role="img" aria-label={`${formatBytes(bytes)} used of the ${allowanceLabel} allowance`} className="mt-4 mb-1 h-1.5 overflow-hidden rounded-full bg-[#1B1D21]">
        <span className="block h-full bg-muted-foreground" style={{ width: `${pct}%` }} />
      </div>
      <Row
        label={`${files} ${files === 1 ? "file" : "files"}`}
        hint="Documents and photos you attach, in the private file store."
        end={
          <Value>
            {formatBytes(bytes)} of {allowanceLabel}
          </Value>
        }
      />
    </div>
  );
}
