import { Search } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { PaperDrawing } from "@/components/vehicles/paper-drawing";
import { UnlessDeleted } from "@/components/shared/undo-toast";
import { PaperTabs } from "@/components/vehicles/paper-tabs";
import { PaperViewer, type RenewProps } from "@/components/vehicles/paper-viewer";
import { HoldWhileSaving } from "@/components/shared/hold-while-saving";
import { AddPaperButton } from "@/components/vehicles/paper-sheet";
import { AddScanSheet, EditRenewalSheet, RenewSheet } from "@/components/vehicles/vehicle-sheets";
import { appConfig } from "@/config/app.config";
import type { VehicleRenewal } from "@/db/schema";
import { docFileName, renewalKind, type DocKind } from "@/features/vehicles/doc-names";
import {
  byUrgency,
  glanceGroups,
  groupPapers,
  isDatedKind,
  kindLabel,
  renewDue,
  searchPapers,
  type Paper,
  type PaperGroup,
} from "@/features/vehicles/papers";
import type { PaperContext } from "@/features/vehicles/paper-flow";
import { loadVehiclePapers } from "@/features/vehicles/documents-data";
import { isDemo } from "@/lib/auth";
import { daysBetween, monthOf } from "@/lib/dates";
import { formatDate, formatMoney, formatMonth, todayInAppTz } from "@/lib/format";

/**
 * A vehicle's papers (C138, C269, C270): a tile for each kind that has something, drawn from the paper
 * itself, and under them the chosen kind's current and earlier papers. Every paper of the vehicle is
 * here: the files uploaded on this tab and the files on its renewals. `?kind=` picks the kind and `?q=`
 * searches.
 */

export type DocumentsAccess = { canAdd: boolean; canEdit: boolean; canRenew: boolean; canAddRenewal: boolean };

type Ctx = {
  vehicleId: string;
  vehicleName: string;
  namePrefix: string;
  today: string;
  sample: boolean;
  access: DocumentsAccess;
  renewals: Map<string, VehicleRenewal>;
  types: readonly string[];
  askOdometer: boolean;
  /** The one flow for adding a paper (V.1b). */
  paper: PaperContext;
  /** The tab's own address, for the chips and the category view. */
  href: (kind?: DocKind) => string;
};

