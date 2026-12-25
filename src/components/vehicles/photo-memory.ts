import type { Checklist } from "@/features/vehicles/checklist";
import type { PaperContext } from "@/features/vehicles/paper-flow";
import type { PageOutline } from "@/features/vehicles/page-outline";
import type { HeroText } from "./hero-words";
import type { DrawnVehicle } from "./vehicle-drawing";

/**
 * The vehicle photos this tab has already shown (C439). The list's photo is carried into the vehicle's page
 * and back, so nothing is blank or drawn again while the next picture loads. It lives in memory only and is
 * gone with the tab; every request for a file is still checked by the server.
 */
const photos = new Map<string, HTMLImageElement>();
const coming = new Map<string, Promise<HTMLImageElement>>();
const byPath = new Map<string, VehicleNote>();

const size = (image: HTMLImageElement) => Math.max(image.naturalWidth, image.naturalHeight);

/** The photo's address: `card` for the list, `hero` for the vehicle's own page. */
export const photoSrc = (id: string, variant: "card" | "hero") => `/files/${id}?cover=${variant}`;

/** The best copy shown so far. */
export const keptPhoto = (id: string | null | undefined) => (id ? (photos.get(id) ?? null) : null);
/** Whether a copy is the large one (the list's is 640 at most), so nothing better has to be fetched. */
export const isLarge = (image: HTMLImageElement) => size(image) > 640;

export function keepPhoto(id: string, image: HTMLImageElement) {
  const before = photos.get(id);
  if (size(image) > (before ? size(before) : 0)) photos.set(id, image);
}

/** Starts on the large photo as soon as someone points at the card, before the click lands. */
export function fetchLarge(id: string) {
  const kept = photos.get(id);
  if (coming.has(id) || (kept && isLarge(kept))) return;
  const image = new Image();
  image.fetchPriority = "high";
  image.src = photoSrc(id, "hero");
  const arrival = image.decode().then(() => {
    keepPhoto(id, image);
    return image;
  });
  coming.set(id, arrival);
  arrival.catch(() => {}).finally(() => coming.delete(id));
}
export const comingPhoto = (id: string) => coming.get(id) ?? null;

/** What the list, or an earlier visit, already knows about a vehicle's page, so its loading screen can show it at once (C444). */
export type VehicleNote = {
  /** The photo's id, null for a vehicle without one. */
  photo: string | null;
  drawn: DrawnVehicle;
  words: HeroText;
  facts: [term: string, value: string | null][];
  outline: PageOutline;
  /** The checklist of a vehicle still being set up, and the quiet line of one with nothing recorded. */
  setup: { checklist: Checklist; ctx: PaperContext; sample: boolean } | null;
  footnote: string | null;
  /** What this person's page has: the Documents tab and the buttons. */
  has: { documents: boolean; manage: boolean; add: boolean; km: boolean };
};
export const noteVehicle = (path: string, note: VehicleNote) => void byPath.set(path, note);
export const noteOn = (path: string) => byPath.get(path);

/** What a card of the list says about its vehicle, but for what is due. */
export type VehicleTile = { photo: string | null; drawn: DrawnVehicle; name: string; plate: string | null; line: string };
let lastTiles: VehicleTile[] | null = null;
/** The list this tab showed last (not the archived ones), so that it stands there at once the next time. */
export const keepTiles = (tiles: VehicleTile[]) => void (lastTiles = tiles);
export const keptTiles = () => lastTiles;
