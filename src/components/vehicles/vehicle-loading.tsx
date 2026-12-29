"use client";

import { ChevronRight } from "lucide-react";
import { usePathname } from "next/navigation";
import { lazy, Suspense, type ReactNode } from "react";
import { Shapes } from "@/components/shared/arrival";
import { Slot } from "@/components/shared/slot";
import { Button } from "@/components/ui/button";
import type { PageOutline } from "@/features/vehicles/page-outline";
import { BOARD_BUTTON, BOARD_BUTTON_GREY } from "./board-button";
import { HeroStage } from "./hero-photo";
import {
  CHART,
  CHART_KEY,
  glanceCard,
  glanceGrid,
  heroPicture,
  heroSection,
  heroWords,
  HISTORY,
  HISTORY_HEAD,
  ODOMETER_TILE,
  PAGE_ZOOM,
  SECOND_TILES,
  SERVICE_ROW,
  SERVICES_HEAD,
  SERVICES_TILE,
  TILES,
  WHEEL,
  WHEELS,
} from "./hero-shape";
import { HeroWords } from "./hero-words";
import { keptPhoto, noteOn, type VehicleNote } from "./photo-memory";
import { VehicleDetailsCard, VehicleDetailsTile } from "./vehicle-details-card";
import { VehicleTabs } from "./vehicle-tabs";

const Drawing = lazy(() => import("./vehicle-drawing"));
const Checklist = lazy(() => import("./new-vehicle-checklist").then((m) => ({ default: m.NewVehicleChecklist })));

/** Before anything is known (a page opened by its address): the usual vehicle. */
const USUAL: PageOutline = { blank: false, cards: Array.from({ length: 4 }, () => ({ lines: 1, ring: true })), services: 3, moreServices: false, points: 2, reading: true };
const UNKNOWN_FACTS = ["Type", "Registration", "Make", "Model", "Year", "Fuel"].map((term): [string, undefined] => [term, undefined]);

/** A button as it will stand there; it works once the page has come. */
const Still = ({ grey = false, children }: { grey?: boolean; children: string }) => (
  <Button type="button" variant={grey ? "outline" : "default"} tabIndex={-1} aria-hidden className={`pointer-events-none ${grey ? BOARD_BUTTON_GREY : BOARD_BUTTON}`}>
    {children}
  </Button>
);

const mono = "font-mono text-xs text-muted-foreground";

function Cards({ cards }: Pick<PageOutline, "cards">) {
  return (
    <div className={glanceGrid(cards.length)}>
      {cards.map((card, i) => (
        <div key={i} className={glanceCard}>
          {card.ring ? (
            <svg viewBox="0 0 64 64" aria-hidden className="size-[4.5rem] shrink-0 xl:size-14">
              <circle cx={32} cy={32} r={27} fill="none" stroke="var(--raised)" strokeWidth={6} />
            </svg>
          ) : null}
          <span className="flex min-w-0 flex-col gap-1">
            <span className="text-base leading-tight font-semibold"><Slot w={6.5} /></span>
            {Array.from({ length: card.lines }, (_, line) => <span key={line} className={mono}><Slot w={line === 0 ? 5.5 : 7.5} /></span>)}
          </span>
        </div>
      ))}
    </div>
  );
}

