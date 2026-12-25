import type { ReactNode } from "react";
import { Slot } from "@/components/shared/slot";
import { GovPlate } from "@/components/vehicles/gov-plate";
import type { Density } from "@/components/vehicles/grid-shape";
import type { VehicleTile } from "@/components/vehicles/photo-memory";

/**
 * What is on a vehicle's card: the picture with the plate on it, the name, the line under it and what is due
 * (`status`). The loading screen draws the same card, with grey bars for what it does not know.
 */
export function VehicleFace({ tile, picture, status, density, i = 0 }: { tile?: VehicleTile; picture: ReactNode; status: ReactNode; density: Density; /** Its turn as the page opens. */ i?: number }) {
  const dense = density === "dense";
  const name = `block w-fit max-w-full truncate font-display font-semibold ${dense ? "text-[0.9375rem]" : "text-xl"}`;
  const line = `block w-fit max-w-full truncate font-mono text-label uppercase ${dense ? "text-[0.625rem]" : "text-xs"}`;
  return (
    <>
      <div className="relative">
        {picture}
        {!tile || tile.plate ? (
          <span className="absolute bottom-4 left-4 block origin-bottom-left max-md:bottom-3 max-md:left-3.5 max-md:scale-[0.905]">
            {tile?.plate ? (
              <Slot known i={i} w={dense ? 7.5 : 10.5} inset="0px" className="block w-fit">
                <GovPlate registration={tile.plate} height={dense ? 30 : 42} />
              </Slot>
            ) : (
              <Slot w={dense ? 7.5 : 10.5} inset="0px" className={`block ${dense ? "h-[1.875rem]" : "h-[2.625rem]"}`} />
            )}
          </span>
        ) : null}
      </div>
      <span className={`flex items-center gap-3 ${dense ? "px-2.5 pt-2.5 pb-3" : "min-h-20 px-5 py-4"}`}>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <Slot known i={i} w={7} className={name}>
            {tile?.name}
          </Slot>
          <Slot known i={i + 1} w={9} className={line}>
            {tile?.line}
          </Slot>
        </span>
        {status}
      </span>
    </>
  );
}
