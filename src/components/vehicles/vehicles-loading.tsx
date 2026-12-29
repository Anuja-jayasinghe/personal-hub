"use client";

import { useSearchParams } from "next/navigation";
import { lazy, Suspense } from "react";
import { Shapes } from "@/components/shared/arrival";
import { useLastShown } from "@/components/shared/last-shown";
import { Slot } from "@/components/shared/slot";
import { Skeleton } from "@/components/ui/skeleton";
import { CARD, densityOf, PICTURE, vehicleGrid } from "@/components/vehicles/grid-shape";
import { KeptPhoto } from "@/components/vehicles/kept-photo";
import { keptPhoto, keptTiles, type VehicleTile } from "@/components/vehicles/photo-memory";
import { VehicleFace } from "@/components/vehicles/vehicle-face";

const Drawing = lazy(() => import("./vehicle-drawing"));

/** The picture this tab already has; a vehicle not known yet, or a photo still to come, is the dark ground with the light (C439). */
function Picture({ tile }: { tile?: VehicleTile }) {
  const photo = keptPhoto(tile?.photo);
  return (
    <div className={`relative overflow-hidden bg-[#050505] ${PICTURE}`}>
      {tile && !tile.photo ? (
        <Suspense>
          <Drawing vehicle={tile.drawn} renderClassName="max-w-[42.5rem]" />
        </Suspense>
      ) : photo ? (
        <KeptPhoto image={photo} className="absolute inset-0 size-full object-cover" />
      ) : (
        // Dim, so that the plate's bar shows on it.
        <Skeleton className="absolute inset-0 rounded-none opacity-40" />
      )}
    </div>
  );
}

function Tiles({ tiles }: { tiles: VehicleTile[] | null }) {
  const last = useLastShown("vehicles") ?? 4;
  const count = tiles?.length ?? last;
  if (count === 0) return null;
  const density = densityOf(count);
  return (
    <Shapes label="Loading Vehicles" told={tiles !== null} className="@container">
      <ul className={vehicleGrid(count)}>
        {Array.from({ length: count }, (_, i) => (
          <li key={i}>
            <div className={CARD}>
              <VehicleFace tile={tiles?.[i]} density={density} picture={<Picture tile={tiles?.[i]} />} status={<span className="shrink-0 font-mono text-[0.6875rem]"><Slot w={3.5} end /></span>} />
            </div>
          </li>
        ))}
      </ul>
    </Shapes>
  );
}

function FromLastTime() {
  // The archived ones are another list, which is not kept.
  const archived = useSearchParams().get("archived") === "1";
  return <Tiles tiles={archived ? null : keptTiles()} />;
}

/**
 * The Vehicles list while it is read (board Sk, C349, C444): as many cards as last time in the places they keep.
 * What this tab has already shown stands there at once, and only what is due is still a bar.
 */
export function VehiclesGridLoading() {
  return (
    <Suspense fallback={<Tiles tiles={null} />}>
      <FromLastTime />
    </Suspense>
  );
}
