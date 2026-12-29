import { Suspense } from "react";
import { notFound } from "next/navigation";
import { HomeTileChoices } from "@/components/settings/home-tiles";
import { LARGE_SCREEN_ZOOM } from "@/components/shared/large-screen";
import { SectionShape } from "@/components/settings/settings-shape";
import { getHiddenTiles } from "@/features/home/choices";
import { tileChoices } from "@/features/home/tiles";
import { getAuthState } from "@/lib/auth";
import { cn } from "@/lib/utils";

async function Choices({ titled }: { titled?: boolean }) {
  // The person's own choice, so a verified, let-in person only: never the demo or someone waiting.
  const state = await getAuthState();
  if (state.status !== "ok") notFound();
  const choices = <HomeTileChoices tiles={tileChoices(state.access, await getHiddenTiles())} titled={titled} />;
  // A shared person has no list beside it (C200), so it keeps to the width it has for an owner.
  return state.access.owner ? choices : <div className={cn("max-w-[64rem]", LARGE_SCREEN_ZOOM)}>{choices}</div>;
}

/** Settings › What Home shows (C199, C200; boards Sm): which tiles Home shows for the person looking. */
export function OnHome({ titled }: { titled?: boolean }) {
  return (
    <Suspense fallback={<SectionShape label="What Home shows" rows={4} className="xl:mr-[calc(50%+0.75rem)]" />}>
      <Choices titled={titled} />
    </Suspense>
  );
}
