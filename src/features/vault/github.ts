import "server-only";
import { MAX_NOTE_LENGTH, noteName, type VaultNote } from "./notes";

export function vaultConfig() {
  // Keep real notes out of PR previews. Preview credentials must explicitly point at a sample vault.
  const repo = process.env.VAULT_GITHUB_REPO?.trim();
  const token = process.env.VAULT_GITHUB_TOKEN?.trim();
  if (!repo || !token || !/^[a-z\d-]+\/[a-z\d_.-]+$/i.test(repo)) return null;
  return { repo, token };
}

type Config = NonNullable<ReturnType<typeof vaultConfig>>;

function repositoryRequest(config: Config, path = "", body?: object) {
  return fetch(`https://api.github.com/repos/${config.repo}${path}`, {
    method: body ? "PUT" : "GET",
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${config.token}`,
      "Content-Type": "application/json",
      "X-GitHub-Api-Version": "2022-11-28",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
}

function contents(config: Config, name?: string, body?: object) {
  const path = name === undefined ? "notes" : `notes/${encodeURIComponent(name)}.md`;
  return repositoryRequest(config, `/contents/${path}`, body);
}

export async function listVaultNotes(config: Config): Promise<string[]> {
  const response = await contents(config);
  // Provision with notes/.gitkeep. A 404 can also mean the token lacks access.
  if (!response.ok) throw new Error("Could not list Vault notes");
  const entries = await response.json() as { name: string; type: string }[];
  if (!Array.isArray(entries)) throw new Error("The Vault notes directory is unavailable");
  return entries.flatMap(({ name, type }) => {
    const stem = name.slice(0, -3);
    return type === "file" && name.endsWith(".md") && noteName(stem) === stem ? [stem] : [];
  });
}

export async function readVaultNote(config: Config, name: string): Promise<VaultNote | null> {
  if (noteName(name) !== name) return null;
  const response = await contents(config, name);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Could not open this note");
  const data = await response.json() as { type: string; encoding: string; size: number; content: string; sha: string };
  if (data.type !== "file" || data.encoding !== "base64" || data.size > MAX_NOTE_LENGTH * 4) throw new Error("This note is too large or unsupported");
  return { name, revision: data.sha, body: Buffer.from(data.content, "base64").toString("utf8") };
}

export async function writeVaultNote(config: Config, name: string, revision: string, body: string) {
  const metadata = await repositoryRequest(config);
  if (!metadata.ok || (await metadata.json()).visibility !== "private") return "error";

  const response = await contents(config, name, {
    message: revision ? "Update Vault note" : "Add Vault note",
    content: Buffer.from(body).toString("base64"),
    ...(revision ? { sha: revision } : {}),
  });
  if (response.ok) return "saved";
  if (response.status === 409 || response.status === 422 || response.status === 404) {
    const latest = await readVaultNote(config, name);
    if ((latest?.revision ?? "") !== revision) return "conflict";
  }
  return "error";
}

/** Bound concurrent requests for the small pilot. Larger imports need a repository snapshot index. */
export async function readVaultCards(config: Config, names: string[]) {
  const notes: VaultNote[] = [];
  let incomplete = false;
  for (let offset = 0; offset < names.length; offset += 6) {
    const batch = await Promise.allSettled(names.slice(offset, offset + 6).map((name) => readVaultNote(config, name)));
    for (const result of batch) {
      if (result.status === "fulfilled" && result.value) notes.push(result.value);
      else incomplete = true;
    }
  }
  return { notes, incomplete };
}
