import { allows } from "@/features/people/access";
import { fileArea } from "@/features/people/file-area";
import { getAttachment } from "@/features/shared/queries";
import { getAuthState } from "@/lib/auth";
import { UUID_RE } from "@/features/shared/validation";
import { MAX_ATTACHMENT_BYTES, storageClient } from "@/lib/storage";

const coverWidths = { card: 640, hero: 1280 } as const;
const noStore = { "Cache-Control": "no-store" };

/**
 * Opens an attachment: looks it up, asks Supabase for a signed link that lasts 60 seconds, and
 * redirects to it. The bucket is private, so files are never reachable by a plain public URL, and
 * the link itself needs a signed-in, allowed user. The Documents viewer shows images and PDFs through it.
 */
export async function GET(request: Request, ctx: RouteContext<"/files/[id]">) {
  // Documents are private: only a signed-in, allowed person may open them (C61), and only when they
  // may see the section the file belongs to (S.8, C114).
  const state = await getAuthState();
  if (state.status !== "ok") return new Response("Not allowed", { status: 403, headers: { "Cache-Control": "no-store" } });

  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) return new Response("Not found", { status: 404 });

  const attachment = await getAttachment(id);
  if (!attachment) return new Response("Not found", { status: 404 });
  const area = await fileArea(attachment);
  if (!allows(state.access, area, "see")) return new Response("Not found", { status: 404, headers: noStore });

  // `?download=1` asks the browser to save the file under its hub name instead of showing it (issue #187).
  const params = new URL(request.url).searchParams;
  const download = params.get("download") === "1";
  const cover = params.get("cover");
  if (!download && (cover === "card" || cover === "hero")) {
    if (attachment.ownerType !== "vehicle" || area !== "vehicles") {
      return new Response("Not found", { status: 404, headers: noStore });
    }

    // Cover replacements receive a new attachment ID. Revalidate against the caller's
    // current access before the browser can reuse locally stored bytes.
    const etag = `"cover-v1-${id}-${cover}"`;
    const headers = { "Cache-Control": "private, no-cache", ETag: etag, Vary: "Cookie" };
    if (request.headers.get("if-none-match") === etag) {
      return new Response(null, { status: 304, headers });
    }

    if (attachment.sizeBytes <= MAX_ATTACHMENT_BYTES) {
      try {
        const { data } = await storageClient().storage.from(attachment.bucket).download(attachment.storagePath);
        if (data && data.size <= MAX_ATTACHMENT_BYTES) {
          const { default: sharp } = await import("sharp");
          const image = await sharp(await data.arrayBuffer(), { limitInputPixels: 40_000_000 })
            .rotate()
            .resize({ width: coverWidths[cover], height: coverWidths[cover], fit: "inside", withoutEnlargement: true })
            .webp({ quality: 78 })
            .toBuffer();
          return new Response(new Uint8Array(image), { headers: { ...headers, "Content-Type": "image/webp" } });
        }
      } catch {
        // If an older upload cannot be resized, the original remains available.
      }
    }
  }
  const { data, error } = await storageClient()
    .storage.from(attachment.bucket)
    .createSignedUrl(attachment.storagePath, 60, download ? { download: attachment.fileName } : undefined);
  if (error || !data) return new Response("Could not open file", { status: 502 });

  return new Response(null, {
    status: 302,
    headers: { Location: data.signedUrl, "Cache-Control": "no-store" },
  });
}
