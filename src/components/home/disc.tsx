import { useId, type ReactNode, type Ref } from "react";
import { DISC } from "@/features/home/disc";

const R = 500;
const RY = DISC.depth * 10;
const EDGE = DISC.edge * 10;

/**
 * Home's turntable (C470): the disc alone, 1000 wide, with whatever stands on it. Its size comes from the page (home.css),
 * so the loading screen and the page have it in the same place. `ticks` and `mark` are what turns.
 */
export function Disc({ ticks, mark, children, className = "" }: { ticks?: Ref<SVGPathElement>; mark?: Ref<SVGPathElement>; children?: ReactNode; className?: string }) {
  const id = useId();
  const ring = (k: number) => ({ cx: R, cy: RY, rx: R * k, ry: RY * k });
  return (
    <div className={`home-disc ${className}`}>
      <svg viewBox={`0 0 ${R * 2} ${RY * 2 + EDGE}`} aria-hidden className="block w-full overflow-visible">
        <defs>
          <radialGradient id={`${id}pool`}>
            <stop offset="0" stopColor="#fff" stopOpacity=".13" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${id}far`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={RY * 2}>
            <stop offset="0" stopColor="#5A5E62" stopOpacity=".25" />
            <stop offset="1" stopColor="#5A5E62" />
          </linearGradient>
        </defs>
        <path d={`M0 ${RY}v${EDGE}A${R} ${RY} 0 0 0 ${R * 2} ${RY + EDGE}v-${EDGE}`} fill="#141414" stroke="var(--foreground)" strokeWidth={1.6} vectorEffect="non-scaling-stroke" />
        <ellipse {...ring(1)} fill="#101010" stroke="var(--foreground)" strokeWidth={1.6} vectorEffect="non-scaling-stroke" />
        <ellipse {...ring(0.9)} fill="none" stroke="#242424" strokeWidth={17} />
        <ellipse {...ring(0.45)} fill="none" stroke="#222" />
        <ellipse cx={R} cy={RY * 1.5} rx={R * 0.42} ry={RY * 0.48} fill={`url(#${id}pool)`} />
        <ellipse {...ring(0.09)} fill="#000" stroke="var(--input)" />
        <path ref={ticks} fill="none" stroke={`url(#${id}far)`} strokeWidth={1.4} vectorEffect="non-scaling-stroke" />
        <path ref={mark} fill="none" stroke="var(--foreground)" strokeWidth={EDGE * 0.8} />
      </svg>
      {children}
    </div>
  );
}
