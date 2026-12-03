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
