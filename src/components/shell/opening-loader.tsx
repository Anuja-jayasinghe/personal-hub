import { LIGHT_EDGES, LIGHT_JOINTS, LIGHT_POINTS } from "@/components/brand/logo-light";
import { loaderWalk } from "./loader-walk";
import "./loader-frames.css";
import "./opening-loader.css";

const walk = loaderWalk();
const { path, length } = walk;
const JOINTS = [...new Set(walk.joints.map(([, j]) => j))];
const LINES = [...new Set(walk.lines.map(([, , i]) => i))];
const LOOP = `${walk.duration.toFixed(3)}s`;
const line = (i: number) => `M${LIGHT_POINTS[LIGHT_EDGES[i][0]].join(" ")}L${LIGHT_POINTS[LIGHT_EDGES[i][1]].join(" ")}`;
const width = (i: number) => (i < 37 ? 18 : 10);
/** Layers of dashes make the fading tail: [how long, how wide, how solid]. The first is the head's glow, blurred. */
const TAIL = [
  [1, 170, 0.6],
  [520, 11, 0.2],
  [340, 14, 0.35],
  [180, 17, 0.6],
  [70, 19, 0.95],
  [1, 30, 1],
] as const;

/**
 * The opening screen (boards Ld3-light, C333 to C337): a light finds its way round the mark while the hub
 * is on its way. It pauses at the joints, which flare and send out a ring, and leaves the lines warm
 * behind it. It is in the first thing the server sends and moves by CSS alone, so it never waits for a
 * script and never adds to the wait: the page replaces it the moment it arrives. A phone shows it at once
 * (it follows the opening picture), a computer only after 0.3 s. After 8 s it says so.
 */
export function OpeningLoader() {
  return (
    <div role="status" aria-label="Loading" className="hub-loader">
      <svg viewBox="8 8 472 604" width="6.25rem" height="8rem" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="hub-loader-mark">
        {/* A blur inside the SVG, in the mark's own units: Safari does not take a CSS one on a path. */}
        <filter id="hub-loader-blur" filterUnits="userSpaceOnUse" x={-150} y={-150} width={790} height={920}>
          <feGaussianBlur stdDeviation={38} />
        </filter>
        <g className="hub-loader-lines">
          {LIGHT_EDGES.map((_, i) => (
            <path key={i} d={line(i)} strokeWidth={width(i)} />
          ))}
        </g>
        <g className="hub-loader-joints">
          {LIGHT_JOINTS.map((j) => (
            <circle key={j} cx={LIGHT_POINTS[j][0]} cy={LIGHT_POINTS[j][1]} r={23} />
          ))}
        </g>
        <g className="hub-loader-fx hub-loader-warm">
          {LINES.map((i) => (
            <path key={i} d={line(i)} strokeWidth={width(i)} style={{ animationName: `hub-warm-${i}`, animationDuration: LOOP }} />
          ))}
        </g>
        <g className="hub-loader-fx">
          {TAIL.map(([dash, size, solid]) => (
            <path
              key={`${dash}-${size}`}
              d={path}
              className={size > 100 ? "hub-loader-light hub-loader-glow" : "hub-loader-light"}
              strokeWidth={size}
              strokeOpacity={solid}
              filter={size > 100 ? "url(#hub-loader-blur)" : undefined}
              strokeDasharray={`${dash} ${length - dash}`}
              // Each layer starts `dash` behind the head, so their leading ends meet. Two animations: the walk and the fade-in.
              style={{ "--from": `${dash}px`, animationDuration: `${LOOP}, 0.7s` } as React.CSSProperties}
            />
          ))}
        </g>
        <g className="hub-loader-fx hub-loader-rings">
          {JOINTS.map((j) => (
            <circle key={j} cx={LIGHT_POINTS[j][0]} cy={LIGHT_POINTS[j][1]} r={23} vectorEffect="non-scaling-stroke" style={{ animationName: `hub-ring-${j}`, animationDuration: LOOP }} />
          ))}
        </g>
        <g className="hub-loader-fx hub-loader-flares">
          {JOINTS.map((j) => (
            <circle key={j} cx={LIGHT_POINTS[j][0]} cy={LIGHT_POINTS[j][1]} r={23} style={{ animationName: `hub-flare-${j}`, animationDuration: LOOP }} />
          ))}
        </g>
      </svg>
      <p className="hub-loader-late">Taking longer than usual</p>
      <p className="hub-loader-lost">
        Lost the connection. {/* A plain link works before any script has run. */}
        <a href="">Reconnect</a>
      </p>
    </div>
  );
}
