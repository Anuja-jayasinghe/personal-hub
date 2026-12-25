"use client";

import { useRef, useState, type CSSProperties, type ReactNode } from "react";

const across = "linear-gradient(to right, transparent, #000 9%, #000 91%, transparent)";
const down = "linear-gradient(to bottom, transparent, #000 6%, #000 94%, transparent)";
/** The photo fades out along all four of its edges; the carried-on sides only above and below. */
const PHOTO_FADE: CSSProperties = { maskImage: `${across}, ${down}`, maskComposite: "intersect", WebkitMaskImage: `${across}, ${down}`, WebkitMaskComposite: "source-in" };
const SIDES_FADE: CSSProperties = { maskImage: down, WebkitMaskImage: down };

/** How much of the photo's width, at each side, is carried on outwards. */
const EDGE = 0.03;

/** Squeezes one edge of the photo into a tiny column of colours, which the style sheet then stretches sideways. */
function carryOn(canvas: HTMLCanvasElement | null, image: HTMLImageElement, side: "left" | "right") {
  const pen = canvas?.getContext("2d");
  if (!canvas || !pen) return;
  const strip = Math.max(1, image.naturalWidth * EDGE);
  pen.imageSmoothingQuality = "high";
  pen.drawImage(image, side === "left" ? 0 : image.naturalWidth - strip, 0, strip, image.naturalHeight, 0, 0, canvas.width, canvas.height);
}

/**
 * A vehicle's photo at the top of its page (C437): the whole photo, never cropped, dissolved into the section. The
 * colours at its two sides are carried on outwards, softly, so the ground stays ground and the greenery stays
 * greenery and no edge shows; behind that, a blurred copy fills whatever is left. `children` is the drawing, which
 * stands there until the photo has arrived and stays if it never does.
 */
export function HeroPhoto({ src, alt, children }: { src: string; alt: string; children: ReactNode }) {
  /** Width over height, known once the photo is here. */
  const [ratio, setRatio] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const left = useRef<HTMLCanvasElement>(null);
  const right = useRef<HTMLCanvasElement>(null);
  const arrived = (image: HTMLImageElement) => {
    if (image.naturalWidth === 0) return setFailed(true);
    carryOn(left.current, image, "left");
    carryOn(right.current, image, "right");
    setRatio(image.naturalWidth / image.naturalHeight);
  };
  if (failed) return children;
  const shown = ratio !== null;
  const side = "absolute inset-y-0 h-full w-[100rem] max-w-none blur-[1.25rem]";
  return (
    <>
      <div className={`absolute inset-0 transition-opacity duration-500 motion-reduce:transition-none ${shown ? "opacity-0" : ""}`} aria-hidden={shown}>
        {children}
      </div>
      <div className={`absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none ${shown ? "" : "opacity-0"}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" aria-hidden className="absolute inset-0 size-full scale-110 object-fill blur-[2.5rem] brightness-[0.6]" />
        <div className="@container-size absolute inset-0 flex items-center justify-center md:left-[38%]">
          <div className="relative shrink-0" style={{ aspectRatio: ratio ?? 0.75, width: `min(100cqw, ${100 * (ratio ?? 0.75)}cqh)` }}>
            <div className="absolute inset-y-0 -right-[100rem] -left-[100rem]" style={SIDES_FADE} aria-hidden>
              <canvas ref={left} width={2} height={48} className={`${side} right-1/2`} />
              <canvas ref={right} width={2} height={48} className={`${side} left-1/2`} />
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt={alt}
              loading="eager"
              fetchPriority="high"
              decoding="async"
              className="absolute inset-0 size-full"
              style={PHOTO_FADE}
              ref={(image) => {
                if (image?.complete && ratio === null) arrived(image);
              }}
              onLoad={(e) => arrived(e.currentTarget)}
              onError={() => setFailed(true)}
            />
          </div>
        </div>
        {/* Darker towards the words, so they stay easy to read over a bright photo; on a phone it ends in the page. */}
        <div className="absolute inset-0 max-md:bg-[linear-gradient(to_bottom,var(--background),transparent_12%,transparent_84%,var(--background))] md:bg-[linear-gradient(to_right,rgb(5_5_5/0.93),rgb(5_5_5/0.82)_22%,rgb(5_5_5/0.55)_36%,rgb(5_5_5/0.2)_49%,transparent_62%,transparent_82%,rgb(5_5_5/0.4))]" />
      </div>
    </>
  );
}
