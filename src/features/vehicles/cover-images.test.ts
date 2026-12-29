import sharp from "sharp";
import { beforeEach, expect, it, vi } from "vitest";

const { download, afterwards } = vi.hoisted(() => ({ download: vi.fn(), afterwards: [] as Promise<unknown>[] }));
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ unstable_cache: (make: unknown) => make }));
vi.mock("next/server", () => ({ after: (work: () => Promise<unknown>) => void afterwards.push(work()) }));
vi.mock("@/lib/storage", () => ({
  MAX_ATTACHMENT_BYTES: 10 * 1024 * 1024,
  storageClient: () => ({ storage: { from: () => ({ download }) } }),
}));

import { coverPreviews, getCoverSet } from "./cover-images";

const cover = (id: string, sizeBytes = 1000) => ({ id, bucket: "attachments", storagePath: `vehicle/${id}.jpg`, sizeBytes });
const photo = async () => ({ data: new Blob([new Uint8Array(await sharp({ create: { width: 1050, height: 1400, channels: 3, background: "teal" } }).jpeg().toBuffer())]) });
const settle = () => Promise.all(afterwards);

beforeEach(() => {
  download.mockReset();
  afterwards.length = 0;
});

it("makes every size from one download", async () => {
  download.mockImplementation(photo);
  const [a, b] = await Promise.all([getCoverSet(cover("one")), getCoverSet(cover("one"))]);
  expect([a.source, b.source]).toEqual(["load", "shared"]);
  expect(await sharp(a.set!.card).metadata()).toMatchObject({ format: "webp", width: 480, height: 640 });
  expect(await sharp(a.set!.hero).metadata()).toMatchObject({ format: "webp", width: 960, height: 1280 });
  expect(a.set!.preview.ratio).toBe(0.75);
  expect(a.set!.preview.tiny).toMatch(/^data:image\/webp;base64,/);
  expect(a.set!.preview.tiny.length).toBeLessThan(600);
  expect((await getCoverSet(cover("one"))).source).toBe("cache");
  expect(download).toHaveBeenCalledTimes(1);
});

it("does not hold the page back for a photo that is not prepared yet, and finishes preparing it", async () => {
  let arrive = () => {};
  const arrival = new Promise<void>((done) => (arrive = done));
  download.mockImplementation(async () => {
    await arrival;
    return photo();
  });
  expect((await coverPreviews([cover("slow")])).size).toBe(0);
  arrive();
  await settle();
  expect([...(await coverPreviews([cover("slow")])).keys()]).toEqual(["slow"]);
  expect(download).toHaveBeenCalledTimes(1);
});

it("leaves out a photo that cannot be prepared and tries it again next time", async () => {
  download.mockResolvedValueOnce({ data: null }).mockImplementation(photo);
  expect((await coverPreviews([cover("broken")])).size).toBe(0);
  await settle();
  expect((await getCoverSet(cover("broken"))).set).not.toBeNull();
  expect((await getCoverSet(cover("huge", 11 * 1024 * 1024))).set).toBeNull();
});
