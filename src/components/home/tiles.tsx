import Link from "next/link";
import { InView } from "@/components/home/in-view";
import type { TileKey } from "@/features/home/choices";
import type { HomeTile } from "@/features/home/load";

const frame = { viewBox: "0 0 92 52", width: "5.75rem", height: "3.25rem", fill: "none", stroke: "var(--foreground)", strokeWidth: 1.4, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

/** Two bills: the front one feeds up over the one behind, and its lines print (tiles 2, C392). */
function Bills() {
  return (
    <svg {...frame} viewBox="23 0 92 52">
      <path d="M24 8h30v36l-5-3-5 3-5-3-5 3-5-3-5 3z" stroke="var(--quiet)" />
      <g className="home-feed">
        <path d="M36 4h32v38l-5.3-3-5.4 3-5.3-3-5.4 3-5.3-3-5.3 3z" fill="var(--card)" />
        <path d="M42 13h20" pathLength={1} className="home-draw" style={{ animationDelay: "350ms" }} />
        <path d="M42 20h20" pathLength={1} className="home-draw" style={{ animationDelay: "430ms" }} />
        <path d="M42 27h11" pathLength={1} className="home-draw" style={{ animationDelay: "510ms" }} />
      </g>
    </svg>
  );
}

/** The car rolls in and its wheels turn until it stops. */
function Car() {
  return (
    <svg {...frame} viewBox="5 0 92 52">
      <g className="home-roll">
        <path d="M6 38V29l10-3 11-13h28l15 16 16 4v5" />
        <path d="M6 38h9M33 38h25M76 38h10M30 26h36M46 13v13" />
        {[24, 67].map((cx) => (
          <g key={cx} className="home-wheel">
            <circle cx={cx} cy={39} r={8} />
            <path d={`M${cx} 34v10`} stroke="var(--quiet)" />
          </g>
        ))}
      </g>
    </svg>
  );
}

/** Two cheques; the signature writes itself. */
function Cheques() {
  return (
    <svg {...frame} viewBox="9 0 92 52">
      <rect x={18} y={6} width={62} height={30} rx={4} stroke="var(--quiet)" />
      <rect x={10} y={16} width={62} height={30} rx={4} fill="var(--card)" />
      <path d="M17 25h34M17 32h22" />
      <path d="M48 39c4-6 6 4 10-2s5 1 7 0" pathLength={1} className="home-sign" />
    </svg>
  );
}

/** The drawings, also in the small Home of Settings › What Home shows (C462). */
export const TILE_ART: Record<TileKey, () => React.ReactElement> = { bills: Bills, vehicles: Car, cheques: Cheques };
const NAME: Record<TileKey, string> = { bills: "Bills", vehicles: "Vehicles", cheques: "Cheques" };

/** A tile per section on a phone (C201, C206): a drawn object and its figure; the name is for screen readers. */
export function Tiles({ tiles }: { tiles: readonly HomeTile[] }) {
  if (tiles.length === 0) return null;
  return (
    <ul aria-label="Your sections" className="flex flex-wrap gap-2 md:hidden">
      {tiles.map((t) => {
        const Art = TILE_ART[t.key];
        return (
          <li key={t.key} className="grow basis-[calc(50%-0.5rem)]">
            <InView className="h-full">
            <Link href={t.href} aria-label={`${NAME[t.key]}: ${t.figure}, ${t.line}`} className="flex h-full min-h-32 flex-col justify-between gap-2 rounded-2xl border bg-card p-3 outline-none focus-visible:ring-2 focus-visible:ring-ring motion-safe:transition-transform motion-safe:active:scale-[0.98]">
              <Art />
              <span className="min-w-0">
                <span className="block truncate font-mono text-lg font-medium">{t.figure}</span>
                <span className="block truncate text-xs text-muted-foreground">{t.line}</span>
              </span>
            </Link>
            </InView>
          </li>
        );
      })}
    </ul>
  );
}
