"use client";

import { useEffect } from "react";
import { noteVehicle } from "./photo-memory";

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

/** Tells the vehicle's loading screen which photo to show. Draws nothing. */
export function NoteVehicle({ path, photo }: { path: string; photo: string | null }) {
  useEffect(() => noteVehicle(path, photo), [path, photo]);
  return null;
}
