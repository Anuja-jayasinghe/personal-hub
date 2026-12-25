import type { ReactNode } from "react";
import { Slot } from "@/components/shared/slot";
import { GovPlate } from "./gov-plate";

/** The words at the top of a vehicle's page. The loading screen draws them too: from the list, or as shapes when `words` is missing (C444). */
export type HeroText = { name: string; plate: string | null; eyebrow: string; subtitle: string };

export function HeroWords({ words, tabs }: { words?: HeroText; tabs: ReactNode }) {
  const line = "mt-1 font-mono text-[0.6875rem] text-muted-foreground uppercase md:font-sans md:text-sm md:normal-case";
  const above = "mb-1.5 hidden font-mono text-[0.6875rem] tracking-[0.1em] text-label uppercase md:block";
  const name = "font-display text-2xl leading-[1.1] font-semibold break-words md:text-[2.625rem]";
  const plate = (height: number, w: number) => (
    <Slot known w={w} inset="0px" className="block w-fit">
      <GovPlate registration={words?.plate ?? ""} height={height} />
    </Slot>
  );
  return (
    <>
      {!words || words.plate ? <div className="hidden md:block">{words ? plate(48, 13) : <Slot w={13} inset="0px" className="block h-12" />}</div> : null}
      <div className="flex items-end gap-2.5 md:items-center">
        <div className="min-w-0 flex-1">
          {words ? (
            <>
              {words.eyebrow ? <p className={above}><Slot known i={1} w={8}>{words.eyebrow}</Slot></p> : null}
              <h1 className={name}><Slot known i={1} w={11}>{words.name}</Slot></h1>
              {words.subtitle ? <p className={line}><Slot known i={2} w={8}>{words.subtitle}</Slot></p> : null}
            </>
          ) : (
            <>
              <p className={above}><Slot w={8} /></p>
              <p className={name}><Slot w={11} /></p>
              <p className={line}><Slot w={8} /></p>
            </>
          )}
        </div>
        {words ? (words.plate ? <div className="shrink-0 md:hidden">{plate(36, 10)}</div> : null) : <Slot w={10} inset="0px" className="block h-9 shrink-0 md:hidden" />}
      </div>
      {tabs}
    </>
  );
}
