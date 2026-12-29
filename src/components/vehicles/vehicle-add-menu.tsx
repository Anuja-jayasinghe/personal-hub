"use client";

import { FileText, Gauge, Wrench } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { SheetBody, SheetPanel } from "@/components/shared/sheet-button";
import { BOARD_BUTTON } from "@/components/vehicles/board-button";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetTrigger } from "@/components/ui/sheet";
import { OdometerForm } from "@/components/vehicles/odometer-form";
import { PaperPanel } from "@/components/vehicles/paper-sheet";
import { ServiceForm } from "@/components/vehicles/service-form";
import type { AddChoices } from "@/features/vehicles/add-menu";
import { addOdometerReading } from "@/features/vehicles/odometer-actions";
import { createService } from "@/features/vehicles/service-actions";
import type { OdometerPoint } from "@/features/vehicles/odometer";
import type { PaperContext } from "@/features/vehicles/paper-flow";
import type { OilRules } from "@/features/vehicles/service-logic";

type Choice = "paper" | "service" | "reading";

/** The choices in the board's order (C350). */
const OPTIONS: { key: Choice; title: string; hint: string; icon: ReactNode }[] = [
  { key: "service", title: "A service", hint: "Engine oil change, repairs", icon: <Wrench aria-hidden className="size-5" /> },
  { key: "reading", title: "An odometer reading", hint: "Today's km, with its date", icon: <Gauge aria-hidden className="size-5" /> },
  { key: "paper", title: "A paper", hint: "Licence, insurance, emission test, invoice", icon: <FileText aria-hidden className="size-5" /> },
];

/** The choices this person may use, one button each; picking one hands over to the parent, which opens its form. */
function ChoiceList({ choices, onPick }: { choices: AddChoices; onPick: (pick: Choice) => void }) {
  return (
    <ul className="flex flex-col gap-1">
      {OPTIONS.filter((o) => choices[o.key]).map((o) => (
        <li key={o.key}>
          <button
            type="button"
            onClick={() => onPick(o.key)}
            className="flex min-h-[3.875rem] w-full items-center gap-3.5 rounded-2xl px-3 py-2 text-left outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span aria-hidden className="flex w-6 shrink-0 justify-center">
              {o.icon}
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-sm font-semibold">{o.title}</span>
              <span className="text-[0.78125rem] leading-snug text-muted-foreground">{o.hint}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/**
 * The one Add button on a vehicle's page (V.1a, C147; the owner-approved design), next to Manage. "What
 * happened?": a paper, a service, or an odometer reading, each shown only if the signed-in person may do
 * it (`addChoices`, worked out on the server; this component only receives plain booleans). On a phone it is a
 * bottom sheet, on a wide screen a popover under the button. Picking a choice opens that form in the same sheet
 * every other add form uses. The button is not shown at all when there is nothing to add.
 */
export function VehicleAddMenu({
  vehicleId,
  vehicleName,
  paper,
  choices,
  serviceTypes,
  defaultDate,
  oil,
  points,
}: {
  vehicleId: string;
  vehicleName: string;
  /** What the one flow for papers needs (V.1b): the vehicle, what the person may do, and what to prefill. */
  paper: PaperContext;
  choices: AddChoices;
  serviceTypes: readonly string[];
  /** Today, "YYYY-MM-DD" in the app time zone. */
  defaultDate: string;
  oil: OilRules;
  /** Every dated km of the vehicle, for the odometer form. */
  points: readonly OdometerPoint[];
}) {
  // Two menus (a phone sheet and a desktop popover) sit in the page and CSS shows one; each has its own open state.
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [wideOpen, setWideOpen] = useState(false);
  const [form, setForm] = useState<Choice | null>(null);
  // The form grows out of the button that is on the screen (C436).
  const phoneButton = useRef<HTMLButtonElement>(null);
  const wideButton = useRef<HTMLButtonElement>(null);
  const pressed = useRef<HTMLElement>(null);

  const pick = (p: Choice) => {
    pressed.current = phoneOpen ? phoneButton.current : wideButton.current;
    setPhoneOpen(false);
    setWideOpen(false);
    setForm(p);
  };
  const closeForm = () => setForm(null);
  const crumb = `/ ${vehicleName} / Add`;

  return (
    <>
      <div className="contents md:hidden">
        <Sheet open={phoneOpen} onOpenChange={setPhoneOpen}>
          <SheetTrigger ref={phoneButton} render={<Button type="button" className={BOARD_BUTTON} />}>
            + Add
          </SheetTrigger>
          <SheetBody title="What happened?" crumb={crumb} bare close={() => setPhoneOpen(false)}>
            <ChoiceList choices={choices} onPick={pick} />
          </SheetBody>
        </Sheet>
      </div>
      <div className="hidden md:contents">
        <Popover open={wideOpen} onOpenChange={setWideOpen}>
          <PopoverTrigger ref={wideButton} render={<Button type="button" className={BOARD_BUTTON} />}>
            + Add
          </PopoverTrigger>
          <PopoverContent align="end" aria-label="What happened?">
            <div className="flex flex-col gap-2 p-1">
              <p className="px-1 pt-1 font-display text-lg font-semibold">What happened?</p>
              <ChoiceList choices={choices} onPick={pick} />
            </div>
          </PopoverContent>
        </Popover>
      </div>

      {choices.paper ? <PaperPanel growFrom={pressed} ctx={paper} open={form === "paper"} onOpenChange={(o) => (o ? setForm("paper") : closeForm())} /> : null}
      {choices.service ? (
        <SheetPanel growFrom={pressed} open={form === "service"} onOpenChange={(o) => (o ? setForm("service") : closeForm())} title="Add a service" crumb={`/ ${vehicleName} / New service`} bare>
          {(close) => (
            <ServiceForm action={createService} serviceTypes={serviceTypes} vehicleId={vehicleId} defaultDate={defaultDate} oil={oil} canAttach={paper.can.files} onDone={close} />
          )}
        </SheetPanel>
      ) : null}
      {choices.reading ? (
        <SheetPanel
          growFrom={pressed}
          open={form === "reading"}
          onOpenChange={(o) => (o ? setForm("reading") : closeForm())}
          title="Odometer reading"
          crumb={`/ ${vehicleName} / Odometer`}
          bare
        >
          {(close) => <OdometerForm action={addOdometerReading} vehicleId={vehicleId} points={points} today={defaultDate} onDone={close} />}
        </SheetPanel>
      ) : null}
    </>
  );
}
