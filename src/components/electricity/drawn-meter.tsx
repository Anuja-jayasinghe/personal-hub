"use client";

import { useId, useLayoutEffect, useState, type ReactNode } from "react";
import { freshLoad, freshLoadPlayed } from "@/components/shell/fresh-load";
import { meterStage, rollWheels, wheelPositions, type MeterStage } from "@/features/electricity/wheels";
import { pickTenths, type HeldTenths } from "./tenths";

export type DrawnMeterProps = {
  name: string;
  /** Used since the last bill and units left to the limit, in hundredths; null until known. */
  used: number | null;
  left: number | null;
  /** The newest reading, in hundredths; null when there is none. */
  reading: number | null;
  /** True for the live meter, false for an idle one, null while none is marked. */
  live: boolean | null;
  nearUnits: number;
  /** A control laid over the supply wire of an idle meter (C218). */
  wireControl?: ReactNode;
  /** The Electricity page, where the meters are the main thing: they fill their columns from tablet width up (C405). */
  large?: boolean;
  /** The names of the meters shown with this one: their tenths digits always differ (C406). */
  beside?: string[];
};

const HEAT: Record<MeterStage, string> = { cool: "var(--foreground)", near: "var(--status-soon)", over: "var(--destructive)" };
const TINT: Record<MeterStage, string> = { cool: "#101010", near: "#241205", over: "#2A0A0D" };
const WORD: Record<MeterStage, string> = { cool: "room to go", near: "near the limit", over: "over the limit" };

/** The old meter's red around the tenths: dark on purpose, so it is never taken for the over-the-limit red. */
const TENTHS_FRAME = "#7A2226";

/** One digit wheel: the window, the strip of digits that rolls to `position`, and its two shadows. */
function Wheel({ x, y, width, height, step, size, position, fill, ink, edge = "var(--input)", moves = true, tint = false, late = "hub-meter-figure" }: { x: number; y: number; width: number; height: number; step: number; size: number; position: number | null; fill: string; ink: string; edge?: string; moves?: boolean; tint?: boolean; late?: string }) {
  const clip = useId();
  const centre = x + width / 2;
  const baseline = y + height / 2 + size * 0.36;
  return (
    <>
      <clipPath id={clip}>
        <rect x={x} y={y} width={width} height={height} rx={4} />
      </clipPath>
      <rect x={x} y={y} width={width} height={height} rx={4} fill={fill} stroke={edge} className={tint ? "hub-meter-tint" : undefined} />
      <g clipPath={`url(#${clip})`}>
        <g className={`${late} ${moves ? "motion-safe:transition-transform motion-safe:duration-1000 motion-safe:ease-[cubic-bezier(.2,.8,.2,1)]" : ""}`} style={{ transform: `translateY(${-(position ?? 0) * step}px)`, visibility: position === null ? "hidden" : undefined }}>
          {/* 9 sits above 0 and 0, 1 below 9, so a wheel between digits never shows a gap. */}
          {[-1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => (
            <text key={i} x={centre} y={baseline + i * step} fontSize={size} fontWeight={500} textAnchor="middle" fill={ink} className="font-mono">
              {(i + 10) % 10}
            </text>
          ))}
        </g>
        <rect x={x} y={y} width={width} height={height * 0.13} fill="#000" opacity={0.55} />
        <rect x={x} y={y + height * 0.87} width={width} height={height * 0.13} fill="#000" opacity={0.55} />
      </g>
    </>
  );
}

const tenthsKey = (name: string) => `hub-meter-decimal:${name}`;

function heldTenths(name: string): HeldTenths | null {
  try {
    return JSON.parse(window.localStorage.getItem(tenthsKey(name)) ?? "null");
  } catch {
    return null;
  }
}

/**
 * The decorative decimal wheel (C213, C225): a random digit from 1 to 9, remembered on this device and
 * changed only now and then, when the live meter's page is opened again after an hour or two, or when a
 * meter `beside` it shows the same digit (C406). It is never stored, added up or read aloud.
 */
function tenthsFor(name: string, live: boolean, beside: string[]): number {
  const held = heldTenths(name);
  const now = Date.now();
  const next = pickTenths(held, beside.flatMap((other) => heldTenths(other)?.d ?? []), live && held !== null && now >= held.next, now);
  if (next !== held) {
    try {
      window.localStorage.setItem(tenthsKey(name), JSON.stringify(next));
    } catch {}
  }
  return next.d;
}

