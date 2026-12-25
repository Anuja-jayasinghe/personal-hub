"use client";

import { usePathname } from "next/navigation";
import { HomeLoading } from "@/components/home/home-loading";
import { SETTINGS_PAGES } from "@/components/settings/settings-ui";
import { Shapes } from "@/components/shared/arrival";
import { LARGE_SCREEN_ZOOM } from "@/components/shared/large-screen";
import { Slot } from "@/components/shared/slot";
import { cn } from "@/lib/utils";

const CARD = "flex flex-col divide-y divide-raised rounded-2xl border bg-card px-4";

/** A section of Settings while it is read: its card and rows, with a bar for each label and value. Only headings anyone may know. */
export function SectionShape({ label, rows, className }: { /** Its heading, when it stands inside the part that is waiting. */ label?: string; rows: number; className?: string }) {
  return (
    <Shapes label="Loading" told={false} className={cn("flex min-w-0 flex-col gap-2.5", className)}>
      {label ? <p className="text-[0.9375rem] font-semibold">{label}</p> : null}
      <div className={CARD}>
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex min-h-14 items-center justify-between gap-3 text-sm">
            <Slot w={7 + (i % 3) * 2} />
            <Slot w={2.5} end />
          </div>
        ))}
      </div>
    </Shapes>
  );
}

/** Settings while it is known who is looking: its title, and beside each other the list and a section, as they will stand. */
function SettingsShape({ path }: { path: string }) {
  const section = SETTINGS_PAGES.find((p) => p.href === path);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start gap-3">
        <span className="size-11 shrink-0 rounded-full border bg-card md:hidden" />
        <p className="flex min-h-11 items-center text-2xl leading-tight font-semibold">
          <span className="max-md:hidden">Settings</span>
          <span className="md:hidden">{section?.label ?? "Settings"}</span>
        </p>
      </div>
      <div className={cn("flex flex-col gap-6 md:grid md:grid-cols-[16.5rem_minmax(0,1fr)] md:items-start", LARGE_SCREEN_ZOOM)}>
        <SectionShape rows={SETTINGS_PAGES.length} className={section ? "max-md:hidden" : undefined} />
        <SectionShape rows={4} className={cn("xl:mr-[calc(50%+0.75rem)]", section ? undefined : "max-md:hidden")} />
      </div>
    </div>
  );
}

/**
 * What stands here before the page itself has come: Home's own frame, which is what shows under the opening mark as it
 * flies to the menu; Settings (its frame waits for who is looking); or a quiet outline.
 */
export function PageShape() {
  const path = usePathname();
  if (path === "/") return <HomeLoading account={<span className="h-11" />} />;
  if (path === "/settings" || path.startsWith("/settings/")) return <SettingsShape path={path} />;
  return (
    <Shapes label="Loading page" told={false} className="flex flex-col gap-3.5">
      <p className="flex min-h-11 items-center text-2xl font-semibold"><Slot w={9} /></p>
      <div className={CARD}>
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex min-h-14 items-center text-sm"><Slot w={8 + i * 2} /></div>
        ))}
      </div>
    </Shapes>
  );
}
