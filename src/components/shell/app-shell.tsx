import { Suspense } from "react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { CurrentNavLinks } from "@/components/shell/app-nav";
import { phoneBarItems, railBottomItems, railItems } from "@/components/shell/nav";
import { NavLinks } from "@/components/shell/nav-links";
import { DemoBanner } from "@/components/shell/demo-banner";
import { Footer } from "@/components/shell/footer";
import { OfflineBanner } from "@/components/shell/offline-banner";
import { navItemVisible } from "@/features/people/access";
import { getAccess, getAuthState, isDemoState } from "@/lib/auth";

/**
 * The app frame (DESIGN.md, Navigation; boards HubRail and HubNav):
 * - desktop (md and up): a compact icon-only section rail with the J mark (a link to Home) and Settings pinned
 *   to the bottom; your profile sits at the top right of each page header;
 * - phone: a bar fixed to the bottom with Home, Electricity, Bills, Vehicles and More.
 * It replaces the collapsible sidebar and the slide-out panel (C30, C77; see C95).
 * The content area uses the width of the window (issue #105), so it fits at 80% to 110% browser zoom.
 */
export async function AppShell({ children }: { children: React.ReactNode }) {
  // Only the parts this person may see (S.8, C114); owners see everything.
  const access = (await getAccess()) ?? { owner: false as const, grants: {} };
  const shows = (i: { key: string }) => navItemVisible(access, i.key);
  const rail = railItems().filter(shows);
  const railBottom = railBottomItems().filter(shows);
  const bar = phoneBarItems().filter(shows);
  const state = await getAuthState();
  return (
    <div className="flex min-h-svh flex-1 flex-col">
      <a href="#main-content" className="fixed top-3 left-3 z-50 -translate-y-20 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-lg focus:translate-y-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        Skip to content
      </a>
      <aside
        aria-label="Main"
        className="fixed inset-y-0 left-0 z-30 hidden w-[4.5rem] flex-col items-center gap-5 border-r border-sidebar-border bg-sidebar px-2 py-4 md:flex"
      >
        <Link href="/" aria-label="Personal Hub, go to Home" title="Personal Hub · Home" className="flex size-11 shrink-0 items-center justify-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Logo size={38} decorative />
        </Link>
        <nav aria-label="Sections" className="flex w-full flex-col items-center gap-2">
          <Suspense fallback={<NavLinks items={rail} pathname={null} variant="rail" />}>
            <CurrentNavLinks items={rail} variant="rail" />
          </Suspense>
        </nav>
        <nav aria-label="Settings" className="mt-auto flex w-full flex-col items-center">
          <Suspense fallback={<NavLinks items={railBottom} pathname={null} variant="rail" />}>
            <CurrentNavLinks items={railBottom} variant="rail" />
          </Suspense>
        </nav>
      </aside>

      {/* Desktop: the content starts right after the rail, padded 28 × 36 px as on the boards, and uses the
          whole width (issue #159: a 1600 px cap left the pages in the middle at 80% zoom, about 2400 px). Lists
          and cards add columns as the room grows, mostly through container queries (@container). */}
      <main id="main-content" tabIndex={-1} className="flex w-full flex-1 flex-col pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-5 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pt-7 md:pr-9 md:pb-10 md:pl-[calc(4.5rem+2.25rem)]">
        <div className="flex w-full flex-1 flex-col gap-6">
          {isDemoState(state) ? <DemoBanner waitingAs={state.status === "pending" ? state.email : null} /> : null}
          <OfflineBanner />
          {children}
          <Footer />
        </div>
      </main>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-border bg-background pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] md:hidden"
        style={{ gridTemplateColumns: `repeat(${bar.length}, minmax(0, 1fr))` }}
      >
        <Suspense fallback={<NavLinks items={bar} pathname={null} variant="bar" />}>
          <CurrentNavLinks items={bar} variant="bar" />
        </Suspense>
      </nav>
    </div>
  );
}
