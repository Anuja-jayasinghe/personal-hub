"use client";

import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { KeptPhoto } from "./kept-photo";
import { fetchLarge, keepPhoto, keptPhoto, photoSrc } from "./photo-memory";
import type { DrawnVehicle } from "./vehicle-drawing";

/** Only a photo that cannot be shown needs the drawing, so it is fetched only then. */
const Drawing = lazy(() => import("./vehicle-drawing"));

/**
 * A cover photo in the list. Until it arrives its own blurred small copy stands there, or a passing light when
 * there is none yet, or at once the photo itself when this tab has shown it before; then it fades in (C439).
 */
export function VehicleCoverPhoto({ id, tiny, alt, eager, vehicle, renderClassName }: {
  id: string;
  tiny?: string;
  alt: string;
  eager: boolean;
  vehicle: DrawnVehicle;
  renderClassName?: string;
}) {
  const [kept] = useState(() => keptPhoto(id));
  const [shown, setShown] = useState(false);
  const [failed, setFailed] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const link = box.current?.closest("a");
    const start = () => fetchLarge(id);
    const signs = ["pointerenter", "pointerdown", "focus"] as const;
    for (const sign of signs) link?.addEventListener(sign, start, { passive: true });
    return () => {
      for (const sign of signs) link?.removeEventListener(sign, start);
    };
  }, [id]);
  const arrived = (image: HTMLImageElement) => {
    if (image.naturalWidth === 0) return setFailed(true);
    keepPhoto(id, image);
    setShown(true);
  };
  if (failed) return <Suspense><Drawing vehicle={vehicle} renderClassName={renderClassName} /></Suspense>;
  return (
    <div ref={box} className="absolute inset-0">
      {kept ? (
        <KeptPhoto image={kept} className="absolute inset-0 size-full object-cover" />
      ) : tiny ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={tiny} alt="" aria-hidden className="absolute inset-0 size-full scale-110 object-cover blur-xl" />
      ) : (
        <Skeleton className="absolute inset-0 rounded-none" />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={photoSrc(id, "card")}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        className={`absolute inset-0 size-full object-cover transition-opacity duration-500 ease-out motion-reduce:transition-none ${shown ? "" : "opacity-0"}`}
        ref={(image) => {
          if (image?.complete && !shown) arrived(image);
        }}
        onLoad={(e) => arrived(e.currentTarget)}
        onError={() => setFailed(true)}
      />
    </div>
  );
}
