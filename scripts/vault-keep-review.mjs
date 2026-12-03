// Read a Google Keep Takeout ZIP (unpacked locally) and print a private, counts-only review.
import { createHash } from "node:crypto";
import { join } from "node:path";
import { readdir, readFile, stat, writeFile } from "node:fs/promises";

const [directory, flag, reviewPath, ...extra] = process.argv.slice(2);
if (!directory || extra.length || (flag !== undefined && (flag !== "--review-file" || !reviewPath))) {
  console.error("Usage: node scripts/vault-keep-review.mjs '/path/to/Takeout/Keep' [--review-file /private/path/review.json]");
  process.exit(1);
}

const counts = {
  "Vault candidate": 0,
  "Task or reminder review": 0,
  "Shared note review": 0,
  "Attachment review": 0,
  "Sensitive note review": 0,
  "Archive review": 0,
  "Already in trash": 0,
  "Possible duplicate": 0,
  "Unreadable or unsupported": 0,
};
const fingerprints = new Set();
const review = [];
const entries = await readdir(directory, { withFileTypes: true });

for (const entry of entries) {
  if (!entry.isFile() || !entry.name.endsWith(".json")) continue;
  try {
    // Resolve entries through the directory selected by the user, never a path embedded in a note.
    const notePath = join(directory, entry.name);
    if ((await stat(notePath)).size > 2_000_000) throw new Error("Note is too large");
    const note = JSON.parse(await readFile(notePath, "utf8"));
    if (!note || typeof note !== "object" || Array.isArray(note) ||
        (!("textContent" in note) && !("listContent" in note) && !("attachments" in note))) {
      throw new Error("Not a Keep note");
    }

    const body = typeof note.textContent === "string" ? note.textContent : "";
    const title = typeof note.title === "string" ? note.title : "";
    const list = Array.isArray(note.listContent) ? note.listContent : [];
    const contents = [title, body, ...list.map((item) => typeof item?.text === "string" ? item.text : "")].join("\n");
    const sensitive = /(?:password|passphrase|recovery (?:key|codes?)|private key|api key|seed phrase|secret token)\s*[:=]/i.test(contents)
      || /-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(contents);

    let bucket;
    if (note.isTrashed) bucket = "Already in trash";
    else if (sensitive) bucket = "Sensitive note review";
    else if (Array.isArray(note.sharees) && note.sharees.length) bucket = "Shared note review";
    else if (note.reminders?.length) bucket = "Task or reminder review";
    else if (Array.isArray(note.attachments) && note.attachments.length) bucket = "Attachment review";
    else if (note.isArchived) bucket = "Archive review";
    else if (!contents.trim()) bucket = "Unreadable or unsupported";
    else {
      const fingerprint = createHash("sha256")
        .update(JSON.stringify([title.trim(), body.trim(), list]))
        .digest("hex");
      bucket = fingerprints.has(fingerprint) ? "Possible duplicate" : "Vault candidate";
      fingerprints.add(fingerprint);
    }
    counts[bucket]++;
    if (reviewPath) review.push({ file: entry.name, title, suggestedReview: bucket, decision: null });
  } catch {
    counts["Unreadable or unsupported"]++;
    if (reviewPath) review.push({ file: entry.name, suggestedReview: "Unreadable or unsupported", decision: null });
  }
}

if (reviewPath) {
  await writeFile(reviewPath, JSON.stringify(review, null, 2) + "\n", { flag: "wx", mode: 0o600 });
  console.log("Private review file created. It contains note titles and suggested review categories.");
}
console.table(counts);
console.log("This is a first-pass count. Review candidates manually, including Hub routing and sensitive content, before selecting notes for import.");
