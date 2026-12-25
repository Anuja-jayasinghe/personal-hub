/**
 * The vehicle photos this tab has already shown (C439). The list's photo is carried into the vehicle's page
 * and back, so nothing is blank or drawn again while the next picture loads. It lives in memory only and is
 * gone with the tab; every request for a file is still checked by the server.
 */
const photos = new Map<string, HTMLImageElement>();
const coming = new Map<string, Promise<HTMLImageElement>>();
const byPath = new Map<string, string | null>();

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

/** Which photo belongs to which page, so its loading screen can show it: null is a vehicle without one. */
export const noteVehicle = (path: string, photo: string | null) => void byPath.set(path, photo);
export const photoOn = (path: string) => byPath.get(path);
