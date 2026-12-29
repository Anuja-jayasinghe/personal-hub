/**
 * The hub's own characters, one for each person (C466): never a picture from Google or Clerk. The keys are saved, so
 * rename a label freely but never a key. Drawings: `src/components/avatars/faces/<key>.svg`.
 */
export const AVATARS = {
  meter: "Meter",
  bulb: "Light bulb",
  bill: "Paid bill",
  car: "Car",
  plug: "Plug",
  shield: "Warranty shield",
  cheque: "Cheque book",
  fuel: "Fuel pump",
  tyre: "Tyre",
  key: "Car key",
  calendar: "Calendar",
  helmet: "Helmet",
} as const;

/** The admin's own: everyone sees it in the collection, only an owner can pick or keep it. */
export const ADMIN_AVATAR = "hub";

export type AvatarKey = keyof typeof AVATARS | typeof ADMIN_AVATAR;
export const AVATAR_KEYS = Object.keys(AVATARS) as (keyof typeof AVATARS)[];

/** Whether this person may use it. Anything that is not one of ours is refused. */
export function mayUse(key: unknown, owner: boolean): key is AvatarKey {
  return typeof key === "string" && ((owner && key === ADMIN_AVATAR) || Object.hasOwn(AVATARS, key));
}

/**
 * The one a person starts with: the admin's own for an owner, and for anyone else a random one, preferring one nobody
 * has yet. The draw comes from their address, so asking twice before it is saved gives the same answer.
 */
export function firstAvatar(email: string, taken: readonly unknown[], owner: boolean): AvatarKey {
  if (owner) return ADMIN_AVATAR;
  let draw = 2166136261;
  for (const letter of email.trim().toLowerCase()) draw = Math.imul(draw ^ letter.charCodeAt(0), 16777619) >>> 0;
  draw = (draw ^ (draw >>> 15)) >>> 0;
  const inTurn = AVATAR_KEYS.map((_, i) => AVATAR_KEYS[(draw + i) % AVATAR_KEYS.length]);
  return inTurn.find((key) => !taken.includes(key)) ?? inTurn[0];
}
