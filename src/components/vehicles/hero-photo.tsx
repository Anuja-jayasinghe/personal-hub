"use client";

import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import type { CoverPreview } from "@/features/vehicles/cover-images";
import styles from "./hero-photo.module.css";
import { KeptPhoto } from "./kept-photo";
import { comingPhoto, isLarge, keepPhoto, keptPhoto, photoSrc } from "./photo-memory";
import type { DrawnVehicle } from "./vehicle-drawing";

const Drawing = lazy(() => import("./vehicle-drawing"));

const ratioOf = (image: HTMLImageElement) => image.naturalWidth / image.naturalHeight;

/** The photo's left edge, squeezed into a few soft colours that the style sheet stretches sideways; more of them would show as streaks (C442). */
function carryOn(canvas: HTMLCanvasElement | null, image: HTMLImageElement) {
  const { naturalWidth: width, naturalHeight: height } = image;
  const pen = canvas?.getContext("2d");
  if (!canvas || !pen || width === 0) return;
  pen.imageSmoothingQuality = "high";
  pen.drawImage(image, 0, 0, Math.max(1, width * 0.12), height, 0, 0, canvas.width, canvas.height);
}

/**
 * Where the photo goes at the top of a vehicle's page (C438), with what stands there first (C439): the photo
 * this tab already has, else its blurred small copy, else a passing light. `children` is the photo itself.
 */
export function HeroStage({ kept, preview, ratio, edge, children }: { kept: HTMLImageElement | null; preview?: CoverPreview; ratio?: number; edge?: RefObject<HTMLCanvasElement | null>; children?: ReactNode }) {
  const own = useRef<HTMLCanvasElement>(null);
  const strip = edge ?? own;
  const drawn = (image: HTMLImageElement) => carryOn(strip.current, image);
  const backdrop = "absolute inset-0 size-full scale-110 object-fill blur-[2.5rem] brightness-[0.6] md:hidden";
  return (
    <div className="absolute inset-0" style={{ "--ratio": ratio ?? (kept ? ratioOf(kept) : preview?.ratio) ?? 0.75 } as CSSProperties}>
      {kept ? <KeptPhoto image={kept} className={backdrop} /> : null}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {!kept && preview ? <img src={preview.tiny} alt="" aria-hidden className={backdrop} /> : null}
      <div className={styles.box}>
        <canvas ref={strip} className={styles.edge} width={2} height={5} aria-hidden />
        {kept ? (
          <KeptPhoto image={kept} className={styles.picture} onDrawn={drawn} />
        ) : preview ? (
          <div className={styles.picture}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={preview.tiny}
              alt=""
              aria-hidden
              className="size-full scale-110 object-cover blur-xl"
              ref={(image) => {
                if (image?.complete) drawn(image);
              }}
              onLoad={(e) => drawn(e.currentTarget)}
            />
          </div>
        ) : (
          <Skeleton className={styles.picture} />
        )}
        {children}
      </div>
      <div className={styles.shade} />
    </div>
  );
}

/**
 * A vehicle's photo at the top of its page (C437, C438). On a computer it fills the right side of the section, up to
 * its edges, and blends into the dark behind the words as it goes left: the colours at its left edge are carried on
 * softly under that shade, so no edge shows. A tall photo loses only some of its sky and ground there; a wide one is
 * whole unless there is no room. On a phone it runs from side to side and fades into the page above and below.
 * The large photo fades in over what stood there; the drawing shows only if it cannot be loaded.
 */
export function HeroPhoto({ id, alt, preview, vehicle }: { id: string; alt: string; preview?: CoverPreview; vehicle: DrawnVehicle }) {
  const [kept] = useState(() => keptPhoto(id));
  /** The large photo, when the list began fetching it before the click. */
  const [coming, setComing] = useState(() => comingPhoto(id));
  const [large, setLarge] = useState<HTMLImageElement | null>(null);
  const [ratio, setRatio] = useState<number | undefined>();
  const [failed, setFailed] = useState(false);
  const edge = useRef<HTMLCanvasElement>(null);
  const arrived = (image: HTMLImageElement) => {
    if (image.naturalWidth === 0) return setFailed(true);
    keepPhoto(id, image);
    carryOn(edge.current, image);
    setRatio(ratioOf(image));
  };
  useEffect(() => {
    if (!coming) return;
    let here = true;
    coming.then((image) => here && setLarge(image), () => here && setComing(null));
    return () => {
      here = false;
    };
  }, [coming]);
  if (failed) {
    return (
      <div className="absolute inset-0 md:left-[38%]">
        <Suspense><Drawing vehicle={vehicle} renderClassName="max-w-[47.5rem]" /></Suspense>
      </div>
    );
  }
  const already = kept !== null && isLarge(kept);
  return (
    <HeroStage kept={kept} preview={preview} ratio={ratio} edge={edge}>
      {already ? (
        <span role="img" aria-label={alt} className="sr-only" />
      ) : coming ? (
        large ? <KeptPhoto image={large} alt={alt} className={`${styles.picture} ${styles.arriving}`} /> : null
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photoSrc(id, "hero")}
          alt={alt}
          loading="eager"
          fetchPriority="high"
          decoding="async"
          className={`${styles.picture} transition-opacity duration-500 ease-out motion-reduce:transition-none ${ratio === undefined ? "opacity-0" : ""}`}
          ref={(image) => {
            if (image?.complete && ratio === undefined) arrived(image);
          }}
          onLoad={(e) => arrived(e.currentTarget)}
          onError={() => setFailed(true)}
        />
      )}
    </HeroStage>
  );
}