/** One picture of the wheels on their way. `used` is in hundredths; the register's first wheel is the tenths. */
type Rolling = { used: number; usedWheels: number[]; readingWheels: number[] };
const ROLL_MS = { full: 1500, quick: 600 };

/**
 * What the wheels show (C186, C407): on a fresh load they count from the last bill to now, the units used from 0,
 * and the tenths turn with them. On an ordinary refresh only the units used and the tenths spin, quickly, and the
 * register stands still (C408). Any other time they simply stand at their figures. `tenths` is null until this
 * device's digit is known.
 */
function useWheels({ name, live, beside, used, reading }: { name: string; live: boolean | null; beside: string[]; used: number | null; reading: number | null }) {
  const [tenths, setTenths] = useState<number | null>(null);
  const [rolling, setRolling] = useState<Rolling | null>(null);
  const others = JSON.stringify(beside);
  useLayoutEffect(() => {
    const digit = tenthsFor(name, live === true, JSON.parse(others) as string[]);
    setTenths(digit);
    const load = freshLoad();
    if (!load || reading === null) return;
    const units = Math.floor((used ?? 0) / 100);
    const now = Math.floor(reading / 100);
    const rollUsed = rollWheels(0, units, 3);
    const register = wheelPositions(now, 5);
    const rollReading =
      load === "full"
        ? rollWheels(Math.max(0, now - units) * 10, now * 10 + digit, 6)
        : // Once round and on to the digit.
          (along: number) => [((10 + digit) * along) % 10, ...register];
    const at = (along: number): Rolling => ({ used: units * 100 * along, usedWheels: rollUsed(along), readingWheels: rollReading(along) });
    setRolling(at(0));
    let start: number | null = null;
    let frame = requestAnimationFrame(function step(time) {
      // Both meters have seen the mark by the first frame.
      freshLoadPlayed();
      // The idle meter follows a moment later, as on the board.
      start ??= time + (load === "full" && live === false ? 140 : 0);
      const t = Math.min(1, Math.max(0, (time - start) / ROLL_MS[load]));
      setRolling(t < 1 ? at(1 - (1 - t) ** 3) : null);
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => {
      cancelAnimationFrame(frame);
      setRolling(null);
    };
    // Only on arrival: figures that change later move by themselves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, live, others]);
  return { tenths, rolling };
}

/** Near its limit but the house is on the other meter: nothing to do, so the words say so quietly (C403). */
function wording(left: number | null, live: boolean | null, nearUnits: number) {
  const stage = meterStage(left, nearUnits);
  const resting = live === false && stage === "near" && left !== null;
  return { stage, resting, word: resting ? `resting · ${Math.floor(left / 100)} left` : WORD[stage] };
}

/**
 * The hub's meter (the redesign's M5a): units used this cycle on the large wheels, a disc that turns on the
 * live meter with a rim that fills towards the limit, and the reading on the register below.
 */
export function DrawnMeter({ name, used, left, reading, live, nearUnits, wireControl, large = false, beside = [] }: DrawnMeterProps) {
  const { tenths, rolling } = useWheels({ name, live, beside, used, reading });
  // While the wheels count up, the colour, the rim and the words go with the units shown.
  const shownUsed = rolling && used !== null ? rolling.used : used;
  const shownLeft = left === null || used === null || shownUsed === null ? left : left + used - shownUsed;
  const { stage, word, resting } = wording(shownLeft, live, nearUnits);
  const final = wording(left, live, nearUnits);
  const heat = HEAT[stage];
  const units = used === null ? 0 : Math.floor(used / 100);
  const limit = used === null || left === null ? null : Math.round((used + left) / 100);
  const share = shownUsed === null || shownLeft === null || shownUsed + shownLeft <= 0 ? 0 : Math.min(1, shownUsed / (shownUsed + shownLeft));
  const usedWheels = rolling?.usedWheels ?? wheelPositions(units, 3);
  const [tenthsWheel, ...readingWheels] = rolling?.readingWheels ?? [tenths, ...wheelPositions(reading === null ? 0 : Math.floor(reading / 100), 5)];
  const tag = [live === null ? null : live ? "LIVE" : "IDLE", limit === null ? null : `limit ${limit}`].filter(Boolean).join(" · ");
  const words = `${name}: ${used === null ? "not counting until there is a bill" : `${units} units used this cycle${left === null ? "" : left >= 0 ? `, ${Math.floor(left / 100)} left` : `, ${Math.ceil(-left / 100)} over`}, ${final.resting ? "resting" : final.word}`}${reading === null ? "" : `. Latest reading ${Math.floor(reading / 100)}`}${live === true ? ". Live" : live === false ? ". Idle" : ""}.`;

  return (
    <div className={`relative mx-auto w-full ${large ? "max-w-[21.875rem] md:max-w-[31rem]" : "max-w-[21.875rem]"}`}>
      <svg viewBox="0 0 330 330" role="img" aria-label={words} className="w-full">
        <path d="M165 0V36" fill="none" stroke="#2E2E2E" strokeWidth={3} className="hub-meter-wire" />
        {live ? <path d="M165 0V36" fill="none" stroke={heat} strokeWidth={3} strokeDasharray="5 7" className="hub-meter-wire hub-meter-heat motion-safe:animate-[hub-feed_0.9s_linear_infinite]" /> : null}
        <rect x={12} y={36} width={306} height={268} rx={24} fill="var(--card)" stroke="var(--input)" strokeWidth={1.2} />
        <circle cx={165} cy={36} r={4.5} fill={live ? heat : "var(--quiet)"} />
        <text x={30} y={56} fontSize={14} fontWeight={600} fill="var(--foreground)">
          {name.length > 16 ? `${name.slice(0, 15)}…` : name}
        </text>
        <text x={300} y={56} fontSize={11} textAnchor="end" className="font-mono" fill="var(--muted-foreground)">
          {tag}
        </text>

        {[2, 1, 0].map((k, i) => (
          <Wheel key={k} x={95 + i * 48} y={68} width={44} height={56} step={44} size={40} position={usedWheels[k]} fill={TINT[stage]} ink={heat} moves={rolling === null} tint />
        ))}
        <text x={165} y={140} fontSize={11} textAnchor="middle" className="font-mono" fill="var(--muted-foreground)">
          {used === null ? "waiting for a bill" : "kWh used this cycle"}
        </text>

        <path className="hub-meter-heat" d="M55 180V192A110 26 0 0 0 275 192V180" fill="#141414" stroke={heat} strokeWidth={1.6} />
        <ellipse className="hub-meter-heat" cx={165} cy={180} rx={110} ry={26} fill="#1B1B1B" stroke={heat} strokeWidth={1.6} />
        <ellipse cx={165} cy={180} rx={98} ry={20} fill="none" stroke="#2A2A2A" strokeWidth={6} />
        {share > 0 ? <ellipse className="hub-meter-figure" cx={165} cy={180} rx={98} ry={20} fill="none" stroke={heat} strokeWidth={6} pathLength={100} strokeDasharray={`${share * 100} 100`} /> : null}
        {/* The mark on the disc's edge: it travels on the live meter. */}
        <path d="M55 187A110 26 0 0 0 275 187" fill="none" stroke="var(--foreground)" strokeWidth={9} strokeDasharray="26 700" strokeDashoffset={-150} className={live ? "motion-safe:animate-[hub-disc_2.4s_linear_infinite]" : undefined} />
        <ellipse cx={165} cy={180} rx={11} ry={3.6} fill="#000" stroke="var(--input)" />

        <rect x={61} y={237} width={208} height={50} rx={8} fill="#000" stroke="var(--input)" strokeWidth={1.2} />
        {[4, 3, 2, 1, 0].map((k, i) => (
          <Wheel key={k} x={67 + i * 31} y={242} width={28} height={40} step={29} size={22} position={readingWheels[k]} fill="#161616" ink="var(--foreground)" moves={rolling === null} late="hub-meter-register" />
        ))}
        {/* The tenths sit in a deep red frame, as on a real meter, instead of after a dot (C404). */}
        <rect x={226.5} y={239} width={38} height={46} rx={6} fill={TENTHS_FRAME} />
        <Wheel x={231.5} y={242} width={28} height={40} step={29} size={22} position={tenthsWheel} fill="#161616" ink="var(--foreground)" edge="rgb(0 0 0 / 0.5)" moves={false} />
        <text x={165} y={324} fontSize={12} textAnchor="middle" className="hub-meter-figure font-mono" fill={used === null || resting ? "var(--muted-foreground)" : heat}>
          {used === null ? "no cycle yet" : word}
        </text>
      </svg>
      {wireControl ? <span className="absolute top-0 left-1/2 flex h-12 w-28 -translate-x-1/2 items-start justify-center">{wireControl}</span> : null}
    </div>
  );
}
