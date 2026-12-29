/** The frames of the Electricity page, shared by the page and its loading screen, so that nothing moves when the figures come. */

export const GRID = "grid grid-cols-1 gap-3 md:gap-5 xl:flex-1 xl:grid-cols-6 xl:grid-rows-[auto_1fr]";
export const TOP = "flex min-w-0 flex-col gap-3 md:gap-5 xl:col-span-4 xl:row-start-1";
export const CYCLE_CARD = "flex min-w-0 flex-col gap-2.5 rounded-2xl border bg-card px-4 py-3.5 xl:col-span-3 xl:row-start-2";
export const MONTHS_CARD = "flex min-w-0 flex-col gap-2.5 rounded-2xl border bg-card px-3 pt-3.5 pb-2.5 xl:col-span-3 xl:row-start-2";

/** Beside the meters it starts level with their squares, 35.4/330 of a meter's width down (C409). One meter's column is always wider than the meter. */
export const readingsCard = (many: boolean) =>
  `flex min-w-0 flex-col rounded-2xl border bg-card px-4 pt-3.5 pb-1 xl:col-span-2 xl:col-start-5 xl:row-start-1 ${many ? "xl:mt-[min(3.3255rem,10.727%)]" : "xl:mt-[3.3255rem]"}`;
export const readingColumns = (meters: number) => ({ gridTemplateColumns: `4rem repeat(${meters}, minmax(0, 1fr))` });
export const READING_ROW = "grid min-h-12 items-center gap-2.5 md:pointer-fine:min-h-8";
export const BILL_ROW = "grid min-h-[3.25rem] items-center gap-2.5 border-t font-mono md:pointer-fine:min-h-[2.3125rem] font-medium text-[#8AB8FF]";
export const READING_NAMES = "grid gap-2.5 pt-2.5 pb-1.5 text-xs text-muted-foreground";

/** The meters side by side, or swiped on a phone. */
export const meterRow = (many: boolean) => `-m-1 p-1 md:m-0 md:p-0 ${many ? "md:grid-cols-2 md:gap-5" : ""}`;
export const meterPlace = (many: boolean) => `shrink-0 snap-start md:w-auto ${many ? "w-[84%]" : "w-full"}`;

/**
 * Beside each other on a wide screen, the two charts grow so the page ends level with the menu (C410). On a screen
 * too short for that the page scrolls and they keep a good height; a tall one lets them give a little to fit.
 */
export const FILLS = "xl:h-auto xl:min-h-[17.5rem] xl:flex-1 xl:[@media(min-height:58rem)]:min-h-[14rem]";
export const PLOT = `h-48 md:h-[15.625rem] ${FILLS}`;
export const PLOT_AREA = "absolute top-0 right-[3.625rem] bottom-6 left-0 border-b border-foreground/12 md:right-[5.25rem]";
export const CHART_HEAD = "flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between md:gap-4";
