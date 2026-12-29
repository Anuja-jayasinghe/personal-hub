import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { readDb } from "@/db/read";
import { getAuthState } from "@/lib/auth";
import { readHiddenTiles } from "./store";
import type { TileKey } from "./tiles";

export { TILE_KEYS, type TileKey } from "./tiles";

/** The tiles the signed-in person switched off in Settings; none for the demo and anyone signed out. */
export const getHiddenTiles = cache(async (): Promise<TileKey[]> => {
  await connection();
  const state = await getAuthState();
  if (state.status !== "ok") return [];
  return readHiddenTiles(await readDb(), state.email);
});
