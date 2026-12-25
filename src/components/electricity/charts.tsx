"use client";

import { Fragment, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { labelled, landing, readDays, standings, type Standing } from "@/features/electricity/charts";
import type { LimitRules } from "@/features/electricity/limits";
import type { Period } from "@/features/electricity/periods";
import type { MeterStage } from "@/features/electricity/wheels";
import { daysBetween, dayMonth, dayMonthIn } from "@/lib/dates";

/** A meter in the charts: always in the same order, so it keeps its shade and line when the house changes meters. */
export type ChartMeter = { id: string; name: string; short: string };

const HEAT: Record<MeterStage, string> = { cool: "var(--foreground)", near: "var(--status-soon)", over: "var(--destructive)" };
/** In the bars, meters are told apart by shade; in the lines by dashes, where colour says how near the limit is (C358). */
const SHADES = ["var(--foreground)", "#6E6E6E", "#A8A8A8", "#3A3A3A"];
const INKS = ["#000", "var(--foreground)", "#000", "var(--foreground)"];
const OUTLINES = ["var(--foreground)", "#8A8A8A", "#A8A8A8", "#6E6E6E"];
const DASHES = [undefined, "2 5", "9 5", "9 5 2 5"];
const units = (hundredths: number) => Math.round(hundredths / 100);
const standingWords = (s: Standing) => (s.left < 0 ? `${units(-s.left)} over` : `${units(s.left)} left`);

/**
 * Beside each other on a wide screen, the two charts grow so the page ends level with the menu (C410). On a screen
 * too short for that the page scrolls and they keep a good height; a tall one lets them give a little to fit.
 */
const FILLS = "xl:h-auto xl:min-h-[17.5rem] xl:flex-1 xl:[@media(min-height:58rem)]:min-h-[14rem]";

/** The marks wait until the chart is on screen, then grow, once (C414): on a phone the charts start below the first view. */
function growWhenSeen(el: HTMLElement | null) {
  if (!el) return;
  const seen = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      el.setAttribute("data-seen", "");
      seen.disconnect();
    },
    { threshold: 0.35 },
  );
  seen.observe(el);
  return () => seen.disconnect();
}

type Said = { id: string; short: string; mark: ReactNode; used: number | null; note: string; heat: string };

/** The line at the top of a chart: the key to its marks and the figures of what is pointed at, or picked. */
function Says({ when, rows }: { when: string; rows: Said[] }) {
  return (
    <p className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1 md:gap-x-4 text-xs text-muted-foreground">
      <span className="font-mono">{when}</span>
      {rows.map((r) => (
        <span key={r.id} className="inline-flex items-baseline gap-1.5 whitespace-nowrap">
          <span aria-hidden className="self-center">
            {r.mark}
          </span>
          {r.short}
          <span className="font-mono text-[0.8125rem] font-semibold text-foreground">{r.used === null ? "–" : units(r.used)}</span>
          <span className="font-mono md:min-w-[3.25rem]" style={r.heat === HEAT.cool ? undefined : { color: r.heat }}>
            {r.note}
          </span>
        </span>
      ))}
    </p>
  );
}

const LineKey = ({ heat, dash }: { heat: string; dash?: string }) => (
  <svg width="1.25rem" height="0.375rem" viewBox="0 0 20 6" className="block">
    <path d="M1 3H19" stroke={heat} strokeWidth={2.2} strokeLinecap="round" strokeDasharray={dash} />
  </svg>
);

/**
 * Units used through the picked bill month (C413): a dot at every reading with its day under it, a line per meter with
 * its name and units at the end, the two limits, and where the live meter lands by the next bill. Point at a day, tap
 * it or use the arrow keys to read it. The lines stretch with the card; everything else is laid over them.
 */
