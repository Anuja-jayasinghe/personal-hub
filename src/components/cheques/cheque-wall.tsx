"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChequeCaption } from "@/components/cheques/caption";
import { takeLanded, takeTabSwitch } from "@/components/cheques/landed";
import { ChequeLeaf } from "@/components/cheques/leaf";
import { rememberTile } from "@/components/shared/grow-from-tile";
import { UnlessDeleted } from "@/components/shared/undo-toast";
import { appConfig } from "@/config/app.config";
import { lookOf, type Look, type Section } from "@/features/cheques/logic";
import type { Cheque } from "@/db/schema";
import { dayMonthIn, todayIn } from "@/lib/dates";
import { fromCents, toCents } from "@/lib/decimal";
import { formatMoney } from "@/lib/format";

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

function Card({ row }: { row: Seen }) {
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
  return (
    <UnlessDeleted id={c.id}>
      <li ref={ref} id={`cheque-${c.id}`} className="min-w-0 scroll-mt-24">
        <Link
          href={`/cheques/${c.id}`}
          data-tile
          onClick={(e) => rememberTile(e.currentTarget)}
          className="flex h-full min-w-0 flex-col gap-2 rounded-[1.25rem] border bg-card px-2.5 pt-2.5 pb-3 outline-none transition-[border-color,translate] duration-200 hover:border-input focus-visible:ring-2 focus-visible:ring-ring motion-safe:hover:-translate-y-0.5"
        >
          <ChequeLeaf cheque={c} look={look} seed={c.id.charCodeAt(0)} />
          <ChequeCaption text={look.text} tone={look.tone} className="px-1" />
        </Link>
      </li>
    </UnlessDeleted>
  );
}

const Grid = ({ rows }: { rows: Seen[] }) => (
  <ul className="grid gap-3 md:grid-cols-2 md:gap-4">
    {rows.map((r) => (
      <Card key={r.c.id} row={r} />
    ))}
  </ul>
);

const Count = ({ n }: { n: number }) => <span className="ml-1 font-mono text-xs font-normal text-muted-foreground">{n}</span>;

function Part({ title, rows, note }: { title: string; rows: Seen[]; note?: string }) {
  if (!rows.length) return null;
  return (
    <section className="flex flex-col gap-2.5">
      <h2 className="text-[0.9375rem] font-semibold">
        {title}
        <Count n={rows.length} />
      </h2>
      {note ? <p className="max-w-2xl text-[0.78125rem] leading-relaxed text-muted-foreground">{note}</p> : null}
      <Grid rows={rows} />
    </section>
  );
}

function Fold({ title, rows }: { title: string; rows: Seen[] }) {
  const [open, setOpen] = useState(false);
  if (!rows.length) return null;
  return (
    <section className="flex flex-col gap-2.5">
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
  const rows: Seen[] = cheques.map((c) => ({ c, look: lookOf(c, today, dayOf) }));
  const of = (section: Section, order: (a: Seen, b: Seen) => number = byDate) => rows.filter((r) => r.look.section === section).sort(order);
  const latest = (a: Seen, b: Seen) => byDate(b, a);
  const waiting = of("waiting");
  const held = of("held");
  const line = summaryLine(rows, today);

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
    <div className="flex flex-col gap-3.5 md:gap-4">
      <div className="flex flex-col gap-1.5 rounded-[1.375rem] border bg-card px-[1.125rem] py-4 md:px-6 md:py-5">
        <span className="flex justify-between text-[0.8125rem] text-muted-foreground">
          Awaiting deposit
          <b className="font-mono font-medium">{waiting.length === 1 ? "1 cheque" : `${waiting.length} cheques`}</b>
        </span>
        <span className="font-mono text-3xl font-medium tracking-tight break-words tabular-nums md:text-[2.75rem]">{formatMoney(Number(fromCents(waiting.reduce((sum, r) => sum + toCents(r.c.amount ?? "0"), 0))))}</span>
        <span className="text-[0.8125rem] text-muted-foreground">{line || "Nothing waiting."}</span>
      </div>

      <div className="flex gap-1 rounded-2xl border bg-card p-1">
        {(
          [
            ["deposit", "Deposit cheques"],
            ["blank", held.length ? `Blank security · ${held.length}` : "Blank security"],
          ] as const
        ).map(([value, label]) => (
          <button key={value} type="button" aria-pressed={tab === value} onClick={() => setTab(value)} className="min-h-11 flex-1 rounded-xl text-[0.8125rem] font-semibold text-muted-foreground outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-foreground aria-pressed:text-background">
            {label}
          </button>
        ))}
      </div>

      {tab === "deposit" ? (
        <>
          <Part title="Waiting" rows={waiting} />
          <Part title="Needs review · went stale" rows={of("review")} note="Past the usual deposit window. Check with the bank; if it was already deposited, record the day." />
          <Part title="Undated · add the written date" rows={of("undated")} />
          <Part title="Deposited · awaiting result" rows={of("bank", byDeposit)} />
          <Part title="Unresolved · bounced or unrealised" rows={of("bounced", byDeposit)} note="Kept until settled. Add the bank’s return document when you have it." />
          <Fold title="Done" rows={of("done", latest)} />
          <Fold title="Cancelled" rows={of("cancelled", latest)} />
          {rows.every((r) => r.c.kind === "blank") ? <p className="rounded-[1.25rem] border border-dashed border-input p-6 text-sm text-muted-foreground">No cheques to deposit yet. Add one with its amount and written date.</p> : null}
        </>
      ) : (
        <>
          {held.length ? <Part title="Held as security" rows={held} /> : <p className="rounded-[1.25rem] border border-dashed border-input p-6 text-sm text-muted-foreground">No blank security cheques are being held.</p>}
          <Fold title="Returned or discarded" rows={of("closed", latest)} />
        </>
      )}
    </div>
  );
}
