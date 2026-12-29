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

/** No cheque is on its way into the bank. */
export const nothingLanding = () => shown;

/** The cheque that was tapped, so its page can draw it at once while the rest is read. In memory only. */
type Tapped = { cheque: WallCheque; look: Look };
let tapped: Tapped | null = null;
export const noteTapped = (cheque: Tapped) => {
  tapped = cheque;
};
export const tappedCheque = (id: string) => (tapped?.cheque.id === id ? tapped : null);
