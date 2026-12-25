"use client";

import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { HeroStage } from "./hero-photo";
import { heroPicture, heroSection, heroWords } from "./hero-shape";
import { keptPhoto, photoOn } from "./photo-memory";

function Shape({ photo }: { /** The photo's id, null for a vehicle without one, undefined when not known. */ photo?: string | null }) {
  const hasPhoto = photo !== null;
  return (
    <div className={heroSection(hasPhoto)}>
      <div className={heroPicture(hasPhoto)}>{hasPhoto ? <HeroStage kept={keptPhoto(photo)} /> : null}</div>
      <div className={heroWords(hasPhoto)}>
        <Skeleton className="hidden h-12 w-52 md:block" />
        <div className="flex flex-col gap-2">
          <Skeleton className="h-7 w-40 md:h-11 md:w-64" />
          <Skeleton className="h-3.5 w-28 md:w-36" />
        </div>
        <Skeleton className="h-[3.375rem] w-full rounded-[0.9375rem] md:w-64" />
      </div>
    </div>
  );
}

function FromTheList() {
  return <Shape photo={photoOn(usePathname())} />;
}

/** The top section while a vehicle's page loads: the photo from the list is there from the first moment (C439). */
export function VehicleHeroLoading() {
  return (
    <Suspense fallback={<Shape />}>
      <FromTheList />
    </Suspense>
  );
}
