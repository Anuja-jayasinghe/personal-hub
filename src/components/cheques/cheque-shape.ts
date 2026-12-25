/** The outlines of the Cheques pages, shared by each page and its loading screen, so nothing moves between them. */

/** How much larger the pages are drawn on a large screen, as on Bills (C426). */
export const CHEQUE_ZOOM = "min-[92rem]:[zoom:1.1] min-[100rem]:[zoom:1.2] min-[108rem]:[zoom:1.3]";
export const WALL = "flex flex-col gap-3.5 md:gap-4";
export const SUMMARY = "flex flex-col gap-1.5 rounded-[1.375rem] border bg-card px-[1.125rem] py-4 md:px-6 md:py-5";
export const SUMMARY_LABEL = "flex justify-between text-[0.8125rem] text-muted-foreground";
export const SWITCH = "flex gap-1 rounded-2xl border bg-card p-1";
export const PART = "flex flex-col gap-2.5";
export const PART_TITLE = "text-[0.9375rem] font-semibold";
/** Two across, three on the Mac and the 32" monitor (C456); a laptop keeps two. */
export const GRID = "grid gap-3 md:grid-cols-2 md:gap-4 min-[108rem]:grid-cols-3";
export const TILE = "flex h-full min-w-0 flex-col gap-2 rounded-[1.25rem] border bg-card px-2.5 pt-2.5 pb-3";
export const ITEM = "grid items-start gap-3.5 lg:grid-cols-[minmax(0,40rem)_minmax(0,1fr)] lg:gap-5";
export const STAGE = "min-w-0 rounded-3xl border bg-card p-3.5 md:p-6";
export const SIDE = "flex min-w-0 flex-col gap-3.5";
export const NAME = "text-2xl leading-tight font-semibold break-words md:text-[2rem]";
