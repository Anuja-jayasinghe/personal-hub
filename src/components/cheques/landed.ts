import type { WallCheque } from "@/components/cheques/cheque-wall";
import type { Look } from "@/features/cheques/logic";

// The cheque that has just gone into the bank, so the wall can show it arriving.
let landed: string | null = null;
let shown = true;
export const setLanded = (id: string) => {
  landed = id;
  shown = false;
};
export const takeLanded = (id: string): boolean => {
  if (landed !== id) return false;
  landed = null;
  return true;
};
/**
 * True once for each cheque that lands, so the wall changes tab once and then leaves the person's choice
 * alone, even when no bank card claims the landed id.
 */
export const takeTabSwitch = (): boolean => {
  if (shown) return false;
  shown = true;
  return true;
};

/** Where the opened cheque's leaf stood when its page was left, so it can glide back into its tile (C300). */
let left: { id: string; box: DOMRect; at: number } | null = null;
export const noteLeaf = (id: string, box: DOMRect) => {
  left = { id, box, at: performance.now() };
};
/** That place, once, and only for its own cheque; null when the page was left too long ago, or for the bank. */
export const takeLeaf = (id: string): DOMRect | null => {
  if (left?.id !== id) return null;
  const { box, at } = left;
  left = null;
  return shown && performance.now() - at < 1500 ? box : null;
};

/** The cheque that was tapped, so its page can draw it at once while the rest is read. In memory only. */
type Tapped = { cheque: WallCheque; look: Look };
let tapped: Tapped | null = null;
export const noteTapped = (cheque: Tapped) => {
  tapped = cheque;
};
export const tappedCheque = (id: string) => (tapped?.cheque.id === id ? tapped : null);
