import { Suspense } from "react";
import { BellProvider } from "@/components/notifications/bell";
import { CurrentNavLinks } from "@/components/shell/app-nav";
import { phoneBarItems, railItems } from "@/components/shell/nav";
import { NavLinks } from "@/components/shell/nav-links";
import { DemoBanner } from "@/components/shell/demo-banner";
import { HUB_MARK_PATH, HUB_MARK_VIEWBOX } from "@/components/brand/hub-mark-path";
import { Arrive } from "@/components/shell/arrive";
import { Footer } from "@/components/shell/footer";
import { OfflineBanner } from "@/components/shell/offline-banner";
import { loadBell } from "@/features/notifications/bell";
import { navItemVisible } from "@/features/people/access";
import { getAccess, getAuthState, isDemoState } from "@/lib/auth";

/**
 * The app frame (DESIGN.md, Navigation; boards HubRail and HubNav):
 * - desktop (md and up): a floating icon-only rail, the J mark being Home and Settings at the bottom (C469); your profile bubble sits at the top right of each page header;
 * - phone: a floating pill with Home, Electricity, Bills, Vehicles and More.
 * It replaces the collapsible sidebar and the slide-out panel (C30, C77; see C95).
 * The content area uses the width of the window (issue #105), so it fits at 80% to 110% browser zoom.
 */
export async function AppShell({ children }: { children: React.ReactNode }) {
  // Only the parts this person may see (S.8, C114); owners see everything.
  const access = (await getAccess()) ?? { owner: false as const, grants: {} };
  const shows = (i: { key: string }) => navItemVisible(access, i.key);
  const state = await getAuthState();
  // Everyone who has been let in has Settings; a shared person's holds only What Home shows (C200, C469).
  const rail = railItems().filter((i) => (i.key === "settings" ? !isDemoState(state) : shows(i)));
  const bar = phoneBarItems().filter(shows);
  return (
    // Read once for the whole visit and again after every change, never awaited: no page waits for the bell.
    <BellProvider data={loadBell()}>
    <div data-wake="held" className="flex min-h-svh flex-1 flex-col">
      <a href="#main-content" className="fixed top-3 left-3 z-50 -translate-y-20 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-lg focus:translate-y-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        Skip to content
      </a>
      <aside
        aria-label="Main"
        className="fixed inset-y-3.5 left-3.5 z-30 hidden w-20 flex-col items-center gap-1.5 rounded-3xl border border-sidebar-border bg-sidebar py-3.5 md:flex"
      >
        <nav aria-label="Sections" className="relative flex w-full flex-1 flex-col items-center gap-1.5 [container-type:size]">
          <Suspense fallback={<NavLinks items={rail} pathname={null} variant="rail" />}>
            <CurrentNavLinks items={rail} variant="rail" />
          </Suspense>
        </nav>
      </aside>

      {/* Desktop: the content starts right after the rail, padded 20 × 36 px so the titles sit where the boards have them, and uses the
          whole width (issue #159: a 1600 px cap left the pages in the middle at 80% zoom, about 2400 px). Lists
          and cards add columns as the room grows, mostly through container queries (@container). Past 1800px everything
          grows instead (C400, globals.css), so the big monitor shows the same page. */}
      <main id="main-content" tabIndex={-1} className="flex w-full flex-1 flex-col pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] md:pt-5 md:pr-9 md:pb-10 md:pl-[calc(0.875rem+5rem+1.25rem)]">
        <div className="flex w-full flex-1 flex-col gap-3.5">
          {/* The page fills the first view, down to the rail's lower end, so the footer only shows on scrolling (C411). */}
          <div className="flex min-h-[calc(100svh-1.875rem)] w-full flex-col gap-3.5 md:min-h-[calc(100svh-2.125rem)]">{children}</div>
          <Footer />
          {/* Room under the footer for the demo pill. */}
          {isDemoState(state) ? <div aria-hidden className="h-10 shrink-0" /> : null}
        </div>
      </main>

      {isDemoState(state) ? <DemoBanner waiting={state.status === "pending"} /> : null}
      <OfflineBanner raised={isDemoState(state)} />
      {/* The opening mark, where the loader had it, until the flight takes it from there (C472). */}
      <div aria-hidden className="hub-hold">
        <svg viewBox={HUB_MARK_VIEWBOX} width="6.25rem" height="8rem"><path d={HUB_MARK_PATH} fillRule="evenodd" /></svg>
      </div>
      <Arrive />

      {/* Phone: a floating glass pill, clear of the home indicator. */}
      <nav aria-label="Main" className="pointer-events-none fixed inset-x-0 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-30 flex justify-center md:hidden">
        <div className="pointer-events-auto relative flex gap-1 rounded-full border border-foreground/15 bg-popover/65 p-1.5 backdrop-blur-xl backdrop-saturate-150">
          <Suspense fallback={<NavLinks items={bar} pathname={null} variant="bar" />}>
            <CurrentNavLinks items={bar} variant="bar" />
          </Suspense>
        </div>
      </nav>
    </div>
    </BellProvider>
  );
}
