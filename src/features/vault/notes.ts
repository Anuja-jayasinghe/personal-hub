export const MAX_NOTE_LENGTH = 100_000;

export type VaultNote = { name: string; revision: string; body: string };

export function noteName(value: string): string | null {
  const name = value.trim().normalize("NFC");
  if (!name || name.length > 120 || /[\\/:*?"<>|#[\]{}\p{Cc}]/u.test(name) || /^[.]|[.]$/.test(name)) return null;
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name)) return null;
  return name;
}

export function linkedNotes(body: string): string[] {
  const links = [...body.matchAll(/\[\[([^\]\n#|]+)(?:[^\]\n]*)\]\]/g)]
    .map((match) => noteName(match[1]))
    .filter((name): name is string => name !== null);
  return [...new Set(links)];
}

export function vaultHref(name: string) {
  return `/vault?note=${encodeURIComponent(name)}`;
}

export const sampleNotes: VaultNote[] = [
  { name: "Welcome to Vault", revision: "", body: "# Welcome to Vault\n\nCapture ideas here and connect them as you go. Open [[Weekend plans]] for a sample checklist." },
  { name: "Weekend plans", revision: "", body: "# Weekend plans\n\n- [x] Pick a book\n- [ ] Plan the next ride\n\nBack to [[Welcome to Vault]]." },
];

export const VAULT_SEARCH_LIMIT = 48;
export const VAULT_CARD_PAGE_SIZE = 12;

export function noteExcerpt(body: string, query = "") {
  const text = body.trim().replace(/\s+/g, " ");
  const match = query ? text.toLowerCase().indexOf(query.toLowerCase()) : -1;
  const start = Math.max(0, match - 35);
  const excerpt = text.slice(start, start + 160);
  return `${start ? "…" : ""}${excerpt}${text.length > start + 160 ? "…" : ""}`;
}

export function matchesVaultNote(note: Pick<VaultNote, "name" | "body">, query: string) {
  const term = query.trim().toLowerCase();
  return note.name.toLowerCase().includes(term) || note.body.toLowerCase().includes(term);
}
