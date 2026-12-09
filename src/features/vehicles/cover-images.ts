import "server-only";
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
