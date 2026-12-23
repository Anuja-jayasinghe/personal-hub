/** A cheque keeps a photo of its front and, optionally, its back (issue #178, C158). */
export const MAX_CHEQUE_PHOTOS = 2;
export const CHEQUE_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic"] as const;
export const CHEQUE_PHOTO_TYPE_MESSAGE = "A cheque photo must be a JPEG, PNG, WebP or HEIC image.";

/** 1 is the front, 2 is the back. */
export type Side = 1 | 2;

/**
 * Which saved photo is the front and which the back. The hub's names end in _1 or _2; after the cheque's
 * date is edited two can end alike, and then the one saved first keeps the side.
 */
export function photoSides<T extends { fileName: string; createdAt: Date }>(photos: readonly T[]): { front: T | null; back: T | null } {
  const inOrder = [...photos].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  const wanted = (p: T) => /_2\.[^.]*$/.test(p.fileName) ? 2 : 1;
  const sides: [T | null, T | null] = [null, null];
  const rest: T[] = [];
  for (const p of inOrder) {
    const i = wanted(p) - 1;
    if (sides[i]) rest.push(p);
    else sides[i] = p;
  }
  for (const p of rest) {
    const i = sides.indexOf(null);
    if (i >= 0) sides[i] = p;
  }
  return { front: sides[0], back: sides[1] };
}

/**
 * The hub-made name for a cheque's photo: `cheque_2026-12-10_1.jpg`, `_2` for the back. Without a side it
 * is the first number not used by `taken` (names with any extension), so two files never share a name. Pure.
 */
export function chequePhotoName(chequeDate: string | null, taken: readonly string[], ext: string, side?: Side): string {
  chequeDate ??= "undated";
  const used = new Set(taken.map((n) => n.replace(/\.[^.]*$/, "")));
  let n: number = side ?? 1;
  if (used.has(`cheque_${chequeDate}_${n}`)) n = 1;
  while (used.has(`cheque_${chequeDate}_${n}`)) n++;
  return `cheque_${chequeDate}_${n}.${ext}`;
}

/** A photo's name with the number of the side it is on, so it stays there when the other one goes. */
export function sideName(chequeDate: string | null, fileName: string, side: Side): string {
  return `cheque_${chequeDate ?? "undated"}_${side}.${fileName.split(".").pop()}`;
}