function Odometer({ outline, canAdd }: { outline: PageOutline; canAdd: boolean }) {
  return (
    <section className={ODOMETER_TILE}>
      <div className="flex items-center gap-3 xl:h-9">
        <h2 className="text-base font-semibold">Odometer</h2>
        {canAdd ? <span className="ml-auto"><Still grey>+ km</Still></span> : null}
      </div>
      {outline.reading ? (
        <div className={WHEELS}>
          <span className="flex gap-1">
            {Array.from({ length: 6 }, (_, i) => <span key={i} className={`${WHEEL} ${i === 5 ? "bg-[#9aa6b8]" : "bg-raised"}`} />)}
          </span>
          <span className="font-mono text-xs text-label">km · <Slot w={3} /></span>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground"><Slot w={9} /></p>
      )}
      {outline.points > 1 ? (
        <div className={CHART}>
          <svg viewBox="0 0 400 96" aria-hidden className="w-full">
            <line x1={8} x2={392} y1={74} y2={74} stroke="var(--raised)" strokeWidth={1} />
          </svg>
          <div className={CHART_KEY}><Slot w={5} /><Slot w={5} /></div>
        </div>
      ) : null}
      {outline.points > 0 ? (
        <div className={HISTORY}>
          <div className={HISTORY_HEAD}>
            <ChevronRight aria-hidden className="size-4 text-label" />
            <span>History <Slot w={1.25} /></span>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function Services({ outline, canAdd }: { outline: PageOutline; canAdd: boolean }) {
  if (outline.services === 0) {
    return (
      <section className={`${SERVICES_TILE} pb-5`}>
        <h2 className="text-base font-semibold xl:flex xl:min-h-9 xl:items-center">Services</h2>
        <div className="flex flex-1 flex-col items-center justify-center gap-4 py-6 xl:py-2">
          <p className="text-sm text-muted-foreground">No services yet</p>
          {canAdd ? <Still grey>+ Add a service</Still> : null}
        </div>
      </section>
    );
  }
  return (
    <section className={`${SERVICES_TILE} pb-2`}>
      <div className={SERVICES_HEAD}>
        <h2 className="text-base font-semibold">Services</h2>
        {outline.moreServices ? <span className="-my-3 flex min-h-11 items-center px-1 text-xs"><Slot w={6} /></span> : null}
      </div>
      <ul className="flex flex-col">
        {Array.from({ length: outline.services }, (_, i) => (
          <li key={i} className="border-t">
            <div className={SERVICE_ROW}>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-sm font-semibold"><Slot w={6} /></span>
                <span className={mono}><Slot w={11} /></span>
              </span>
              <span className="shrink-0 font-mono text-[0.8125rem]"><Slot end w={3} /></span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Screen({ bar, path = "", note }: { bar: ReactNode; path?: string; note?: VehicleNote }) {
  const outline = note?.outline ?? USUAL;
  const has = note?.has ?? { documents: true, manage: false, add: false, km: false };
  const hasPhoto = note?.photo !== null;
  const facts = note?.facts ?? UNKNOWN_FACTS;
  const setup = note?.setup ? (
    // Its buttons work once the page has come. "contents" keeps the page's own gaps.
    <div inert className="contents">
      <Suspense><Checklist checklist={note.setup.checklist} ctx={note.setup.ctx} note={outline.blank ? note.footnote : null} readOnly={note.setup.sample} /></Suspense>
    </div>
  ) : null;
  return (
    <Shapes label="Loading vehicle" told={note !== undefined} className="flex w-full flex-col gap-4">
      {bar}
      <div className={`flex flex-col gap-4 ${PAGE_ZOOM}`}>
        <div className={heroSection(hasPhoto)}>
          <div className={heroPicture(hasPhoto)}>
            {hasPhoto ? (
              <HeroStage kept={keptPhoto(note?.photo)} />
            ) : note ? (
              // The same drawing the page brings, on the same ground.
              <div className="absolute inset-0 size-full overflow-hidden bg-[#050505]">
                <Suspense><Drawing vehicle={note.drawn} renderClassName="max-w-[47.5rem]" /></Suspense>
              </div>
            ) : null}
          </div>
          <div className={heroWords(hasPhoto)}>
            <HeroWords
              words={note?.words}
              tabs={
                note ? (
                  has.documents ? <VehicleTabs tabs={[{ key: "overview", label: "Overview", href: path, on: true }, { key: "documents", label: "Documents", href: `${path}?tab=documents`, on: false }]} /> : null
                ) : (
                  <span className="block h-[3.375rem] w-full md:w-64"><Slot w={64} inset="0px" round="0.9375rem" className="block h-full" /></span>
                )
              }
            />
          </div>
        </div>
        <div className="flex flex-col gap-3 md:gap-4">
          {outline.blank ? (
            <>
              {setup ?? <p className="px-1 text-sm text-muted-foreground">Nothing recorded yet.{note?.footnote ? ` ${note.footnote}` : ""}</p>}
              <VehicleDetailsCard facts={facts} />
            </>
          ) : (
            <>
              <Cards cards={outline.cards} />
              {setup}
              <div className={TILES}>
                <div className="min-w-0"><Odometer outline={outline} canAdd={has.km} /></div>
                <div className={SECOND_TILES}>
                  <Services outline={outline} canAdd={has.km} />
                  <VehicleDetailsTile facts={facts} />
                  <VehicleDetailsCard facts={facts} className="lg:hidden" />
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </Shapes>
  );
}

function FromTheList({ bar }: { bar: ReactNode }) {
  const path = usePathname();
  return <Screen bar={bar} path={path} note={noteOn(path)} />;
}

/**
 * A vehicle's page while it loads (C439, C444): its frames and headings, and everything the list already knew
 * (photo or drawing, name, plate, tabs, details), stand there from the first moment. Only what must still come
 * is a shape, in the size and place of its words.
 */
export function VehicleLoading({ bar }: { /** The row above it, from the server. */ bar: ReactNode }) {
  return (
    <Suspense fallback={<Screen bar={bar} />}>
      <FromTheList bar={bar} />
    </Suspense>
  );
}

function Buttons() {
  const has = noteOn(usePathname())?.has;
  return (
    <>
      {has?.manage ? <Still grey>Manage</Still> : null}
      {has?.add ? <Still>+ Add</Still> : null}
    </>
  );
}

/** The page's own buttons, as they will stand in that row. */
export function VehicleLoadingButtons() {
  return (
    <Suspense>
      <Buttons />
    </Suspense>
  );
}
