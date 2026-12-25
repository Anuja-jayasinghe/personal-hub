"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ChequeCaption } from "@/components/cheques/caption";
import motion from "@/components/shared/rise.module.css";
import { BIG, GRID, PART, PART_TITLE, SUMMARY, SUMMARY_LABEL, SWITCH, TILE, WALL } from "@/components/cheques/cheque-shape";
import { noteTapped, nothingLanding, takeLanded, takeTabSwitch } from "@/components/cheques/landed";
import { ChequeLeaf } from "@/components/cheques/leaf";
import { Total } from "@/components/cheques/total";
import { Arrival } from "@/components/shared/arrival";
import { GlidePill, useGlide } from "@/components/shared/glide";
import { useGlideBack } from "@/components/shared/glide-back";
import { LARGE_SCREEN_ZOOM } from "@/components/shared/large-screen";
import { KeepShown } from "@/components/shared/last-shown";
import { rememberTile } from "@/components/shared/grow-from-tile";
import { Slot } from "@/components/shared/slot";
import { UnlessDeleted } from "@/components/shared/undo-toast";
import { appConfig } from "@/config/app.config";
import { lookOf, type Look, type Section } from "@/features/cheques/logic";
import type { Cheque } from "@/db/schema";
import { dayMonthIn, todayIn } from "@/lib/dates";
import { toCents } from "@/lib/decimal";
import { cn } from "@/lib/utils";

export type WallCheque = Pick<Cheque, "id" | "kind" | "fromParty" | "bank" | "amount" | "chequeDate" | "note" | "status" | "depositedOn" | "completedOn" | "statusHistory">;
type Seen = { c: WallCheque; look: Look };

const dayOf = (iso: string) => todayIn(appConfig.timeZone, new Date(iso));
const byDate = (a: Seen, b: Seen) => (a.c.chequeDate ?? "9999").localeCompare(b.c.chequeDate ?? "9999");
const byDeposit = (a: Seen, b: Seen) => (a.c.depositedOn ?? "9999").localeCompare(b.c.depositedOn ?? "9999");

/** The line under the total: what can go in now and what needs a look (C293). */
function summaryLine(rows: readonly Seen[], today: string): string {
  const waiting = rows.filter((r) => r.look.section === "waiting");
  const ready = waiting.filter((r) => r.look.ready).length;
  const closing = waiting.filter((r) => r.look.closing).length;
  const next = [...waiting].sort(byDate).find((r) => r.c.chequeDate! > today);
  const count = (s: Section) => rows.filter((r) => r.look.section === s).length;
  return [
    ready ? `${ready} can be deposited now` : next ? `The next can go in ${dayMonthIn(next.c.chequeDate!, today)}` : "",
    closing ? `${closing} close to going stale` : "",
    count("review") ? `${count("review")} went stale` : "",
    count("undated") ? `${count("undated")} undated` : "",
    count("held") ? `${count("held")} blank` : "",
  ]
    .filter(Boolean)
    .join(" · ");
}

/** This part's turn when the page opens. */
const turn = (i: number) => ({ "--i": i }) as CSSProperties;

