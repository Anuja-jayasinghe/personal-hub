"use client";

import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import styles from "./hero-photo.module.css";

/**
 * A vehicle's photo at the top of its page (C437, C438). On a computer it fills the right side of the section, up to
 * its edges, and blends into the dark behind the words as it goes left: the colours at its left edge are carried on
 * softly under that shade, so no edge shows. A tall photo loses only some of its sky and ground there; a wide one is
 * whole unless there is no room. On a phone it runs from side to side and fades into the page above and below.
 * `children` is the drawing, which stands there until the photo has arrived and stays if it never does.
 */
export function HeroPhoto({ src, alt, children }: { src: string; alt: string; children: ReactNode }) {
  /** Width over height, known once the photo is here. */
  const [ratio, setRatio] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const edge = useRef<HTMLCanvasElement>(null);
  const arrived = (image: HTMLImageElement) => {
    const { naturalWidth: width, naturalHeight: height } = image;
    if (width === 0) return setFailed(true);
    // The photo's left edge, squeezed into a tiny column of colours that the style sheet stretches sideways.
    const canvas = edge.current;
    canvas?.getContext("2d")?.drawImage(image, 0, 0, Math.max(1, width * 0.03), height, 0, 0, canvas.width, canvas.height);
    setRatio(width / height);
  };
  if (failed) return children;
  const shown = ratio !== null;
  return (
    <>
      <div className={`absolute inset-0 transition-opacity duration-500 motion-reduce:transition-none ${shown ? "opacity-0" : ""}`} aria-hidden={shown}>
        {children}
      </div>
      <div className={`absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none ${shown ? "" : "opacity-0"}`} style={{ "--ratio": ratio ?? 0.75 } as CSSProperties}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" aria-hidden className="absolute inset-0 size-full scale-110 object-fill blur-[2.5rem] brightness-[0.6] md:hidden" />
        <div className={styles.box}>
          <canvas ref={edge} width={2} height={48} aria-hidden />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={alt}
            loading="eager"
            fetchPriority="high"
            decoding="async"
            ref={(image) => {
              if (image?.complete && ratio === null) arrived(image);
            }}
            onLoad={(e) => arrived(e.currentTarget)}
            onError={() => setFailed(true)}
          />
        </div>
        <div className={styles.shade} />
      </div>
    </>
  );
}
