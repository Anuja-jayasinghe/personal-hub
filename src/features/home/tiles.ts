import { appConfig, isModuleEnabled } from "@/config/app.config";
import { navItemVisible, type Access } from "@/features/people/access";

/**
 * Which tiles Home has that a person may switch off (C196, C289, C307). Pure, so client components may
 * import it. The meters are not here: they always show.
 */
export const TILE_KEYS = ["bills", "vehicles", "cheques"] as const;
export type TileKey = (typeof TILE_KEYS)[number];

export type TileChoice = { key: TileKey; label: string; icon: string; shown: boolean };

export function isTileKey(value: unknown): value is TileKey {
  return (TILE_KEYS as readonly unknown[]).includes(value);
}

/** The tiles this person may see at all: the same rule as the navigation (cheques are the owners'). */
export function tilesFor(access: Access): TileKey[] {
  return TILE_KEYS.filter((key) => isModuleEnabled(key) && navItemVisible(access, key));
}

/** The hidden tiles in a saved value (`{ "bills": true }`); anything else hides nothing, so a new section shows. */
export function hiddenFrom(value: unknown): TileKey[] {
  if (!value || typeof value !== "object") return [];
  return TILE_KEYS.filter((key) => (value as Record<string, unknown>)[key] === true);
}

/** The switches to draw: only what the person may see, on unless they switched it off. */
export function tileChoices(access: Access, hidden: readonly TileKey[]): TileChoice[] {
  return tilesFor(access).map((key) => {
    const { navLabel, icon } = appConfig.modules.find((m) => m.key === key)!;
    return { key, label: navLabel, icon, shown: !hidden.includes(key) };
  });
}
