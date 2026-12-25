/** How much larger a vehicle's page is drawn where there is room for it, as on Bills (C426, C432); not on a low screen, where the Overview would no longer fit (C442). */
export const PAGE_ZOOM =
  "[--grow:1] [@media(min-height:55rem)]:min-[92rem]:[--grow:1.1] [@media(min-height:55rem)]:min-[100rem]:[--grow:1.15] [@media(min-height:55rem)]:min-[108rem]:[--grow:1.2] [zoom:var(--grow)]";
/** The least height of the Overview's three tiles beside each other (C442). */
export const TILE_ROW = "xl:min-h-[17.5rem]";
/**
 * On a computer the top section takes the height the date cards and the three tiles leave, so the Overview fits one
 * screen (C442): the screen less the bar above and the room below, less 25rem for the cards, the tiles and the gaps.
 */
const ONE_SCREEN = "xl:min-h-0 xl:h-[clamp(18rem,calc((100svh-6.5rem)/var(--grow)-25rem),28rem)]";
/** The outline of a vehicle page's top section, shared by the section and its loading screen, so nothing moves between them. */
export const heroSection = (hasPhoto: boolean) =>
  `relative flex flex-col gap-4 md:gap-0 md:overflow-hidden md:rounded-[1.25rem] md:border md:bg-[#050505] ${ONE_SCREEN} ${hasPhoto ? "md:min-h-[26rem] md:justify-center" : "md:grid md:grid-cols-[clamp(20rem,35%,25rem)_minmax(0,1fr)]"}`;
export const heroPicture = (hasPhoto: boolean) =>
  `relative overflow-hidden ${hasPhoto ? "-mx-4 aspect-square md:absolute md:inset-0 md:mx-0 md:aspect-auto" : "aspect-[16/10] rounded-[1.125rem] md:order-2 md:aspect-auto md:min-h-[18.75rem] md:rounded-none"}`;
export const heroWords = (hasPhoto: boolean) =>
  `relative flex min-w-0 flex-col gap-5 md:order-1 md:justify-center md:px-[1.875rem] md:py-[1.625rem] ${hasPhoto ? "md:w-[42%]" : ""}`;

/** The Overview's frames, shared with the loading screen in the same way (C444). */
export const glanceGrid = (count: number) => `grid grid-cols-2 gap-3 md:gap-4 ${count === 4 ? "xl:grid-cols-4" : "md:grid-cols-[repeat(auto-fit,minmax(15rem,1fr))]"}`;
export const glanceCard =
  "flex flex-col items-center gap-3 rounded-[1.25rem] border bg-card px-4 py-5 text-center text-card-foreground md:flex-row md:gap-4 md:px-5 md:py-4 md:text-left xl:py-3";
export const TILES = `grid gap-3 md:gap-4 lg:grid-cols-2 lg:items-start xl:grid-cols-3 xl:items-stretch ${TILE_ROW}`;
export const SECOND_TILES = "flex min-w-0 flex-col gap-3 md:gap-4 xl:contents";
export const ODOMETER_TILE = "group/odometer flex flex-col gap-4 rounded-[1.25rem] border bg-card p-5 relative xl:h-full xl:gap-2.5 xl:py-4";
export const WHEELS = "flex flex-wrap items-center gap-x-3 gap-y-2 xl:group-has-[details[open]]/odometer:hidden";
export const WHEEL =
  "flex h-10 w-[1.8125rem] items-center justify-center overflow-hidden rounded-[0.4375rem] border font-mono text-[1.375rem] font-medium md:h-12 md:w-9 md:text-[1.625rem] xl:h-10 xl:w-[1.8125rem] xl:text-[1.375rem]";
export const CHART = "flex flex-col gap-2 xl:mt-auto xl:group-has-[details[open]]/odometer:hidden";
export const CHART_KEY = "flex flex-wrap gap-x-4 gap-y-1 xl:gap-x-3 xl:pr-[6.5rem] font-mono text-[0.6875rem] text-label";
export const HISTORY = "group relative rounded-xl border xl:rounded-none xl:border-0 xl:open:flex-1 xl:not-open:absolute xl:not-open:right-5 xl:not-open:bottom-1.5";
export const HISTORY_HEAD =
  "flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-[inherit] px-3 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring md:px-4 xl:min-h-9 xl:rounded-md xl:px-0 xl:text-[0.8125rem] xl:text-muted-foreground xl:hover:text-foreground [&::-webkit-details-marker]:hidden";
export const SERVICES_TILE = "flex scroll-mt-4 flex-col rounded-[1.25rem] border bg-card px-5 pt-5 xl:pt-4";
export const SERVICES_HEAD = "flex items-center justify-between pb-2.5 xl:min-h-9 xl:pb-1";
export const SERVICE_ROW = "flex min-h-11 items-start gap-2.5 rounded-md py-3 outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring";
