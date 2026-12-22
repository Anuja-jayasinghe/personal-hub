import { Suspense } from "react";
import { HomeView } from "@/components/home/home-view";
import { Skeleton } from "@/components/ui/skeleton";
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
        <div className="mx-auto flex w-full max-w-[1560px] flex-col gap-4 md:gap-5" aria-label="Loading Home">
          {/* Home's own shapes: the date and greeting, the meters, Next up, then the tiles or the cycle. */}
          <Skeleton className="h-11 w-44 rounded-xl" />
          <div className="grid gap-4 md:gap-5 lg:grid-cols-[minmax(0,2.6fr)_minmax(17rem,1fr)]">
            <div className="flex gap-3 overflow-hidden md:grid md:grid-cols-2 md:gap-5">
              <Skeleton className="h-72 w-[84%] shrink-0 rounded-3xl md:w-auto" />
              <Skeleton className="h-72 w-[84%] shrink-0 rounded-3xl md:w-auto" />
            </div>
            <Skeleton className="h-64 rounded-2xl lg:h-72" />
          </div>
          <div className="grid grid-cols-2 gap-2 md:hidden">
            <Skeleton className="h-32 rounded-2xl" />
            <Skeleton className="h-32 rounded-2xl" />
          </div>
          <Skeleton className="hidden h-44 rounded-2xl md:block" />
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