function Card({ row, i }: { row: Seen; i: number }) {
  const { c, look } = row;
  const ref = useRef<HTMLLIElement>(null);
  // A cheque just deposited drops into its place (C298).
  useEffect(() => {
    if (look.section !== "bank" || !takeLanded(c.id)) return;
    const el = ref.current;
    if (!el) return;
    el.scrollIntoView({ block: "center" });
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      el.animate([{ transform: "translateY(-46px) scale(.94)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 520, easing: "cubic-bezier(.2,.9,.25,1)" });
  });
  // Its page was left: the leaf glides back into its tile, unless it has just gone into the bank.
  useGlideBack(c.id, ref, "svg", nothingLanding);
  return (
    <UnlessDeleted id={c.id}>
      <li ref={ref} id={`cheque-${c.id}`} style={turn(i)} className={`min-w-0 scroll-mt-24 ${motion.rise} ${motion.framed}`}>
        <Link
          href={`/cheques/${c.id}`}
          data-tile
          onClick={(e) => {
            rememberTile(e.currentTarget);
            noteTapped({ cheque: c, look });
          }}
          className={`${TILE} outline-none transition-[border-color,translate] duration-200 hover:border-input focus-visible:ring-2 focus-visible:ring-ring motion-safe:hover:-translate-y-0.5`}
        >
          <span className={`block ${motion.within}`}>
            <ChequeLeaf cheque={c} look={look} seed={c.id.charCodeAt(0)} />
          </span>
          <Slot w={9} i={i} className="mx-1 block w-fit">
            <ChequeCaption text={look.text} tone={look.tone} />
          </Slot>
        </Link>
      </li>
    </UnlessDeleted>
  );
}

const Grid = ({ rows, first = 0 }: { rows: Seen[]; first?: number }) => (
  <ul className={GRID}>
    {rows.map((r, i) => (
      <Card key={r.c.id} row={r} i={Math.min(first + i, 12)} />
    ))}
  </ul>
);

const Count = ({ n }: { n: number }) => <span className="ml-1 font-mono text-xs font-normal text-muted-foreground">{n}</span>;

function Part({ title, rows, note, first }: { title: string; rows: Seen[]; note?: string; first: number }) {
  if (!rows.length) return null;
  return (
    <section className={PART}>
      {/* The first part's title stood on the loading screen already. */}
      <h2 style={turn(Math.min(first, 12))} className={`${PART_TITLE} ${motion.rise} ${first === 1 && title === "Waiting" ? motion.framed : ""}`}>
        {title}
        <span className={motion.within}>
          <Count n={rows.length} />
        </span>
      </h2>
      {note ? <p className="max-w-2xl text-[0.78125rem] leading-relaxed text-muted-foreground">{note}</p> : null}
      <Grid rows={rows} first={first + 1} />
    </section>
  );
}

function Fold({ title, rows }: { title: string; rows: Seen[] }) {
  const [open, setOpen] = useState(false);
  if (!rows.length) return null;
  return (
    <section className={PART}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-12 w-full items-center justify-between rounded-2xl border bg-card px-4 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <span>
          {title}
          <Count n={rows.length} />
        </span>
        <ChevronDown aria-hidden className={open ? "size-4 rotate-180" : "size-4"} />
      </button>
      {open ? <Grid rows={rows} /> : null}
    </section>
  );
}

export function ChequeWall({ cheques, today }: { cheques: WallCheque[]; today: string }) {
  const [tab, setTab] = useState<"deposit" | "blank">("deposit");
  const row = useGlide<HTMLDivElement>(tab);
  const rows: Seen[] = cheques.map((c) => ({ c, look: lookOf(c, today, dayOf) }));
  const of = (section: Section, order: (a: Seen, b: Seen) => number = byDate) => rows.filter((r) => r.look.section === section).sort(order);
  const latest = (a: Seen, b: Seen) => byDate(b, a);
  const waiting = of("waiting");
  const held = of("held");
  const line = summaryLine(rows, today);
  /** How many parts and tiles come before a section, so they arrive in order. */
  const before = (...sections: Section[]) => 1 + sections.reduce((n, section) => n + (of(section).length ? of(section).length + 1 : 0), 0);

  // Something just went into the bank: show the tab it lands on.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- set elsewhere, before this page is shown again
    if (takeTabSwitch()) setTab("deposit");
  });

  // A link to one cheque's tile (an older notification) opens on the tab that holds it.
  useEffect(() => {
    const id = window.location.hash.replace("#cheque-", "");
    const found = cheques.find((c) => c.id === id);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only known in the browser
    if (found?.kind === "blank") setTab("blank");
  }, [cheques]);

  return (
    <Arrival className={cn(WALL, LARGE_SCREEN_ZOOM)}>
      <KeepShown list="cheques" count={waiting.length} />
      <div className={SUMMARY}>
        <span className={SUMMARY_LABEL}>
          Awaiting deposit
          <b className="font-mono font-medium">
            <Slot w={4.5} end>{waiting.length === 1 ? "1 cheque" : `${waiting.length} cheques`}</Slot>
          </b>
        </span>
        <span className={BIG}>
          <Slot w={14} i={1}><Total cents={waiting.reduce((sum, r) => sum + toCents(r.c.amount ?? "0"), 0)} /></Slot>
        </span>
        <span className="text-[0.8125rem] text-muted-foreground"><Slot w={16} i={2}>{line || "Nothing waiting."}</Slot></span>
      </div>

      <div ref={row} className={SWITCH}>
        {(
          [
            ["deposit", "Deposit cheques"],
            ["blank", held.length ? `Blank security · ${held.length}` : "Blank security"],
          ] as const
        ).map(([value, label]) => (
          <button key={value} type="button" aria-pressed={tab === value} onClick={() => setTab(value)} className="relative min-h-11 flex-1 rounded-xl text-[0.8125rem] font-semibold text-muted-foreground outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring aria-pressed:text-background">
            <GlidePill id={value} on={tab === value} />
            {label}
          </button>
        ))}
      </div>

      {tab === "deposit" ? (
        <>
          <Part title="Waiting" rows={waiting} first={1} />
          <Part title="Needs review · went stale" rows={of("review")} first={before("waiting")} note="Past the usual deposit window. Check with the bank; if it was already deposited, record the day." />
          <Part title="Undated · add the written date" rows={of("undated")} first={before("waiting", "review")} />
          <Part title="Deposited · awaiting result" rows={of("bank", byDeposit)} first={before("waiting", "review", "undated")} />
          <Part title="Unresolved · bounced or unrealised" rows={of("bounced", byDeposit)} first={before("waiting", "review", "undated", "bank")} note="Kept until settled. Add the bank’s return document when you have it." />
          <Fold title="Done" rows={of("done", latest)} />
          <Fold title="Cancelled" rows={of("cancelled", latest)} />
          {rows.every((r) => r.c.kind === "blank") ? <p className="rounded-[1.25rem] border border-dashed border-input p-6 text-sm text-muted-foreground">No cheques to deposit yet. Add one with its amount and written date.</p> : null}
        </>
      ) : (
        <>
          {held.length ? <Part title="Held as security" rows={held} first={1} /> : <p className="rounded-[1.25rem] border border-dashed border-input p-6 text-sm text-muted-foreground">No blank security cheques are being held.</p>}
          <Fold title="Returned or discarded" rows={of("closed", latest)} />
        </>
      )}
    </Arrival>
  );
}
