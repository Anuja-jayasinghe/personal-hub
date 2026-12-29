import type { CSSProperties, ReactNode } from "react";
import styles from "./arrival.module.css";

/** What arrival.module.css moves while a page opens, for parts that are not a `Slot`. */
export const { soft, told, arc, digit, cover } = styles;

/**
 * The place of one value on a page that opens (C349, C444). Without children it is the grey bar of the loading
 * screen; with them the same bar becomes the words, from left to right, so nothing is swapped and nothing jumps.
 * Both must stand in the same text style, which gives the bar its height.
 */
export function Slot({
  w,
  unit = "rem",
  i = 0,
  end = false,
  mid = false,
  known = false,
  className = "inline-block",
  inset,
  round,
  children,
}: {
  /** The bar's width, in rem unless `unit` says so. */
  w: number;
  /** "cqw" for a drawing whose words grow with it. */
  unit?: "rem" | "cqw";
  /** Its turn, when several follow one another. */
  i?: number;
  /** Kept to the right edge. */
  end?: boolean;
  /** In the middle on a phone, to the left on a computer. */
  mid?: boolean;
  /** The loading screen may have shown the words already; then they just stay. */
  known?: boolean;
  /** Its display, with anything else. */
  className?: string;
  /** For something other than a line of text: the bar's distance from its top and bottom, and its corners. */
  inset?: string;
  round?: string;
  children?: ReactNode;
}) {
  const empty = children === undefined;
  return (
    <span
      className={`${styles.slot} ${empty ? styles.shape : ""} ${end ? styles.end : ""} ${mid ? styles.mid : ""} ${known ? styles.told : ""} ${className}`}
      style={{ "--w": `${w}${unit}`, "--i": i, "--inset": inset, "--round": round } as CSSProperties}
    >
      {empty ? "\u00a0" : children}
    </span>
  );
}
