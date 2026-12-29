"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { BILL_ROW, CHART_HEAD, CYCLE_CARD, GRID, meterPlace, meterRow, MONTHS_CARD, PLOT, PLOT_AREA, READING_NAMES, READING_ROW, readingColumns, readingsCard, TOP } from "@/components/electricity/history-shape";
import { MeterPairShape } from "@/components/electricity/meter-pair";
import { MeterShape } from "@/components/electricity/meter-shape";
import { READ_HEADER, READ_PAGE } from "@/components/electricity/read-button";
import { Shapes } from "@/components/shared/arrival";
import { Slot } from "@/components/shared/slot";
import { Button } from "@/components/ui/button";

/** "Read the meters" as it will stand there; it works once the page has come. */
export function ReadShape({ place }: { place: "header" | "page" }) {
  return (
    <Button type="button" variant={place === "header" ? "default" : "secondary"} size="lg" tabIndex={-1} aria-hidden className={`pointer-events-none ${place === "header" ? READ_HEADER : READ_PAGE}`}>
      Read the meters
    </Button>
  );
}

/** The title between its two arrows; there is nothing newer than now. */
function Head({ children }: { children: ReactNode }) {
  const arrow = "-my-2 flex h-8 w-7 shrink-0 items-center justify-center text-muted-foreground";
  return (
    <span className="-ml-[0.4375rem] flex items-center gap-0.5 self-start text-sm font-semibold whitespace-nowrap">
      <span aria-hidden className={arrow}><ChevronLeft className="size-4" strokeWidth={2.4} /></span>
      {children}
      <span aria-hidden className={`${arrow} opacity-25`}><ChevronRight className="size-4" strokeWidth={2.4} /></span>
    </span>
  );
}

const says = "flex min-w-0 items-baseline gap-x-3 text-xs md:gap-x-4";
const figure = "inline-block font-mono text-[0.8125rem]";
const COLUMNS = readingColumns(2);
const ROWS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/**
 * Electricity while it is read (board Sk, C349, C468): the household's two meters, the cards, their headings and arrows
 * stand in the places they keep, and only what was read is a grey bar.
 */
export function ElectricityLoading({ read }: { /** "Read the meters" under the meters, on a phone. */ read: ReactNode }) {
  return (
    <Shapes label="Loading Electricity" told={false} className={GRID}>
      <div className={TOP}>
        <MeterPairShape className={meterRow(true)}>
          {[0, 1].map((i) => (
            <div key={i} className={meterPlace(true)}><MeterShape large /></div>
          ))}
        </MeterPairShape>
        {read}
      </div>

      <div className={CYCLE_CARD}>
        <div className={CHART_HEAD}>
          <Head><span className="min-w-[7.125rem] text-center"><Slot w={6} /></span></Head>
          <p className={says}><Slot w={3} /><Slot w={7} className={figure} /><Slot w={7} className={figure} /></p>
        </div>
        <div className={`relative ${PLOT}`}><div className={PLOT_AREA} /></div>
      </div>

      <div className={MONTHS_CARD}>
        <div className={`${CHART_HEAD} px-1`}>
          <Head><span className="min-w-20 text-center">Bill months</span></Head>
          <p className={says}><Slot w={4.5} /><Slot w={6} className={figure} /><Slot w={6} className={figure} /></p>
        </div>
        <div className={PLOT} />
      </div>

      <div className={readingsCard(true)}>
        <Head><span className="min-w-[6.75rem] text-center">Readings · <Slot w={1.6} /></span></Head>
        <div className={READING_NAMES} style={COLUMNS}>
          <span />
          {[0, 1].map((i) => <span key={i} className="pr-[2.625rem] text-right"><Slot w={3.5} /></span>)}
        </div>
        <div className={BILL_ROW} style={COLUMNS}>
          <span className="text-sm leading-[1.1]"><Slot w={2.6} /><span className="block text-[0.6875rem]">BILL</span></span>
          {[0, 1].map((i) => <span key={i} className="pr-[2.625rem] text-right text-[1.0625rem]"><Slot w={3.2} /></span>)}
        </div>
        <div className="xl:relative xl:min-h-12 xl:flex-1">
          <div className="xl:absolute xl:inset-0 xl:overflow-hidden">
            {ROWS.map((i) => (
              <div key={i} className={`border-t ${i > 3 ? "max-xl:hidden" : ""}`}>
                <div className={READING_ROW} style={COLUMNS}>
                  <span className="text-[0.8125rem]"><Slot w={2.8} /></span>
                  {[0, 1].map((k) => (
                    <span key={k} className="flex items-baseline justify-end gap-2 font-mono">
                      <span className="text-[0.9375rem]"><Slot w={3} /></span>
                      <span className="w-[2.125rem] shrink-0 text-right text-[0.6875rem]"><Slot w={1.4} /></span>
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Shapes>
  );
}