export function CycleChart({ period, end, meters, liveId, rules, today, heading }: { period: Period; end: string | null; meters: ChartMeter[]; liveId: string | null; rules: LimitRules; today: string; heading: ReactNode }) {
  const [at, setAt] = useState<number | null>(null);
  const ids = meters.map((m) => m.id);
  const days = readDays(period.points, ids);
  const drawn = meters.map((m, i) => ({ ...m, dash: DASHES[i % DASHES.length], points: days.filter((d) => d.cells[m.id]) })).filter((m) => (period.points[m.id]?.length ?? 0) > 1);
  const now = days.at(-1);
  const top = <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between md:gap-4">{heading}</div>;
  if (!period.open || !end || !now || drawn.length === 0)
    return (
      <>
        {top}
        <p className={`flex h-48 items-center justify-center text-sm text-muted-foreground md:h-[15.625rem] ${FILLS}`}>Nothing to draw for this month yet.</p>
      </>
    );

  const open = period.open;
  const used = Object.fromEntries(drawn.map((m) => [m.id, now.cells[m.id].used]));
  const stand = standings(used, ids, rules);
  const heat = (id: string) => HEAT[stand[id].stage];
  const live = period.running ? drawn.find((m) => m.id === liveId) : undefined;
  const lands = live ? landing(days, live.id, end) : null;
  const landsStage = live && lands !== null ? standings({ ...used, [live.id]: lands }, ids, rules)[live.id].stage : "cool";

  // Per cent of the drawing. A pace far past the limits runs off the top instead of flattening everything else.
  const span = Math.max(1, daysBetween(open, end));
  const most = Math.max(rules.high, ...Object.values(used), Math.min(lands ?? 0, rules.high * 1.3)) * 1.08;
  const round = (n: number) => Math.round(n * 100) / 100;
  const x = (date: string) => round(1 + (daysBetween(open, date) / span) * 99);
  const y = (u: number) => round(98 - (u / most) * 96);
  const along = days.map((d) => x(d.date));
  const [narrow, wide] = [14.5, 9.5].map((gap) => labelled(along, gap, 100));

  const shown = at === null ? null : (days[Math.min(at, days.length - 1)] ?? null);
  const nearest = (e: MouseEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * 100;
    return along.reduce((best, v, i) => (Math.abs(v - px) < Math.abs(along[best] - px) ? i : best), 0);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const by = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
    if (!by) return;
    e.preventDefault();
    setAt((v) => (v === null ? days.length - 1 : Math.max(0, Math.min(days.length - 1, v + by))));
  };

  // The names at the line ends keep apart, and clear of the live meter's way on.
  const tags = drawn.map((m) => ({ ...m, y: y(used[m.id]) + (lands !== null && m.id === live?.id ? 7 : 0) })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < tags.length; i++) {
    const lack = 8.5 - (tags[i].y - tags[i - 1].y);
    if (lack > 0) {
      tags[i - 1].y -= lack / 2;
      tags[i].y += lack / 2;
    }
  }
  const label = drawn.map((m) => `${m.name} ${units(used[m.id])} units, ${standingWords(stand[m.id])}`).join("; ");
  const line = (m: (typeof drawn)[number]) => m.points.map((d) => `${x(d.date)},${y(d.cells[m.id].used)}`).join(" ");

  // What is pointed at (C415): a ring on each line and one bubble for both meters, above the higher ring, or beside it
  // where there is no room above.
  const said = shown
    ? drawn.flatMap((m) => {
        const cell = shown.cells[m.id];
        if (!cell) return [];
        return [{ ...m, y: y(cell.used), used: units(cell.used), note: shown.date === open ? "bill" : cell.added === null ? "not read" : `+${units(cell.added)}` }];
      })
    : [];
  const px = shown ? x(shown.date) : 0;
  const py = Math.min(100, ...said.map((m) => m.y));
  const beside = py < 34;
  const bubble = beside
    ? { left: `${px}%`, top: `${py}%`, translate: px > 50 ? "calc(-100% - 0.875rem) -0.75rem" : "0.875rem -0.75rem" }
    : { left: `${px}%`, top: `${py}%`, translate: `${px < 18 ? "-0.5rem" : px > 82 ? "calc(-100% + 0.5rem)" : "-50%"} calc(-100% - 0.875rem)` };

  return (
    <>
      <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between md:gap-4">
        {heading}
        <Says
          when={period.running ? "Now" : "Final"}
          rows={drawn.map((m) => ({ id: m.id, short: m.short, mark: <LineKey heat={heat(m.id)} dash={m.dash} />, used: used[m.id], note: standingWords(stand[m.id]), heat: heat(m.id) }))}
        />
      </div>
      <div
        ref={growWhenSeen}
        role="group"
        tabIndex={0}
        aria-label={`Units used since ${dayMonthIn(open, today)}. ${label}.${lands === null ? "" : ` ${live!.name} lands at about ${units(lands)} on ${dayMonthIn(end, today)}.`} Left and right arrows go through the readings.`}
        className={`relative h-48 cursor-crosshair rounded-md outline-none focus-visible:ring-1 focus-visible:ring-foreground/40 md:h-[15.625rem] ${FILLS}`}
        onKeyDown={onKeyDown}
        onBlur={() => setAt(null)}
      >
        <div
          className="absolute top-0 right-[3.625rem] bottom-6 left-0 border-b border-foreground/12 md:right-[5.25rem]"
          onPointerMove={(e) => e.pointerType === "mouse" && setAt(nearest(e))}
          onPointerLeave={(e) => e.pointerType === "mouse" && setAt(null)}
          onClick={(e) => {
            const i = nearest(e);
            // With a finger, a second tap on the same day puts it away; the mouse is already there.
            const touch = (e.nativeEvent as PointerEvent).pointerType !== "mouse";
            setAt((v) => (touch && v === i ? null : i));
          }}
        >
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full overflow-visible">
            {[rules.low, rules.high].map((limit) => (
              <line key={limit} x1={0} x2={100} y1={y(limit)} y2={y(limit)} stroke="var(--input)" strokeDasharray="3 5" vectorEffect="non-scaling-stroke" />
            ))}
          </svg>
          {[rules.low, rules.high].map((limit) => (
            <span key={limit} aria-hidden className="absolute left-0 -translate-y-full pb-0.5 font-mono text-[0.625rem] leading-none text-muted-foreground md:text-[0.6875rem]" style={{ top: `${y(limit)}%` }}>
              limit {units(limit)}
              {limit === rules.high && meters.length > 1 ? ", one meter only" : ""}
            </span>
          ))}
          {shown ? <span aria-hidden className="hub-glide absolute inset-y-0 border-l border-dashed border-foreground/45" style={{ left: `${x(shown.date)}%` }} /> : null}
          {/* Everything that was read, and what comes of it, is uncovered from the first day on. */}
          <div className="hub-line-in pointer-events-none absolute inset-0">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full overflow-visible">
              {live && lands !== null ? (
                <line
                  x1={x(now.date)}
                  y1={y(used[live.id])}
                  x2={lands > most ? round(x(now.date) + ((100 - x(now.date)) * (most - used[live.id])) / (lands - used[live.id])) : 100}
                  y2={y(Math.min(lands, most))}
                  stroke={heat(live.id)}
                  strokeWidth={1.4}
                  strokeDasharray="6 5"
                  opacity={0.55}
                  vectorEffect="non-scaling-stroke"
                />
              ) : null}
              {[...drawn].reverse().map((m) => (
                <polyline key={m.id} points={line(m)} fill="none" stroke={heat(m.id)} strokeWidth={2.2} strokeDasharray={m.dash} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              ))}
            </svg>
            {drawn.flatMap((m) =>
              m.points.map((d, i) => {
                const big = i === m.points.length - 1;
                return d.date === open || d.cells[m.id].added === null ? null : (
                  <span
                    key={`${m.id}:${d.date}`}
                    aria-hidden
                    className={`absolute -translate-1/2 rounded-full ring-2 ring-card ${big ? "size-[0.5625rem]" : "size-1.5"}`}
                    style={{ left: `${x(d.date)}%`, top: `${y(d.cells[m.id].used)}%`, background: heat(m.id) }}
                  />
                );
              }),
            )}
            {tags.map((m) => (
              <span key={m.id} aria-hidden className="absolute -translate-y-1/2 pl-2.5 text-[0.6875rem] leading-none whitespace-nowrap text-muted-foreground md:text-xs" style={{ left: `${x(now.date)}%`, top: `${m.y}%` }}>
                {/* On the card's own black, so a limit's line does not run through the words. */}
                <span className="rounded-sm bg-card py-0.5">
                  {m.short}{" "}
                  <span className="font-semibold" style={{ color: heat(m.id) }}>
                    {units(used[m.id])}
                  </span>
                </span>
              </span>
            ))}
            {live && lands !== null ? (
              <>
                {lands <= most ? <span aria-hidden className="absolute left-full size-[0.4375rem] -translate-1/2 rounded-full border-[1.4px] bg-card" style={{ top: `${y(lands)}%`, borderColor: heat(live.id) }} /> : null}
                <span aria-hidden className="absolute left-full -translate-y-1/2 pl-2 font-mono text-[0.6875rem] leading-none whitespace-nowrap text-muted-foreground" style={{ top: `${y(Math.min(lands, most))}%`, ...(landsStage === "cool" ? {} : { color: HEAT[landsStage] }) }}>
                  <span className="max-md:hidden">about </span>
                  <span className="md:hidden">~</span>
                  {units(lands)}
                </span>
              </>
            ) : null}
          </div>
          {said.map((m) => (
            <span key={m.id} aria-hidden className="hub-glide pointer-events-none absolute size-[0.6875rem] -translate-1/2 rounded-full border-[2.5px] bg-card" style={{ left: `${px}%`, top: `${m.y}%`, borderColor: heat(m.id) }} />
          ))}
          {said.length > 0 ? (
            <span aria-hidden className="hub-glide pointer-events-none absolute z-10 grid grid-cols-[auto_auto_auto] items-baseline gap-x-2 gap-y-1.5 rounded-lg border border-input bg-popover px-2.5 py-2 text-xs leading-none whitespace-nowrap text-muted-foreground shadow-lg shadow-black/50" style={bubble}>
              {said.map((m) => (
                <Fragment key={m.id}>
                  <span>{m.short}</span>
                  <span className="text-right font-mono font-semibold text-foreground">{m.used}</span>
                  <span className="font-mono">{m.note}</span>
                </Fragment>
              ))}
            </span>
          ) : null}
          <span aria-live="polite" className="sr-only">
            {shown ? `${dayMonthIn(shown.date, today)}: ${said.map((m) => `${m.name} ${m.used} units, ${m.note}`).join("; ")}` : ""}
          </span>
          {days.map((d, i) => (
            <span key={d.date} aria-hidden className="absolute top-full" style={{ left: `${along[i]}%` }}>
              <span className="absolute h-1 w-px -translate-x-1/2 bg-muted-foreground/70" />
              <span className={`absolute top-2 font-mono text-[0.625rem] leading-none whitespace-nowrap md:text-[0.6875rem] ${i === 0 ? "" : "-translate-x-1/2"} ${d === shown ? "font-semibold text-foreground" : `text-muted-foreground ${shown ? "hidden" : `${narrow[i] ? "" : "max-md:hidden"} ${wide[i] ? "" : "md:hidden"}`}`}`}>
                {dayMonthIn(d.date, today)}
              </span>
            </span>
          ))}
          {period.running && now.date !== end && !shown ? (
            <span aria-hidden className="absolute top-full left-full -translate-x-1/2 pt-2 font-mono text-[0.625rem] leading-none whitespace-nowrap text-muted-foreground/75 md:text-[0.6875rem]">{dayMonth(end)}</span>
          ) : null}
        </div>
      </div>
    </>
  );
}

