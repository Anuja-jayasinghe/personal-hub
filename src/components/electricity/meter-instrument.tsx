import { formatKwh } from "@/features/electricity/usage";
import Link from "next/link";
import type { ReactNode } from "react";
import { LastCheckedLine } from "@/components/electricity/last-checked-line";
import { stateLamp } from "@/components/electricity/limit-chips";
import { MeterBadge } from "@/components/electricity/meter-tone";
import { dialArc, dialPoint, dialTicks, gaugeTop, type Dial } from "@/features/electricity/gauge";
import type { LastChecked } from "@/features/electricity/last-checked";
import type { MeterState } from "@/features/electricity/limits";
import { leftHeadline } from "@/features/electricity/limits-text";

export type InstrumentMeter = {
  id: string;
  name: string;
  /** Where the instrument links; none on the one-meter page. */
  href?: string;
  /** Used since the last bill, hundredths of a kWh; null when it cannot be known yet. */
  used: number | null;
  /** Units left to this meter's current limit, in hundredths; null until usage is known. */
  left: number | null;
  /** Where the cycle ends at this pace, hundredths; null without a pace. */
  projected: number | null;
  state: MeterState;
  /** True for the live meter, false for an idle one, null while no meter is marked live (#69). */
  live: boolean | null;
  /** The newest reading, hundredths; null when there is none. */
  reading: number | null;
  check: LastChecked;
  /** The meter's job in words ("33 to 120", "Allowed to 180"). */
  role: string;
  /**
   * Replaces the LIVE / IDLE tag with a control (C131): the owner's quiet switch on an idle meter. It
   * sits over the tag's place, outside the instrument's link, since a button cannot go inside a link.
   */
  liveControl?: ReactNode;
};

const STROKE = { ok: "var(--primary)", near: "var(--status-soon-mark)", over: "var(--status-overdue)" } as const;

/**
 * The meter instrument (S.4, C109; design board "Electricity: the meter instrument"). One dial per
 * meter replaces both the old meter module and the separate slab line, so the same numbers are not
 * shown twice: the arc is units used this cycle, the dashed needle is where the pace leads by the end
 * of the cycle, amber marks the low slab and red the high one. Under it, the cycle usage in Geist,
 * the reading as dial digits, and when it was last read. Units only: prices come with the tariff.
 */
