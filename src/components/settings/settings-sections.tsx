import { RowCard, Row, RowMeta } from "@/components/settings/settings-ui";
import { appConfig } from "@/config/app.config";
import type { HubRules } from "@/features/settings/rules";

/**
 * The sections of the Settings pages (R.6; boards HSettings, HSettingsMore). Display only: the pages
 * read the data and pass it in. Everything here comes from app.config.ts or from the props.
 */

/** Currency and time zone: shown, not changed (only one of each is supported for now; S.2b, owner's list item 39). */
export function HubFacts() {
  return (
    <RowCard>
      <Row label="Currency" hint="all amounts are shown in this" end={<RowMeta>{appConfig.currency.code}</RowMeta>} />
      <Row label="Time zone" hint="decides what today is" end={<RowMeta>{appConfig.timeZone.split("/").pop()?.replaceAll("_", " ")}</RowMeta>} />
    </RowCard>
  );
}

/** Last four characters of an account number, so the full number is not on screen. */
export function accountTail(account: string | null): string {
  if (!account) return "No account number";
  const clean = account.replace(/\s+/g, "");
  return clean.length > 4 ? `Account …${clean.slice(-4)}` : `Account ${clean}`;
}

/** The rule in words. */
export function RuleInWords({ rules }: { rules: HubRules }) {
  const limits = rules;
  return (
    <p className="rounded-2xl border bg-card p-4 text-sm leading-relaxed text-muted-foreground">
      In each billing cycle one meter stays at <span className="font-semibold text-foreground">{limits.lowUnits}</span> units or under and the other may run
      up to <span className="font-semibold text-foreground">{limits.highUnits}</span>. The first meter to pass {limits.lowUnits} becomes the high one. A meter
      counts as near its limit with {limits.nearUnits} units or fewer left.
    </p>
  );
}
