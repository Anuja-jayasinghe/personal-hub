/** The look of a list that opens under a field, the same as the hub's calendar (C447, C449). */
export const listPopup =
  "max-h-(--available-height) w-(--anchor-width) min-w-40 origin-(--transform-origin) overflow-y-auto overscroll-contain rounded-2xl border border-foreground/25 bg-popover p-1.5 font-sans text-popover-foreground shadow-lg outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95";

export const listRow = "flex min-h-11 w-full cursor-pointer items-center rounded-xl px-3 text-left text-sm outline-none select-none";

/** The picked row is white, as the picked day is. */
export const listChoice = (picked: boolean) => `${listRow} ${picked ? "bg-primary font-semibold text-primary-foreground data-highlighted:opacity-90" : "data-highlighted:bg-accent"}`;

/** A last row that is not a choice: "Type your own…", "Clear". */
export const listExtra = `${listRow} mt-1 rounded-t-none border-t border-border text-muted-foreground data-highlighted:bg-accent data-highlighted:text-foreground`;