/** One meter's bar: how far it got towards its own limit, with what went past it in red. Everything is per cent of `most`. */
function Bar({ stand, most, index, running, delay }: { stand: Standing | undefined; most: number; index: number; running: boolean; delay: number }) {
  if (!stand)
    return (
      <span className="relative h-full w-[1.3125rem] md:w-8">
        <span className="absolute inset-x-0 bottom-0.5 text-center">–</span>
      </span>
    );
  const pct = (u: number) => (u / most) * 100;
  const { used, limit, stage } = stand;
  const fill = pct(Math.min(used, limit));
  const over = used > limit;
  const inside = fill > 16;
  const k = index % SHADES.length;
  return (
    <span className="relative h-full w-[1.3125rem] md:w-8">
      <span className="absolute inset-x-0 bottom-0 rounded-t-[0.25rem] bg-foreground/6" style={{ height: `${pct(limit)}%` }} />
      <span className="hub-bar-in absolute inset-0" style={{ animationDelay: `${delay}ms` }}>
        <span
          className={`absolute inset-x-0 bottom-0 ${over ? "" : "rounded-t-[0.25rem]"} ${running ? "border-[1.5px] border-b-0 border-dashed" : ""}`}
          style={{ height: `${fill}%`, ...(running ? { borderColor: OUTLINES[k] } : { background: SHADES[k] }) }}
        />
        {over ? <span className="absolute inset-x-0 mb-0.5 min-h-1 rounded-[0.125rem] bg-destructive" style={{ bottom: `${fill}%`, height: `${pct(used - limit)}%` }} /> : null}
        {stage === "near" ? <span className="absolute inset-x-0 h-1 translate-y-full rounded-t-[0.25rem] bg-status-soon" style={{ bottom: `${fill}%` }} /> : null}
      </span>
      <span className="absolute -inset-x-px h-[1.5px] bg-muted-foreground" style={{ bottom: `${pct(limit)}%` }} />
      <span
        className={`hub-figure-in absolute inset-x-0 text-center text-[0.625rem] leading-none font-semibold md:text-xs ${inside ? "translate-y-full pt-2" : "pb-1.5"}`}
        style={{ animationDelay: `${delay + 450}ms`, bottom: `${fill}%`, color: inside && !running ? INKS[k] : "var(--foreground)" }}
      >
        {units(used)}
      </span>
      {over ? (
        <span className="hub-figure-in absolute inset-x-0 pb-2 text-center text-[0.625rem] leading-none font-semibold text-destructive md:text-xs" style={{ animationDelay: `${delay + 550}ms`, bottom: `${pct(used)}%` }}>
          +{units(used - limit)}
        </span>
      ) : null}
    </span>
  );
}