export function MeterInstrument({
  meter,
  low,
  high,
  size = "md",
  showName = true,
}: {
  meter: InstrumentMeter;
  low: number;
  high: number;
  size?: "md" | "lg";
  /** Off on the one-meter tab, where the page already names the meter. */
  showName?: boolean;
}) {
  const dial: Dial = { cx: 130, cy: 120, r: 96, top: gaugeTop(high) };
  const used = meter.used === null ? null : meter.used / 100;
  const remaining = meter.left === null ? null : leftHeadline({ left: meter.left });
  const pace = meter.projected === null ? null : meter.projected / 100;
  const stroke = STROKE[meter.state];
  // The needles stop short of the scale numbers so they never cover them.
  const needle = used === null ? null : dialPoint(dial, used, dial.r - 40);
  const needleDegrees = needle ? (Math.atan2(needle.y - dial.cy, needle.x - dial.cx) * 180) / Math.PI : -120;
  const paceTip = pace === null ? null : dialPoint(dial, pace, dial.r - 40);
  // The "~128" label sits outside the slab arcs. Its width is what reaches the arc where the dial runs sideways,
  // so it is pushed out by up to 7 more the closer it is to the left or right of the dial (the top keeps 17).
  const paceSide = pace === null ? 0 : Math.abs(dialPoint(dial, pace, 1).x - dial.cx);
  const paceLabel = pace === null ? null : dialPoint(dial, pace, dial.r + 17 + 7 * paceSide);
  const labels = [
    { v: 0, fill: "var(--label)" },
    { v: low, fill: "var(--status-soon)" },
    { v: high, fill: "var(--status-overdue)" },
  ];
  const words = `${meter.name}: ${remaining === null ? "not counting yet" : remaining.label === "left" ? `${remaining.value} units left to the current limit` : `${remaining.value} units over the current limit`}${used === null ? "" : `, ${Math.round(used)} used this cycle`}${pace !== null ? `, on pace for about ${Math.round(pace)}` : ""}${meter.live === true ? ", live" : meter.live === false ? ", idle" : ""}. ${meter.role}.`;

  const body = (
    <>
      <span className={`flex items-center gap-2 md:gap-2.5 ${showName ? "min-h-9 md:min-h-0" : ""}`}>
        {showName ? (
          <>
            <MeterBadge name={meter.name} className="h-6 min-w-7 text-xs" />
            <span className="line-clamp-2 min-w-0 flex-1 text-sm leading-tight font-semibold md:text-[0.9375rem]">{meter.name}</span>
          </>
        ) : (
          <span className="flex-1" />
        )}
        {meter.liveControl ? (
          <span aria-hidden className="invisible h-6 w-24" />
        ) : meter.live !== null ? (
          <span className={`flex items-center gap-1.5 font-mono text-[0.625rem] font-semibold tracking-[0.1em] md:tracking-[0.16em] ${meter.live ? "text-primary" : "text-label"}`}>
            <span aria-hidden className={`size-1.5 rounded-full ${meter.live ? "bg-primary" : "bg-quiet"}`} />
            {meter.live ? "LIVE" : "IDLE"}
          </span>
        ) : null}
      </span>

      <span className="relative block">
        <svg viewBox="0 0 260 200" className="w-full overflow-visible" aria-hidden>
          <path d={dialArc(dial, 0, dial.top)} fill="none" stroke="var(--raised)" strokeWidth={10} strokeLinecap="round" />
          <path d={dialArc(dial, low, high, dial.r + 9)} fill="none" stroke="var(--status-soon-mark)" strokeWidth={3} strokeLinecap="round" opacity={0.9} />
          <path d={dialArc(dial, high, dial.top, dial.r + 9)} fill="none" stroke="var(--status-overdue)" strokeWidth={3} strokeLinecap="round" />
          <path d={dialTicks(dial, 20, dial.r - 12, dial.r - 6)} fill="none" stroke="var(--quiet)" strokeWidth={1.5} />
          {used !== null && used > 0 ? <path d={dialArc(dial, 0, used)} fill="none" stroke={stroke} strokeWidth={10} strokeLinecap="round" /> : null}
          {paceTip ? (
            <line x1={dial.cx} y1={dial.cy} x2={paceTip.x} y2={paceTip.y} stroke={stroke} strokeWidth={2} strokeDasharray="3 5" strokeLinecap="round" opacity={0.55} />
          ) : null}
          {needle ? (
            <g
              className="meter-needle"
              style={{
                transform: `rotate(${needleDegrees}deg)`,
                transformOrigin: `${(dial.cx / 260) * 100}% ${(dial.cy / 200) * 100}%`,
              }}
            >
              <line x1={dial.cx} y1={dial.cy} x2={dial.cx + dial.r - 40} y2={dial.cy} stroke="var(--foreground)" strokeWidth={3} strokeLinecap="round" />
              <circle cx={dial.cx + dial.r - 40} cy={dial.cy} r={4} fill="var(--foreground)" />
            </g>
          ) : null}
          <circle cx={dial.cx} cy={dial.cy} r={9} fill="var(--card)" stroke={stroke} strokeWidth={3} />
          {labels.map((l) => {
            const p = dialPoint(dial, l.v, dial.r - 26);
            return (
              <text key={l.v} x={p.x} y={p.y + 3} textAnchor="middle" fontSize={10} fill={l.fill} className="font-mono">
                {l.v}
              </text>
            );
          })}
          {paceLabel && pace !== null ? (
            <text x={paceLabel.x} y={paceLabel.y + 3} textAnchor="middle" fontSize={9.5} fill={stroke} className="font-mono">
              ~{Math.round(pace)}
            </text>
          ) : null}
        </svg>
        <span className="absolute inset-x-0 bottom-[6%] flex items-baseline justify-center gap-1.5">
          <span className={`font-display leading-none font-semibold tracking-tight ${size === "lg" ? "text-5xl md:text-6xl" : "text-3xl md:text-4xl"} ${used === null ? "text-label" : ""}`}>
            {meter.used === null ? "–" : formatKwh(meter.used).replace(" kWh", "")}
          </span>
          <span className="text-xs text-muted-foreground">{used === null ? "no cycle usage yet" : "kWh used"}</span>
        </span>
      </span>

      <span className="grid grid-cols-2 gap-3 border-t border-border pt-3">
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="text-xs text-muted-foreground">{remaining ? (remaining.label === "left" ? "Remaining" : "Over limit") : "Current limit"}</span>
          <span className={`text-sm font-semibold tabular-nums ${remaining?.label === "over" ? "text-status-overdue" : "text-foreground"}`}>
            {remaining ? `${remaining.value} units` : "Waiting for a bill"}
          </span>
        </span>
        <span className="flex min-w-0 flex-col gap-0.5 text-right">
          <span className="text-xs text-muted-foreground">Latest reading</span>
          <span className="truncate text-sm font-semibold tabular-nums">{meter.reading === null ? "Not recorded" : formatKwh(meter.reading)}</span>
        </span>
        <span className="col-span-2 flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5"><span aria-hidden className={`size-1.5 rounded-full ${stateLamp[meter.state]}`} />{meter.role}</span>
          <LastCheckedLine check={meter.check} />
        </span>
      </span>
    </>
  );

  const frame = `flex flex-col gap-3 rounded-xl border bg-card p-3.5 md:p-4 ${meter.live ? "border-primary/55" : "border-border"}`;
  const instrument = meter.href ? (
    <Link href={meter.href} aria-label={words} className={`${frame} outline-none hover:border-primary/60 focus-visible:ring-2 focus-visible:ring-ring`}>
      {body}
    </Link>
  ) : (
    <section aria-label={words} className={frame}>
      {body}
    </section>
  );
  if (!meter.liveControl) return instrument;
  return (
    <div className="relative grid">
      {instrument}
      <span className="absolute top-3 right-3 flex h-6 items-center md:top-5 md:right-5">{meter.liveControl}</span>
    </div>
  );
}
