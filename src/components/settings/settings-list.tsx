import { Suspense } from "react";
import { listMeters } from "@/features/electricity/queries";
import { getHiddenTiles } from "@/features/home/choices";
import { tileChoices } from "@/features/home/tiles";
import { getPushSetup } from "@/features/notifications/queries";
import { listPeople } from "@/features/people/queries";
import { getRules, newestLocalBackup } from "@/features/settings/queries";
import { dayWords, firstDay } from "@/features/settings/rules";
import { requirePage } from "@/lib/auth";
import { formatDate, todayInAppTz } from "@/lib/format";
import { SettingsMenu, SettingsMenuLinks } from "./settings-menu";

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

async function Summaries() {
  // Owner only here too: it counts meters and people.
  const access = await requirePage("owner");
  const [rules, meters, backup, people, hidden, push] = await Promise.all([getRules(), listMeters(false), newestLocalBackup(), listPeople(), getHiddenTiles(), getPushSetup()]);
  const tiles = tileChoices(access, hidden);
  const waiting = people.filter((p) => p.status === "pending").length;
  const active = people.filter((p) => p.status === "active").length;
  return (
    <SettingsMenu
      summaries={{
        home: count(tiles.filter((t) => t.shown).length, "part", "parts"),
        reminders: dayWords(firstDay(rules)).toLowerCase(),
        notifications: push.configured && push.switchedOn ? "pushes on" : "pushes off",
        meters: count(meters.length, "meter", "meters"),
        backup: !backup ? "no backup yet" : `backup ${backup.date === todayInAppTz() ? `today ${backup.time}` : formatDate(backup.date)}`,
        people: `${count(active, "person", "people")}${waiting ? ` · ${waiting} waiting` : ""}`,
      }}
    />
  );
}

/** The list of Settings sections with its summaries; the links show at once. */
export function SettingsList() {
  return (
    <Suspense fallback={<SettingsMenuLinks pathname={null} />}>
      <Summaries />
    </Suspense>
  );
}
