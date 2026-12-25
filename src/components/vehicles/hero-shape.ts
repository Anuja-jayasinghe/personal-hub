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
