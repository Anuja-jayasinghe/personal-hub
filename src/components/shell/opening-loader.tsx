import { LIGHT_EDGES, LIGHT_JOINTS, LIGHT_POINTS } from "@/components/brand/logo-light";
import { loaderWalk } from "./loader-walk";
import "./opening-loader.css";

const { path, length } = loaderWalk();
/** Layers of dashes make the fading tail: [how long, how wide, how solid]. */
const TAIL = [
  [520, 11, 0.2],
  [340, 14, 0.35],
  [180, 17, 0.6],
  [70, 19, 0.95],
  [1, 30, 1],
] as const;

/**
 * The opening screen (boards Ld3-light, C333 to C337): a light finds its way round the mark while the hub
 * is on its way. It is in the first thing the server sends and moves by CSS alone, so it never waits for a
 * script and never adds to the wait: the page replaces it the moment it arrives. A phone shows it at once
 * (it follows the opening picture), a computer only after 0.3 s. After 8 s it says so.
 */
export function OpeningLoader() {
  return (
    <div role="status" aria-label="Loading" className="hub-loader">
      <svg viewBox="8 8 472 604" width={100} height={128} fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="hub-loader-mark">
        <g className="hub-loader-lines">
          {LIGHT_EDGES.map(([a, b], i) => (
            <path key={i} d={`M${LIGHT_POINTS[a].join(" ")}L${LIGHT_POINTS[b].join(" ")}`} strokeWidth={i < 37 ? 18 : 10} />
          ))}
        </g>
        <g className="hub-loader-joints">
          {LIGHT_JOINTS.map((j) => (
            <circle key={j} cx={LIGHT_POINTS[j][0]} cy={LIGHT_POINTS[j][1]} r={23} />
          ))}
        </g>
        {TAIL.map(([dash, width, solid]) => (
          <path
            key={dash}
            d={path}
            className="hub-loader-light"
            strokeWidth={width}
            strokeOpacity={solid}
            strokeDasharray={`${dash} ${length - dash}`}
            // Each layer starts `dash` behind the head, so their leading ends meet.
            style={{ "--from": `${dash}`, "--to": `${dash - length}`, animationDuration: `${(length / 690).toFixed(2)}s` } as React.CSSProperties}
          />
        ))}
      </svg>
      <p className="hub-loader-late">Taking longer than usual</p>
      <p className="hub-loader-lost">
        Lost the connection. {/* A plain link works before any script has run. */}
        <a href="">Reconnect</a>
      </p>
    </div>
  );
}
