import Link from "next/link";
import type { CSSProperties } from "react";
import { DrawnMeter } from "@/components/electricity/drawn-meter";
import { MeterPair } from "@/components/electricity/meter-pair";
import { Cable } from "@/components/home/cable";
import { CycleCard } from "@/components/home/cycle-card";
import { drawThing, TONE, type ItemDrawing, type Usage } from "@/components/home/disc-art";
import { NextUp } from "@/components/home/next-up";
import { Tiles } from "@/components/home/tiles";
import { Turntable, type TurnThing } from "@/components/home/turntable";
import { Welcome } from "@/components/home/welcome";
import { HeaderAccount } from "@/components/shell/page-header";
import { ART, DEFS } from "@/components/warranties/item-art";
import { meterStage, type MeterStage } from "@/features/electricity/wheels";
import { discWords } from "@/features/home/disc";
import { dayStamp, greetingFor } from "@/features/home/home";
import type { HomeData } from "@/features/home/load";
import type { Kind } from "@/features/warranties/kinds";
import { dayMonthIn } from "@/lib/dates";
import "./home.css";

/** A meter's colour by how close it is to its limit, as on the meter itself. */
const HEAT: Record<MeterStage, string> = { cool: "var(--foreground)", near: "var(--status-soon)", over: "var(--destructive)" };

/** The meters in their fixed order, opening on the live one on a phone; on a computer each hangs on its cable. Each opens Electricity. */
function Meters({ h }: { h: HomeData }) {
  const { limits, data, live } = h.snap;
  const many = h.meters.length > 1;
  return (
    <div className="home-top" style={{ "--meters": h.meters.length } as CSSProperties}>
      <MeterPair liveIndex={Math.max(0, h.meters.findIndex((m) => m.id === live?.meterId))} className="home-meters -mx-1 px-1 md:mx-0 md:px-0">
        {h.meters.map((m, i) => {
          const limit = limits.meters.find((l) => l.id === m.id);
          return (
            <Link key={m.id} href="/electricity" className={`relative shrink-0 snap-start rounded-3xl outline-none focus-visible:ring-2 focus-visible:ring-ring md:w-auto ${many ? "w-[84%]" : "w-full"}`}>
              <DrawnMeter
                large
                name={m.name}
                used={limit?.known ? limit.used : null}
                left={limit?.known ? limit.left : null}
                reading={data.get(m.id)!.readingRows[0]?.value ?? null}
                live={live ? live.meterId === m.id : null}
                nearUnits={h.nearUnits}
                beside={h.meters.filter((o) => o.id !== m.id).map((o) => o.name)}
              />
              <Cable place={i} colour={live?.meterId === m.id ? HEAT[meterStage(limit?.known ? limit.left : null, h.nearUnits)] : undefined} />
            </Link>
          );
        })}
      </MeterPair>
    </div>
  );
}

/** The gradients of the appliances' drawings under a name of Home's own: Warranties has its own set, and a page left behind stays in the document. */
const ITEM = "home-item-";
const own = (svg: string) => svg.replaceAll("url(#", `url(#${ITEM}`).replaceAll('id="', `id="${ITEM}`);
const itemDrawing = (kind: string): ItemDrawing => {
  const art = ART[kind as Kind];
  return { ...art, draw: own(art.draw), ground: own(art.ground) };
};

/** Everything on the disc, drawn here so that only the finished pictures reach the browser (C470). */
function turnThings(h: HomeData): TurnThing[] {
  const { limits, live } = h.snap;
  const solid = live?.meterId ?? h.meters[0]?.id;
  const meters: Usage["meters"] = h.meters.map((m) => {
    const limit = limits.meters.find((l) => l.id === m.id);
    const stage = meterStage(limit?.known ? limit.left : null, h.nearUnits);
    return { id: m.id, name: m.name, units: limit?.known ? Math.floor(limit.used / 100) : null, colour: live && live.meterId !== m.id && stage === "near" ? HEAT.cool : HEAT[stage], solid: m.id === solid };
  });
  const usage: Usage = { period: h.period, today: h.today, cycleDays: h.cycleDays, limits: [h.snap.units.low * 100, h.snap.units.high * 100], meters };
  const used = h.meters.map((m, i) => {
    const limit = limits.meters.find((l) => l.id === m.id);
    return { name: m.name, colour: meters[i].colour, words: limit?.known ? `${meters[i].units} of ${Math.round(limit.limit / 100)}` : "not counting yet" };
  });

  return h.disc.map((t) => {
    const words = discWords(t.daysUntil);
    const drawn = drawThing({ thing: t, id: `home-${t.key.replace(/[^A-Za-z0-9]/g, "-")}-`, words, usage, items: itemDrawing });
    const cycle = t.area === "usage";
    const line = cycle ? used.map((u) => `${u.name} ${u.words}`).join(" · ") : t.line;
    const sum = cycle ? (h.period.open ? `${dayMonthIn(h.period.open, h.today)} to today` : null) : t.sum;
    return {
      key: t.key,
      name: t.name,
      href: t.href,
      day: t.day,
      colour: TONE[t.tone],
      label: [t.name, line, sum].filter(Boolean).join(", "),
      line: cycle ? used.map((u, i) => <span key={u.name}>{i ? <span className="text-foreground"> · </span> : null}<span style={{ color: u.colour }}>{`${u.name} ${u.words}`}</span></span>) : line,
      sum,
      art: drawn.node,
      w: drawn.w,
      h: drawn.h,
      foot: drawn.foot,
      wide: drawn.wide,
      lift: drawn.lift ?? 1,
    };
  });
}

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
 * Home. On a phone (boards H, C201 to C207, C392): the meters, what is next and a tile per section; with no section
 * beyond electricity, the last check and this cycle fill the page. On a computer (C470): the two meters hang from the top
 * of the page and everything else stands on the turntable. Pure markup: `loadHome()` read it all.
 */
export function HomeView({ data: h }: { data: HomeData }) {
  const metered = h.meters.length > 0;
  return (
    <div className={`flex w-full flex-col gap-4 md:gap-3.5 ${h.settingUp ? "" : "home-stage"}`}>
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
          {metered ? <Meters h={h} /> : null}
          <div className="flex min-w-0 flex-col gap-4 md:hidden">
            {h.hasSections ? <NextUp rows={h.rows} today={h.today} canSeeAll={h.canSeeReminders} /> : metered ? <Checked check={h.check} /> : null}
            <Tiles tiles={h.tiles} />
            {metered && !h.hasSections ? <CycleCard period={h.period} meters={h.meters} low={h.snap.units.low * 100} high={h.snap.units.high * 100} cycleDays={h.cycleDays} today={h.today} /> : null}
          </div>
          {h.disc.some((t) => t.art.is === "item") ? <svg width="0" height="0" aria-hidden className="absolute max-md:hidden" dangerouslySetInnerHTML={{ __html: `<defs>${own(DEFS)}</defs>` }} /> : null}
          <Turntable things={turnThings(h)} className="max-md:hidden" />
        </>
      )}
    </div>
  );
}
