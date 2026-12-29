import type { Tile } from "@/components/warranties/warranty-wall";

/** The item that was tapped, and the wall's day, so its page can draw it at once while the rest is read. In memory only. */
type Tapped = { item: Tile; today: string };
let tapped: Tapped | null = null;
export const noteTapped = (it: Tapped) => {
  tapped = it;
};
export const tappedItem = (id: string) => (tapped?.item.id === id ? tapped : null);