/** The bill months side by side (C413): each meter's units in its bar, against its own limit that month. */
export function MonthBars({ periods, from, pick, onPick, meters, rules, monthName, heading }: { periods: Period[]; from: number; pick: number; onPick: (index: number) => void; meters: ChartMeter[]; rules: LimitRules; monthName: (month: string) => string; heading: ReactNode }) {
  const [over, setOver] = useState<number | null>(null);
  const ids = meters.map((m) => m.id);
  const shown = periods.slice(from, from + 7);
  const most = Math.max(rules.high, 1, ...shown.flatMap((p) => ids.map((id) => p.used[id] ?? 0)));
  const told = periods[over ?? pick] ?? periods[pick];
  const toldStand = standings(told.used, ids, rules);
  const names = "h-4 pt-1 text-[0.625rem] leading-none max-md:hidden";

  return (
    <>
      <div className="flex flex-col gap-2.5 px-1 md:flex-row md:items-center md:justify-between md:gap-4">
        {heading}
        <Says
          when={`${monthName(told.month)}${told.running ? " so far" : ""}`}
          rows={meters.map((m, i) => {
            const s = toldStand[m.id];
            return { id: m.id, short: m.short, mark: <span className="block size-[0.5625rem] rounded-[0.15625rem]" style={{ background: SHADES[i % SHADES.length] }} />, used: s?.used ?? null, note: s ? standingWords(s) : "", heat: s ? HEAT[s.stage] : HEAT.cool };
          })}
        />
      </div>
      <div ref={growWhenSeen} className={`flex h-48 items-stretch gap-0.5 md:h-[15.625rem] ${FILLS}`}>
        {shown.map((p, i) => {
          const stand = standings(p.used, ids, rules);
          const index = from + i;
          return (
            <button
              key={`${p.month}:${index}`}
              type="button"
              aria-label={`${monthName(p.month)} ${p.month.slice(0, 4)} bill: ${meters.map((m) => (stand[m.id] ? `${m.name} ${units(stand[m.id].used)} units, ${standingWords(stand[m.id])}` : `${m.name} not known`)).join("; ")}`}
              aria-pressed={index === pick}
              onClick={() => onPick(index)}
              onPointerEnter={(e) => e.pointerType === "mouse" && setOver(index)}
              onPointerLeave={() => setOver(null)}
              className="group flex min-w-0 flex-1 flex-col items-center rounded-xl pt-5 pb-1.5 font-mono text-[0.6875rem] text-muted-foreground transition-colors outline-none hover:bg-foreground/4 focus-visible:ring-1 focus-visible:ring-foreground/50 focus-visible:ring-inset aria-pressed:bg-secondary aria-pressed:text-foreground"
            >
              <span aria-hidden className="relative w-full flex-1 opacity-75 transition-opacity duration-200 group-hover:opacity-100 group-aria-pressed:opacity-100">
                <span className="absolute inset-0 flex items-end justify-center gap-[0.1875rem] md:gap-1.5">
                  {meters.map((m, k) => (
                    <Bar key={m.id} stand={stand[m.id]} most={most} index={k} running={p.running} delay={i * 70 + k * 35} />
                  ))}
                </span>
              </span>
              <span aria-hidden className={`flex justify-center font-sans md:gap-1.5 ${names}`}>
                {meters.map((m) => (
                  <span key={m.id} className="w-8 overflow-visible text-center whitespace-nowrap text-muted-foreground">
                    {m.short}
                  </span>
                ))}
              </span>
              <span className="pt-1.5 leading-none">{monthName(p.month)}</span>
            </button>
          );
        })}
        {/* The two limits, level with the marks. */}
        <span aria-hidden className="flex w-6 shrink-0 flex-col pt-5 pb-1.5 text-right font-mono text-[0.6875rem] text-muted-foreground">
          <span className="relative flex-1">
            {[rules.low, rules.high].map((limit) => (
              <span key={limit} className="absolute right-0 translate-y-1/2 leading-none" style={{ bottom: `${(limit / most) * 100}%` }}>
                {units(limit)}
              </span>
            ))}
          </span>
          <span className={names} />
          <span className="invisible pt-1.5 leading-none">0</span>
        </span>
      </div>
    </>
  );
}
