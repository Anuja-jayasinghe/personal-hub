"use client";

import { useState } from "react";

/** Keep the cover artwork ready underneath the photo until usable image bytes arrive. */
export function VehicleCoverPhoto({ src, alt, eager, priority, position }: {
  src: string;
  alt: string;
  eager: boolean;
  priority: boolean;
  position?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading={eager || priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      style={position ? { objectPosition: position } : undefined}
      className="absolute inset-0 h-full w-full object-cover"
      ref={(image) => {
        if (image?.complete && image.naturalWidth === 0) setFailed(true);
      }}
      onError={() => setFailed(true)}
    />
  );
}
