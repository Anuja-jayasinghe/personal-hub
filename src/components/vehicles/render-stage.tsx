/**
 * The stage every vehicle render stands on (DESIGN.md, The car): a soft contact shadow and nothing else,
 * grey and white like the rest of the hub (C323). Coordinates are the renders' 360 x 170 view box, with
 * the ground at y = 137.
 */

export const GROUND_Y = 137;

/** Gradients and filters the renders use; put inside the render's <defs>. */
export function StageDefs({ id }: { id: (name: string) => string }) {
  return (
    <>
      <radialGradient id={id("lamp")} cx=".5" cy=".5" r=".5">
        <stop offset="0" stopColor="#F0F0F0" stopOpacity=".9" />
        <stop offset="1" stopColor="#F0F0F0" stopOpacity="0" />
      </radialGradient>
      <filter id={id("blur")} x="-20%" y="-200%" width="140%" height="500%">
        <feGaussianBlur stdDeviation="4" />
      </filter>
    </>
  );
}

/** The contact shadow under a vehicle `shadowRx` wide around `cx`. */
export function StageFloor({ id, cx = 182, shadowRx = 160 }: { id: (name: string) => string; cx?: number; shadowRx?: number }) {
  return <ellipse cx={cx} cy={GROUND_Y + 1} rx={shadowRx} ry="6" fill="#000" opacity=".85" filter={`url(#${id("blur")})`} />;
}
