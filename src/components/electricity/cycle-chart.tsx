"use client";

import { useState } from "react";
import type { CyclePoint } from "@/features/electricity/cycle";
import { formatKwh } from "@/features/electricity/usage";
import { formatDate } from "@/lib/format";

export type CycleLine = {
  id: string;
  name: string;
  /** CSS colour for this meter's line (from its tone). */
  stroke: string;
  points: CyclePoint[];
  /** What the whole cycle reaches at this pace, hundredths; null when there is no pace. */
  projected: number | null;
};

const W = 1200;
const H = 230;
const PAD = { left: 6, right: 30, top: 22, bottom: 24 };

/**
 * The cycle chart (DESIGN.md, Other number pictures; board HElectricityDesktop): units used so far
 * this cycle per meter as node-and-line series against dashed 120 and 180 guide lines, with the pace
 * as a dashed line to the end of the cycle. x is days since each meter's last bill. Every reading is a
 * node with its date, cycle usage and dial reading available on hover, focus or tap.
 * All figures are hundredths of a kWh.
 */
export function CycleChart({ lines, low, high, cycleDays }: { lines: CycleLine[]; low: number; high: number; cycleDays: number }) {
  const [active, setActive] = useState<{ id: string; index: number } | null>(null);
  const drawn = lines.filter((l) => l.points.length > 1);
  if (drawn.length === 0) return null;

  const top = Math.max(high / 0.85, ...drawn.flatMap((l) => l.points.map((p) => p.used)));
  const x = (day: number) => PAD.left + (Math.min(day, cycleDays) / cycleDays) * (W - PAD.left - PAD.right);
  const y = (used: number) => H - PAD.bottom - (Math.min(used, top) / top) * (H - PAD.top - PAD.bottom);
  const r = (n: number) => Math.round(n * 10) / 10;
  const selectedLine = drawn.find((line) => line.id === active?.id);
  const selected = active && selectedLine?.points[active.index];
  const billDate = drawn[0].points[0].date;
  const sameBillDate = drawn.every((line) => line.points[0].date === billDate);
  const label = drawn
    .map((l) => {
      const last = l.points.at(-1)!;
      return `${l.name}: ${Math.round(last.used / 100)} units by day ${last.day}${l.projected !== null ? `, on pace for about ${Math.round(l.projected / 100)}` : ""}`;
    })
    .join("; ");

  return (
    <section aria-labelledby="cycle-title" className="flex flex-col gap-2 rounded-2xl border bg-card p-4 md:px-5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
        <h2 id="cycle-title" className="text-sm font-semibold">
          This cycle
        </h2>
        {drawn.map((l) => (
          <span key={l.id} className="flex items-center gap-1.5 text-muted-foreground">
            <span aria-hidden className="h-[3px] w-3.5 rounded-full" style={{ background: l.stroke }} />
            {l.name} · {formatKwh(l.points.at(-1)!.used)} ·
            <time dateTime={l.points.at(-1)!.date}>{formatDate(l.points.at(-1)!.date)}</time>
          </span>
        ))}
        <span className="ml-auto font-mono text-[10px] tracking-[0.14em] text-label">KWH</span>
      </div>
      <p aria-live="polite" className="min-h-10 rounded-lg bg-background px-3 py-2 text-xs text-muted-foreground">
        {selected && selectedLine ? (
          <><strong className="text-foreground">{selectedLine.name} · {formatDate(selected.date)}</strong>
            {" · "}{formatKwh(selected.used)} used · dial {formatKwh(selected.reading)}</>
        ) : "Select a reading point to see its date and value."}
      </p>
      <div className="overflow-x-auto overscroll-x-contain" data-no-gesture>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[34rem]" role="group" aria-label={`Units used so far this cycle. ${label}.`}>
          <line x1={PAD.left} x2={W - PAD.right} y1={y(high)} y2={y(high)} stroke="var(--status-overdue)" strokeWidth={1} strokeDasharray="2 4" opacity={0.8} />
          <text x={W - PAD.right + 4} y={r(y(high) + 3)} fontSize={9} className="fill-status-overdue font-mono">
            {high / 100}
          </text>
          <line x1={PAD.left} x2={W - PAD.right} y1={y(low)} y2={y(low)} stroke="var(--status-soon-mark)" strokeWidth={1} strokeDasharray="2 4" opacity={0.8} />
          <text x={W - PAD.right + 4} y={r(y(low) + 3)} fontSize={9} className="fill-status-soon font-mono">
            {low / 100}
          </text>
          <line x1={PAD.left} x2={W - PAD.right} y1={y(0)} y2={y(0)} stroke="var(--border)" />

          {drawn.map((l) => {
            const pts = l.points.map((p) => `${r(x(p.day))},${r(y(p.used))}`).join(" ");
            const last = l.points.at(-1)!;
            return (
              <g key={l.id}>
                <polyline points={pts} fill="none" stroke={l.stroke} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
                {l.projected !== null && last.day < cycleDays ? (
                  <line
                    x1={r(x(last.day))}
                    y1={r(y(last.used))}
                    x2={r(x(cycleDays))}
                    y2={r(y(l.projected))}
                    stroke={l.stroke}
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    className="motion-safe:animate-[hub-flow_1.2s_linear_infinite]"
                  />
                ) : null}
                {l.points.map((p, i) => {
                  const isLast = i === l.points.length - 1;
                  const isActive = active?.id === l.id && active.index === i;
                  const cx = r(x(p.day));
                  const cy = r(y(p.used));
                  const select = () => setActive({ id: l.id, index: i });
                  const tip = `${l.name}, ${formatDate(p.date)}, ${formatKwh(p.used)} used, dial ${formatKwh(p.reading)}`;
                  return (
                    <g key={`${p.date}:${i}`}>
                      <circle cx={cx} cy={cy} r={isActive ? 8 : isLast ? 5.5 : 3.5} fill={l.stroke}
                        stroke={isActive ? "var(--foreground)" : "var(--card)"} strokeWidth={isActive || isLast ? 2.5 : 0} />
                      <circle cx={cx} cy={cy} r={16} fill="transparent" tabIndex={0} role="button"
                        aria-label={tip} aria-pressed={isActive}
                        className="cursor-pointer focus-visible:stroke-foreground"
                        onPointerEnter={select} onFocus={select} onClick={select}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            select();
                          }
                        }} />
                    </g>
                  );
                })}
              </g>
            );
          })}

          <text x={PAD.left} y={H - 6} fontSize={9} className="fill-label font-mono">
            {sameBillDate ? formatDate(billDate) : "BILL DATE"}
          </text>
          <text x={W - PAD.right} y={H - 6} fontSize={9} textAnchor="end" className="fill-label font-mono">
            DAY {cycleDays}
          </text>
        </svg>
      </div>
    </section>
  );
}
