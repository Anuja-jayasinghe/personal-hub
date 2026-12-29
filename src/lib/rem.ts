/**
 * A size drawn in code, as rem (C400): `px` is the size on a normal screen, and it grows with everything else
 * on a window wider than 1800px, where the root text size does (globals.css). Never write a bare px size for a
 * drawing, or it stays small on the big monitor.
 */
export const rem = (px: number) => `${px / 16}rem`;
