import { afterEach, expect, it, vi } from "vitest";
import { linkedNotes, matchesVaultNote, noteExcerpt, noteName } from "./notes";

vi.mock("server-only", () => ({}));
import { writeVaultNote } from "./github";

const config = { repo: "example/vault", token: "test-only" };
const revision = "a".repeat(40);

afterEach(() => vi.unstubAllGlobals());

it("preserves links and blocks unsafe file names", () => {
  expect(noteName("../private")).toBeNull();
  expect(noteName("Notes\\Other")).toBeNull();
  expect(noteName("CON")).toBeNull();
  expect(linkedNotes("[[House]] and [[House#Kitchen|the kitchen]] and [[Weekend plans]]")).toEqual(["House", "Weekend plans"]);
});

it("saves the Markdown against the original revision", async () => {
  const fetch = vi.fn().mockResolvedValueOnce(Response.json({ visibility: "private" }))
    .mockResolvedValueOnce(new Response(null, { status: 200 }));
  vi.stubGlobal("fetch", fetch);
  expect(await writeVaultNote(config, "Weekend plans", revision, "- [ ] Pack\n[[Bike]]")).toBe("saved");
  const [url, request] = fetch.mock.calls[1];
  expect(url).toBe("https://api.github.com/repos/example/vault/contents/notes/Weekend%20plans.md");
  expect(JSON.parse(request.body)).toMatchObject({ sha: revision, content: Buffer.from("- [ ] Pack\n[[Bike]]").toString("base64") });
});

it("reports an old revision as a conflict without retrying the write", async () => {
  const fetch = vi.fn().mockResolvedValueOnce(Response.json({ visibility: "private" }))
    .mockResolvedValueOnce(new Response(null, { status: 409 }))
    .mockResolvedValueOnce(Response.json({ type: "file", encoding: "base64", size: 4, content: "bm90ZQ==", sha: "b".repeat(40) }));
  vi.stubGlobal("fetch", fetch);
  expect(await writeVaultNote(config, "Weekend plans", revision, "My draft")).toBe("conflict");
  expect(fetch.mock.calls.map(([, options]) => options.method)).toEqual(["GET", "PUT", "GET"]);
});

it("refuses to write to a public repository", async () => {
  const fetch = vi.fn().mockResolvedValue(Response.json({ visibility: "public" }));
  vi.stubGlobal("fetch", fetch);
  expect(await writeVaultNote(config, "Weekend plans", "", "Private draft")).toBe("error");
  expect(fetch).toHaveBeenCalledTimes(1);
});

it("finds a phrase in the note body and shows the matching excerpt", () => {
  const note = { name: "Weekend plans", body: `${"Before ".repeat(35)}bring the tire pump` };
  expect(matchesVaultNote(note, "TIRE PUMP")).toBe(true);
  expect(noteExcerpt(note.body, "tire pump")).toContain("bring the tire pump");
  expect(matchesVaultNote(note, "road trip")).toBe(false);
});
