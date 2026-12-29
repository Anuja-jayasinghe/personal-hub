import { Suspense } from "react";
import { HomeLoading } from "@/components/home/home-loading";
import { HomeView } from "@/components/home/home-view";
import { HeaderAccount } from "@/components/shell/page-header";
import { loadHome } from "@/features/home/load";

/**
 * Home (issue #218, C157): read everything at request time, then draw it. The reading is `loadHome()` (the same
 * queries as before the redesign, through `readDb()`, so visitors see the demo and a person with limited access only
 * what they may see); the drawing is `HomeView`.
 */
async function HomeContent() {
  return <HomeView data={await loadHome()} />;
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <HomeLoading
          account={
            // On its own, so that the rest of the loading screen never waits for the session.
            <Suspense fallback={<span className="h-11" />}>
              <HeaderAccount />
            </Suspense>
          }
        />
      }
    >
      <HomeContent />
    </Suspense>
  );
}
