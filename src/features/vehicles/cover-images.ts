import "server-only";
import { unstable_cache } from "next/cache";
import { after } from "next/server";
import type { Attachment } from "@/db/schema";
import { MAX_ATTACHMENT_BYTES, storageClient } from "@/lib/storage";

const widths = { card: 640, hero: 1280 } as const;
export type CoverVariant = keyof typeof widths;

const maxCachedCovers = 64;
const maxCachedBytesPerCover = 2 * 1024 * 1024;
const resized = new Map<string, Uint8Array<ArrayBuffer>>();
const inFlight = new Map<string, Promise<Uint8Array<ArrayBuffer> | null>>();

type CoverSource = Pick<Attachment, "id" | "bucket" | "storagePath" | "sizeBytes">;

async function resizeCover(attachment: CoverSource, variant: CoverVariant) {
  if (attachment.sizeBytes > MAX_ATTACHMENT_BYTES) return null;
  try {
    const { data } = await storageClient().storage.from(attachment.bucket)
      .download(attachment.storagePath, {}, { signal: AbortSignal.timeout(5_000) });
    if (!data || data.size > MAX_ATTACHMENT_BYTES) return null;
    const { default: sharp } = await import("sharp");
    const width = widths[variant];
    return new Uint8Array(await sharp(await data.arrayBuffer(), { limitInputPixels: 40_000_000 })
      .rotate()
      .resize({ width, height: width, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 78 })
      .toBuffer());
  } catch {
    // The caller can still serve the original if an older upload cannot be resized.
    return null;
  }
}

/** Reuse image bytes within this server instance. Call only after checking current access. */
export async function getCoverImage(attachment: CoverSource, variant: CoverVariant) {
  const key = JSON.stringify([attachment.id, attachment.bucket, attachment.storagePath, variant]);
  const cached = resized.get(key);
  if (cached) {
    resized.delete(key);
    resized.set(key, cached);
    return { image: cached, source: "cache" };
  }
  const pending = inFlight.get(key);
  if (pending) return { image: await pending, source: "shared" };

  const request = resizeCover(attachment, variant);
  inFlight.set(key, request);
  try {
    const image = await request;
    if (image && image.byteLength <= maxCachedBytesPerCover) {
      if (resized.size >= maxCachedCovers) {
        const oldest = resized.keys().next().value;
        if (oldest !== undefined) resized.delete(oldest);
      }
      resized.set(key, image);
    }
    return { image, source: "resize" };
  } finally {
    inFlight.delete(key);
  }
}

/** What a page needs to draw a cover before the photo itself arrives (C439). */
export type CoverPreview = { /** A very small copy, as a data address. */ tiny: string; /** Width over height. */ ratio: number };
type CoverSet = { card: Uint8Array<ArrayBuffer>; hero: Uint8Array<ArrayBuffer>; preview: CoverPreview };

/** One download of the original makes every size a page needs. Throws, so that a failure is never kept. */
async function makeCoverSet(bucket: string, storagePath: string) {
  const { data } = await storageClient().storage.from(bucket).download(storagePath, {}, { signal: AbortSignal.timeout(5_000) });
  if (!data || data.size > MAX_ATTACHMENT_BYTES) throw new Error("Cover not available");
  const { default: sharp } = await import("sharp");
  const original = Buffer.from(await data.arrayBuffer());
  const inside = (size: number, quality: number) => sharp(original, { limitInputPixels: 40_000_000 })
    .rotate()
    .resize({ width: size, height: size, fit: "inside", withoutEnlargement: true })
    .webp({ quality })
    .toBuffer({ resolveWithObject: true });
  const [card, hero, tiny] = await Promise.all([inside(widths.card, 78), inside(widths.hero, 78), inside(16, 40)]);
  return {
    card: card.data.toString("base64"),
    hero: hero.data.toString("base64"),
    tiny: tiny.data.toString("base64"),
    ratio: hero.info.width / hero.info.height,
  };
}

// Kept by Next's own cache, which outlives a restart and a new version. A replaced photo has a new path, so an entry never goes stale.
const keptCoverSet = unstable_cache(makeCoverSet, ["vehicle-cover-set-v1"], { revalidate: 30 * 24 * 60 * 60 });

const coverSets = new Map<string, CoverSet>();
const coverSetsInFlight = new Map<string, Promise<CoverSet | null>>();

async function loadCoverSet(cover: CoverSource): Promise<CoverSet | null> {
  if (cover.sizeBytes > MAX_ATTACHMENT_BYTES) return null;
  try {
    const kept = await keptCoverSet(cover.bucket, cover.storagePath);
    const set = {
      card: new Uint8Array(Buffer.from(kept.card, "base64")),
      hero: new Uint8Array(Buffer.from(kept.hero, "base64")),
      preview: { tiny: `data:image/webp;base64,${kept.tiny}`, ratio: kept.ratio },
    };
    if (coverSets.size >= maxCachedCovers) {
      const oldest = coverSets.keys().next().value;
      if (oldest !== undefined) coverSets.delete(oldest);
    }
    coverSets.set(cover.id, set);
    return set;
  } catch {
    // The caller can still serve the original if an older upload cannot be resized.
    return null;
  }
}

/** Every size of a vehicle's cover photo. Call only after checking current access. */
export async function getCoverSet(cover: CoverSource): Promise<{ set: CoverSet | null; source: "cache" | "shared" | "load" }> {
  const cached = coverSets.get(cover.id);
  if (cached) return { set: cached, source: "cache" };
  const pending = coverSetsInFlight.get(cover.id);
  if (pending) return { set: await pending, source: "shared" };
  const request = loadCoverSet(cover);
  coverSetsInFlight.set(cover.id, request);
  try {
    return { set: await request, source: "load" };
  } finally {
    coverSetsInFlight.delete(cover.id);
  }
}

/** How long a page waits for its previews: a kept one arrives well within this, a first download does not. */
const PREVIEW_WAIT_MS = 120;

/**
 * The previews that are ready, by attachment id. It also starts preparing every cover, so the photos are
 * ready, or nearly, when the browser asks for them. Call only on a page whose access has been checked.
 */
export async function coverPreviews(covers: CoverSource[]): Promise<Map<string, CoverPreview>> {
  const ready = new Map<string, CoverPreview>();
  if (covers.length === 0) return ready;
  const all = Promise.all(covers.map(async (cover) => {
    const { set } = await getCoverSet(cover);
    if (set) ready.set(cover.id, set.preview);
  }));
  after(() => all); // finish the work even when the page is sent first
  await Promise.race([all, new Promise((done) => setTimeout(done, PREVIEW_WAIT_MS))]);
  return new Map(ready);
}