export async function DocumentsTab({
  vehicleId,
  vehicleName,
  namePrefix,
  coverAttachmentId,
  query,
  kind,
  access,
  askOdometer,
  basePath,
  paper,
}: {
  vehicleId: string;
  vehicleName: string;
  /** The vehicle part of document file names (issue #179), for the upload forms' preview. */
  namePrefix: string;
  coverAttachmentId: string | null;
  query: string;
  /** The category to show on its own (`?kind=`), if any. */
  kind: DocKind | null;
  access: DocumentsAccess;
  /** False when the vehicle's emission certificates print an inaccurate odometer (issue #184); for the renew form. */
  askOdometer: boolean;
  /** The vehicle's address, e.g. "/vehicles/CAB-1234". */
  basePath: string;
  /** What the one flow for papers needs (V.1b): behind every Add on this tab. */
  paper: PaperContext;
}) {
  const { papers, renewals: renewalRows } = await loadVehiclePapers(vehicleId, coverAttachmentId);
  const sample = await isDemo();
  const today = todayInAppTz(); // after the queries, which opt this render into request time

  const groups = groupPapers(papers, today);
  const ctx: Ctx = {
    vehicleId,
    vehicleName,
    namePrefix,
    today,
    sample,
    access,
    // The reference number has not been used since C137; it never goes to the browser.
    renewals: new Map(renewalRows.map((r) => [r.id, { ...r, referenceNumber: null }])),
    types: appConfig.vehicles.renewalTypes.map((t) => t.label),
    askOdometer,
    paper,
    href: (k) => `${basePath}?tab=documents${k ? `&kind=${k}` : ""}`,
  };
  const searching = query.trim() !== "";
  // The chosen paper kind: from the address, else the most urgent one that has something.
  const selected = groups.find((g) => g.kind === kind) ?? glanceGroups(byUrgency(groups))[0];

  return (
    <section id="vehicle-documents" tabIndex={-1} aria-label="Documents" className="flex flex-col gap-3.5 outline-none">
      {papers.length > 2 || paper.can.files || paper.can.records ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          {papers.length > 2 ? (
            <form method="get" action={basePath} className="flex w-full min-w-0 flex-1 items-center gap-2">
              <input type="hidden" name="tab" value="documents" />
              <label className="flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-[0.875rem] border bg-card px-4 text-label focus-within:border-primary">
                <Search aria-hidden className="size-4 shrink-0" />
                <input
                  type="search"
                  name="q"
                  enterKeyHint="search"
                  autoComplete="off"
                  autoCapitalize="none"
                  defaultValue={query}
                  placeholder="Search papers"
                  aria-label={`Search ${vehicleName}’s papers`}
                  className="w-full min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-label md:text-sm"
                />
              </label>
              {searching ? (
                <Link href={ctx.href()} className="hit-44 shrink-0 text-sm text-muted-foreground underline-offset-2 hover:underline">
                  Clear
                </Link>
              ) : null}
            </form>
          ) : (
            <span className="hidden flex-1 sm:block" />
          )}
          {/* On a phone it is the last tile instead, when there are tiles (Vh-page-phone). */}
          <div className={!searching && glanceGroups(groups).length > 0 ? "hidden sm:block" : "flex justify-end sm:block"}>
            <AddPaperButton ctx={paper} />
          </div>
        </div>
      ) : null}

      {searching ? (
        <SearchResults ctx={ctx} query={query} found={searchPapers(papers, query, shownDates)} groups={groups} />
      ) : (
        <AllPapers ctx={ctx} groups={groups} selected={selected} />
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------------------------
// Words for dates and status
// ---------------------------------------------------------------------------------------------

/** A day as the screen writes it, as a full date and as a month, so search finds "May 2027" too. */
function shownDates(day: string): string {
  return `${formatDate(day)} ${formatMonth(monthOf(day))}`;
}

/** Why a kind that runs out has no current paper: the last renewal had ended when the one after it was deleted (C452), or there is none. */
function noCurrentWords(g: PaperGroup): string {
  const last = g.earlier[0];
  if (last?.until) return `Nothing current: the last one ended ${formatDate(last.until)}.`;
  return g.onFile.length ? "No renewal for this yet, so no days are counted." : `No ${g.kind === "license" ? "licence" : g.label.toLowerCase()} yet.`;
}

/** The renew form's data, when "Renew" applies: the current renewal, inside 30 days of its end or overdue, for someone who may edit Vehicles. */
function renewFor(ctx: Ctx, p: Paper, isCurrent: boolean): RenewProps | null {
  if (!ctx.access.canRenew || !isCurrent || !p.renewalId || !p.until || !renewDue(daysBetween(ctx.today, p.until))) return null;
  const renewal = ctx.renewals.get(p.renewalId);
  if (!renewal || renewal.renewedAt) return null;
  return { renewal, vehicleName: ctx.vehicleName, types: ctx.types, askOdometer: ctx.askOdometer };
}

// ---------------------------------------------------------------------------------------------
// The paper tiles, and the chosen kind's papers under them
// ---------------------------------------------------------------------------------------------

function AllPapers({ ctx, groups, selected }: { ctx: Ctx; groups: PaperGroup[]; selected: PaperGroup | undefined }) {
  const tiles = glanceGroups(groups);
  const empty = byUrgency(groups).filter((g) => g.status.tone === "none");
  const canFill = ctx.access.canAdd || ctx.access.canAddRenewal;

  return (
    <HoldWhileSaving>
      {tiles.length > 0 ? (
        <PaperTabs
          key={selected?.kind}
          href={ctx.href()}
          add={canFill ? <AddPaperButton ctx={ctx.paper} tile /> : null}
          initial={selected?.kind}
          items={tiles.map((g) => ({
            kind: g.kind,
            tile: (
              <>
                <PaperDrawing kind={g.kind} until={(g.current ?? g.onFile[0])?.until} />
                <span className="text-sm font-semibold">{g.label}</span>
                <span className={`font-mono text-[0.6875rem] ${"days" in g.status && g.status.days < 0 ? "text-status-overdue" : "text-muted-foreground"}`}>{tileWords(g, ctx.today)}</span>
              </>
            ),
            panel: <KindPanel ctx={ctx} group={g} />,
          }))}
        />
      ) : null}
      {tiles.length === 0 && !canFill ? <NothingYet name={ctx.vehicleName} /> : null}
      {empty.length > 0 && canFill ? <EmptyRow ctx={ctx} groups={empty} /> : null}
    </HoldWhileSaving>
  );
}

/** The line under a tile's name: how long it runs, else when it is from. */
function tileWords(g: PaperGroup, today: string): string {
  if (g.kind === "other") return g.onFile.length === 1 ? "1 paper" : `${g.onFile.length} papers`;
  const p = g.current ?? g.onFile[0];
  if (p?.until) return `${p.until < today ? "Ended" : "Until"} ${formatDate(p.until)}`;
  if (p?.dated) return `${g.kind === "book" ? "Printed" : "Dated"} ${formatDate(p.dated)}`;
  const last = g.earlier[0]?.until;
  return last ? `Ended ${formatDate(last)}` : "On file";
}

function NothingYet({ name }: { name: string }) {
  return <p className="px-1 text-sm text-muted-foreground">Nothing has been filed for the {name} yet.</p>;
}

/** Every paper of a kind, newest first: what the viewer can move between. */
function allOf(g: PaperGroup): Paper[] {
  return [g.current, ...g.timeline.flatMap((e) => (e.type === "gap" ? [] : [e.paper])), ...g.onFile].filter((p): p is Paper => p !== null && p.files.length > 0);
}

/** The chosen kind: the current paper, the earlier ones (with any stretch that had none) and the others on file. */
function KindPanel({ ctx, group: g }: { ctx: Ctx; group: PaperGroup }) {
  const siblings = allOf(g);
  const row = (p: Paper, word: string, i: number, isCurrent = false) => (
    <UnlessDeleted key={p.key} id={p.renewalId ?? p.key}>
      <PaperRow ctx={ctx} paper={p} word={word} siblings={siblings} isCurrent={isCurrent} index={i} />
    </UnlessDeleted>
  );
  return (
    <section id={`doc-${g.kind}`} aria-labelledby={`doc-${g.kind}-title`} className="rounded-[1.25rem] border bg-card px-4 py-2 md:px-5">
      <div className="flex min-h-12 items-center gap-3">
        <h2 id={`doc-${g.kind}-title`} className="flex-1 text-[0.9375rem] font-semibold">
          {g.label}
        </h2>
        <AddForKind ctx={ctx} group={g} />
      </div>
      {!g.current && isDatedKind(g.kind) ? (
        <p className="border-t py-3 text-[0.8125rem] text-muted-foreground">
          {noCurrentWords(g)} {g.earlier.length ? null : <TrackIt ctx={ctx} kind={g.kind} />}
        </p>
      ) : null}
      <ul className="flex flex-col">
        {g.current ? row(g.current, "Current", 0, true) : null}
        {g.timeline.map((e, i) =>
          e.type === "gap" ? (
            <li key={`gap-${e.from}`} className="border-t py-3 text-[0.8125rem] text-label">
              No {g.label.toLowerCase()} on file, {formatMonth(monthOf(e.from))} – {formatMonth(monthOf(e.to))}
            </li>
          ) : (
            row(e.paper, "Earlier", i + 1)
          ),
        )}
        {g.onFile.map((p, i) => row(p, g.current ? "Also on file" : "On file", i))}
      </ul>
    </section>
  );
}

/** One paper in a list: what it is on the left, its date and View (or "Add the scan") on the right. */
function PaperRow({ ctx, paper: p, word, siblings, isCurrent = false, index = 0 }: { ctx: Ctx; paper: Paper; word: string; siblings: Paper[]; isCurrent?: boolean; index?: number }) {
  const renew = renewFor(ctx, p, isCurrent);
  const detail = [p.name, p.amount !== null ? formatMoney(Number(p.amount)) : null, p.files.length ? null : "no scan yet"].filter(Boolean).join(" · ");
  const late = isCurrent && !!p.until && p.until < ctx.today;
  const when = p.until ? `${p.until < ctx.today ? "Ended" : "Until"} ${formatDate(p.until)}` : p.dated ? `${p.kind === "book" ? "Printed" : "Dated"} ${formatDate(p.dated)}` : `Added ${formatDate(p.addedAt)}`;
  return (
    <li className="paper-row flex min-h-14 flex-wrap items-center gap-x-3 gap-y-1 border-t py-2" style={{ animationDelay: `${index * 50}ms` }}>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-sm font-semibold">{word}</span>
        {detail ? <span className="truncate text-[0.78125rem] text-muted-foreground">{detail}</span> : null}
        {/* On a phone the date goes under the words, so neither is cut off. */}
        <span className={`mt-0.5 font-mono text-[0.6875rem] sm:hidden ${late ? "text-status-overdue" : "text-muted-foreground"}`}>{when}</span>
      </span>
      <span className={`hidden font-mono text-[0.6875rem] sm:inline ${late ? "text-status-overdue" : "text-muted-foreground"}`}>{when}</span>
      {renew ? <RenewSheet {...renew} /> : null}
      <OpenOrAdd ctx={ctx} paper={p} isCurrent={isCurrent} siblings={siblings} />
      <EditRow ctx={ctx} paper={p} when={when} />
    </li>
  );
}

/** Changing or deleting the record itself, with or without a scan (C452). A paper with no record is deleted in its viewer; its row keeps the room, so the buttons line up. */
function EditRow({ ctx, paper: p, when }: { ctx: Ctx; paper: Paper; when: string }) {
  if (!ctx.access.canRenew || !isDatedKind(p.kind)) return null;
  const renewal = p.renewalId ? ctx.renewals.get(p.renewalId) : undefined;
  if (!renewal) return <span aria-hidden className="w-11 shrink-0 md:w-9" />;
  return <EditRenewalSheet pencil={`Edit or delete ${kindLabel(p.kind).toLowerCase()}, ${when.toLowerCase()}`} canDelete renewal={renewal} vehicleName={ctx.vehicleName} types={ctx.types} askOdometer={ctx.askOdometer} />;
}

/** "View" for a paper with a file; for a renewal with none yet, adding its scan (for people who may add). */
function OpenOrAdd({ ctx, paper: p, isCurrent, siblings }: { ctx: Ctx; paper: Paper; isCurrent: boolean; siblings: Paper[] }) {
  if (p.files.length === 0) {
    if (!p.renewalId || !ctx.access.canAdd) return null;
    const renewal = ctx.renewals.get(p.renewalId);
    if (!renewal) return null;
    return <AddScanSheet renewalId={renewal.id} renewalType={renewal.type} vehicleName={ctx.vehicleName} nameHint={docFileName({ vehicle: ctx.namePrefix, kind: renewalKind(renewal.type), date: renewal.expiryDate, ext: "pdf" })} />;
  }
  return (
    <PaperViewer
      paper={p}
      siblings={siblings}
      isCurrent={isCurrent}
      today={ctx.today}
      sample={ctx.sample}
      canEdit={ctx.access.canEdit}
      renew={renewFor(ctx, p, isCurrent)}
      ariaLabel={`View ${kindLabel(p.kind).toLowerCase()}${p.name ? `, ${p.name}` : p.until ? `, until ${formatDate(p.until)}` : ""}`}
      className={buttonVariants({ variant: "outline" })}
    >
      View
    </PaperViewer>
  );
}

/** "Add" for a category: plain for the book and other papers; for a kind that runs out it is tucked away,
 * because its paper normally comes from its renewal ("Renew", then "Add the scan"). It opens the one flow for papers
 * with the kind chosen, and is not shown to a person who may not add that kind. */
function AddForKind({ ctx, group: g }: { ctx: Ctx; group: PaperGroup }) {
  const tucked = isDatedKind(g.kind);
  return <AddPaperButton ctx={ctx.paper} kind={g.kind} label={tucked ? "Add another paper" : "Add"} variant={tucked ? "ghost" : "outline"} />;
}

/** A kind that runs out with no renewal: its days come from a renewal, which the one flow for papers makes (V.3: the Renewals tab is gone). */
function TrackIt({ ctx, kind }: { ctx: Ctx; kind: DocKind }) {
  if (!ctx.access.canAddRenewal) return null;
  return <AddPaperButton ctx={ctx.paper} kind={kind} label="Track it" title="Track it" variant="ghost" />;
}

/** Categories with nothing in them, in one quiet row: the book and other papers are added here; a kind that runs out is tracked with "Track it". */
function EmptyRow({ ctx, groups }: { ctx: Ctx; groups: PaperGroup[] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5 rounded-[1.125rem] border border-dashed px-4 py-3.5 md:px-5">
      <span className="font-mono text-[0.6875rem] tracking-[0.08em] text-label uppercase">Nothing yet</span>
      {groups.map((g) => (
        <span key={g.kind} className="flex items-center gap-2">
          <span className="text-sm">{g.label}</span>
          {isDatedKind(g.kind) ? (
            ctx.access.canAddRenewal ? <AddPaperButton ctx={ctx.paper} kind={g.kind} label="Track it" title="Track it" variant="outline" plus={false} /> : null
          ) : (
            <AddPaperButton ctx={ctx.paper} kind={g.kind} label="Add" variant="outline" />
          )}
        </span>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Search
// ---------------------------------------------------------------------------------------------

function SearchResults({ ctx, query, found, groups }: { ctx: Ctx; query: string; found: Paper[]; groups: PaperGroup[] }) {
  const currentKeys = new Set(groups.map((g) => g.current?.key).filter(Boolean));
  if (found.length === 0) return <p className="text-sm text-muted-foreground">No paper matches “{query}”.</p>;
  return (
    <section aria-label="Search results" className="rounded-[1.25rem] border bg-card px-4 py-2 md:px-5">
      <p className="flex min-h-12 items-center text-[0.9375rem] font-semibold">{found.length === 1 ? "1 paper matches" : `${found.length} papers match`}</p>
      <ul className="flex flex-col">
        {found.map((p) => (
          <UnlessDeleted key={p.key} id={p.renewalId ?? p.key}>
            <PaperRow ctx={ctx} paper={p} word={kindLabel(p.kind)} siblings={[p]} isCurrent={currentKeys.has(p.key)} />
          </UnlessDeleted>
        ))}
      </ul>
    </section>
  );
}
