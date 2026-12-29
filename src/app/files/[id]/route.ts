import { allowsSourceArea, isOwnerOnlyOwner } from "@/features/people/access";
import { fileArea } from "@/features/people/file-area";
import { getAttachment } from "@/features/shared/queries";
import { getAuthState } from "@/lib/auth";
import { UUID_RE } from "@/features/shared/validation";
import { getCoverImage, getCoverSet } from "@/features/vehicles/cover-images";
import { canSeeWarranty } from "@/features/warranties/queries";
import { storageClient } from "@/lib/storage";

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
  if (state.status !== "ok") return new Response("Not allowed", { status: 403, headers: noStore });

  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) return new Response("Not found", { status: 404, headers: noStore });

  const attachment = await getAttachment(id);
  if (!attachment) return new Response("Not found", { status: 404, headers: noStore });
  // A cheque's photos are money: owners only, whatever sections a person has (issue #178, C158).
  if (isOwnerOnlyOwner(attachment.ownerType) && !state.access.owner) {
    return new Response("Not found", { status: 404, headers: noStore });
  }
  // A private item's receipt and warranty card are the owners' alone, whatever sections a person has.
  if (attachment.ownerType === "warranty" && !(await canSeeWarranty(attachment.ownerId, state.access))) {
    return new Response("Not found", { status: 404, headers: noStore });
  }
  const area = await fileArea(attachment);
  if (!allowsSourceArea(state.access, area)) return new Response("Not found", { status: 404, headers: noStore });

  // `?download=1` asks the browser to save the file under its hub name instead of showing it (issue #187).
  const params = new URL(request.url).searchParams;
  const download = params.get("download") === "1";
  const cover = params.get("cover");
  // Warranty papers skip the resized, browser-cached copy: a receipt must stay readable, and an item made
  // private must stop showing at once.
  if (!download && !cover && attachment.ownerType !== "warranty" && attachment.mimeType.startsWith("image/")) {
    // Private image responses are cacheable only in this browser, after current access has been checked.
    const variant = cover === "hero" ? "hero" : "card";
    const etag = `"private-image-v1-${id}-${variant}"`;
    const headers = { "Cache-Control": "private, max-age=3600, stale-while-revalidate=86400", ETag: etag, Vary: "Cookie" };
    if (request.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers });
    const started = performance.now();
    const { image, source } = await getCoverImage(attachment, variant);
    if (image) return new Response(image, { headers: { ...headers, "Content-Type": "image/webp", "Server-Timing": `private-image-${source};dur=${Math.round(performance.now() - started)}` } });
  }
  if (!download && (cover === "card" || cover === "hero")) {
    if (attachment.ownerType !== "vehicle" || area !== "vehicles") {
      return new Response("Not found", { status: 404, headers: noStore });
    }

    // A replaced cover gets a new attachment ID, so a kept copy is never the wrong photo. The owner allows this
    // browser to reuse it for one hour without asking (C440); after that the caller's current access is checked again.
    // No `Vary: Cookie`: the sign-in cookie changes every minute, and Safari would then never reuse the copy.
    const etag = `"cover-v1-${id}-${cover}"`;
    const headers = { "Cache-Control": "private, max-age=3600", ETag: etag };
    if (request.headers.get("if-none-match") === etag) {
      return new Response(null, { status: 304, headers });
    }

    const started = performance.now();
    const { set, source } = await getCoverSet(attachment);
    if (set) {
      return new Response(set[cover], { headers: {
        ...headers,
        "Content-Type": "image/webp",
        "Server-Timing": `cover-${source};dur=${Math.round(performance.now() - started)}`,
      } });
    }
  }
  const { data, error } = await storageClient()
    .storage.from(attachment.bucket)
    .createSignedUrl(attachment.storagePath, 60, download ? { download: attachment.fileName } : undefined);
  if (error || !data) return new Response("Could not open file", { status: 502, headers: noStore });

  return new Response(null, {
    status: 302,
    headers: { Location: data.signedUrl, ...noStore },
  });
}
