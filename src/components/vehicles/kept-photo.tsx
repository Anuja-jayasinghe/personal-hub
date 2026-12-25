"use client";

import { useEffect } from "react";
import { keepTiles, noteVehicle, type VehicleNote, type VehicleTile } from "./photo-memory";

/** A photo this tab already has, drawn at once: no request, no wait (C439). */
export function KeptPhoto({ image, alt, className, onDrawn }: { image: HTMLImageElement; alt?: string; className?: string; onDrawn?: (image: HTMLImageElement) => void }) {
  return (
    <canvas
      role={alt ? "img" : undefined}
      aria-label={alt}
      aria-hidden={alt ? undefined : true}
      width={image.naturalWidth}
      height={image.naturalHeight}
      className={className}
      ref={(canvas) => {
        canvas?.getContext("2d")?.drawImage(image, 0, 0);
        if (canvas) onDrawn?.(image);
      }}
    />
  );
}

/** Tells the vehicle's loading screen what to show. Draws nothing. */
export function NoteVehicle({ path, note }: { path: string; note: VehicleNote }) {
  useEffect(() => {
    noteVehicle(path, note);
    // Its drawing is ready before the click, as the photo is.
    if (note.photo === null) void import("./vehicle-drawing");
    if (note.setup) void import("./new-vehicle-checklist");
  }, [path, note]);
  return null;
}

/** Tells the list's own loading screen what it showed. Draws nothing. */
export function KeepTiles({ tiles }: { tiles: VehicleTile[] }) {
  useEffect(() => keepTiles(tiles), [tiles]);
  return null;
}
