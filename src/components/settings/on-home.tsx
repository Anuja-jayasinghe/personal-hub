import { Suspense } from "react";
import { notFound } from "next/navigation";
import { HomeTileSwitches } from "@/components/settings/home-tiles";
import { SettingsColumns, SettingsSection } from "@/components/settings/settings-ui";
import { Skeleton } from "@/components/ui/skeleton";
import { getHiddenTiles } from "@/features/home/choices";
import { tileChoices } from "@/features/home/tiles";
import { getAuthState } from "@/lib/auth";

async function Switches() {
  // The person's own choice, so a verified, let-in person only: never the demo or someone waiting.
  const state = await getAuthState();
  if (state.status !== "ok") notFound();
  return <HomeTileSwitches tiles={tileChoices(state.access, await getHiddenTiles())} />;
}

/** Settings › On Home (C199, C200): which tiles Home shows for the person looking. */
export function OnHome() {
  return (
    <SettingsColumns>
      <SettingsSection label="On Home">
        <Suspense fallback={<Skeleton className="h-28 rounded-2xl" />}>
          <Switches />
        </Suspense>
      </SettingsSection>
    </SettingsColumns>
  );
}
