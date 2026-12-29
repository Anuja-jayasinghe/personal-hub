import { cn } from "@/lib/utils";

/** The outlines of the Warranties pages, shared by each page and its loading screen, so nothing moves between them. */

const SOON = "border-status-soon/55 bg-[#120c06]";

export const WALL = "grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-3.5";
export const tileClass = (soon: boolean) => cn("flex w-full min-w-0 flex-col gap-2 rounded-[1.25rem] border bg-card p-2.5 md:gap-2.5 md:p-3.5", soon && SOON);
export const TILE_ART = "h-[7.25rem] w-full md:h-[12.25rem]";
export const TILE_NAME = "flex items-center gap-1.5 text-[0.8125rem] leading-tight font-semibold md:text-[0.9375rem]";
export const TILE_LINE = "mt-[0.1875rem] block truncate font-mono text-[0.625rem] md:text-[0.6875rem]";

export const ITEM = "grid items-start gap-3.5 lg:gap-5 lg:grid-cols-[minmax(0,min(58%,41.25rem))_minmax(0,1fr)]";
export const stageClass = (soon: boolean) => cn("h-[14.5rem] rounded-3xl border bg-card p-2.5 md:h-[26.25rem] md:p-5 lg:h-[31.25rem]", soon && SOON);
export const SIDE = "flex min-w-0 flex-col gap-3.5 lg:gap-4";
export const NAME = "flex items-center gap-2.5 text-2xl leading-[1.15] font-semibold lg:text-[2.125rem]";
export const FACTS = "divide-y rounded-[1.125rem] border bg-card px-4 py-1";
export const FACT = "flex justify-between gap-3.5 py-[0.6875rem] text-[0.8125rem]";
export const PROOF = "flex min-h-16 w-full items-center gap-3.5 rounded-[1.125rem] border bg-card px-4 py-2.5 text-left outline-none";
