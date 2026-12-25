import Link from "next/link";
import { DrawnMeter } from "@/components/electricity/drawn-meter";
import { CycleCard } from "@/components/home/cycle-card";
import { NextUp } from "@/components/home/next-up";
import { Tiles } from "@/components/home/tiles";
import { Welcome } from "@/components/home/welcome";
import { HeaderAccount } from "@/components/shell/page-header";
import { dayStamp, greetingFor } from "@/features/home/home";
import type { HomeData } from "@/features/home/load";
import "./home.css";

/** The meters, live one first: side by side on a computer, swiped on a phone with the next one peeking. Each opens Electricity. */
function Meters({ h }: { h: HomeData }) {
  const { limits, data, live } = h.snap;
  const many = h.meters.length > 1;
  return (
    <section aria-label="The meters" data-no-gesture className={`-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 [scrollbar-width:none] md:mx-0 md:grid md:overflow-visible md:px-0 ${many ? "md:grid-cols-2 md:gap-5" : ""}`}>
      {h.meters.map((m) => {
        const limit = limits.meters.find((l) => l.id === m.id);
        return (
          <Link key={m.id} href="/electricity" className={`shrink-0 snap-start rounded-3xl outline-none focus-visible:ring-2 focus-visible:ring-ring md:w-auto ${many ? "w-[84%]" : "w-full"}`}>
            <DrawnMeter
              name={m.name}
              used={limit?.known ? limit.used : null}
              left={limit?.known ? limit.left : null}
              reading={data.get(m.id)!.readingRows[0]?.value ?? null}
              live={live ? live.meterId === m.id : null}
              nearUnits={h.nearUnits}
              beside={h.meters.filter((o) => o.id !== m.id).map((o) => o.name)}
            />
          </Link>
        );
      })}
    </section>
  );
}

/** More rows than fit beside the meters on a computer. */
const LONG = 5;

function Checked({ check }: { check: HomeData["check"] }) {
  return (
    <Link href="/electricity" className="flex min-h-12 items-center justify-between gap-3 rounded-2xl border bg-card px-4 outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <span className="text-[0.8125rem]">{check.words}</span>
      <span aria-hidden className="flex gap-1.5">
        {Array.from({ length: check.of }, (_, i) => (
          <span key={i} className={`home-dot size-3.5 rounded-full border ${i < check.filled ? "border-foreground bg-foreground" : "border-quiet"}`} style={{ animationDelay: `${i * 60}ms` }} />
        ))}
      </span>
    </Link>
  );
}

/**
 * Home (boards H, C201 to C207, C392): the meters, what is next, and on a phone a tile per section. With no
 * section beyond electricity, the last check and this cycle fill the page. Pure markup: `loadHome()` read it all.
 */
export function HomeView({ data: h }: { data: HomeData }) {
  const metered = h.meters.length > 0;
  const chart = metered ? (
    <CycleCard period={h.period} meters={h.meters} low={h.snap.units.low * 100} high={h.snap.units.high * 100} cycleDays={h.cycleDays} today={h.today} className={h.hasSections ? "hidden md:block" : ""} />
  ) : null;

  const long = metered && h.hasSections && h.rows.length > LONG;

  return (
    <div className="flex w-full flex-col gap-4 md:gap-5">
      <header className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-xs font-medium tracking-[0.08em] text-muted-foreground uppercase">{dayStamp(h.today)}</p>
          <h1 className="text-2xl font-semibold">{h.settingUp ? "Welcome" : `Good ${greetingFor(h.hour).toLowerCase()}`}</h1>
        </div>
        <HeaderAccount />
      </header>

      {h.failedSources.length > 0 ? (
        <p role="alert" className="text-sm text-destructive">
          Couldn&apos;t load reminders from: {h.failedSources.join(", ")}.
        </p>
      ) : null}

      {h.settingUp ? (
        <Welcome steps={h.steps} />
      ) : (
        <>
          {/* A long list runs down beside the chart rather than leaving a hole under the meters. */}
          <div className={`grid min-w-0 gap-4 md:gap-5 ${h.hasSections && metered ? "lg:grid-cols-[minmax(0,2.6fr)_minmax(17rem,1fr)] lg:items-start" : ""} ${long ? "lg:grid-rows-[auto_1fr]" : ""}`}>
            {metered ? <Meters h={h} /> : null}
            {h.hasSections ? (
              <div className={long ? "min-w-0 lg:row-span-2" : "min-w-0"}>
                <NextUp rows={h.rows} today={h.today} canSeeAll={h.canSeeReminders} />
              </div>
            ) : null}
            {long ? chart : null}
          </div>
          {!h.hasSections && metered ? <Checked check={h.check} /> : null}
          <Tiles tiles={h.tiles} />
          {long ? null : chart}
        </>
      )}
    </div>
  );
}
