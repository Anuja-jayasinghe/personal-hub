# Notes Vault pilot

Open **More → Vault** with an owner account. With no credentials configured, Hub shows read-only sample notes. The existing household notes stay in Tasks & Notes.

For a writable pilot, create a private GitHub repository for sample notes and commit `notes/.gitkeep` to its default branch. Use a fine-grained credential with Contents read/write for that repository only. Set `VAULT_GITHUB_REPO` to `owner/repository` and put `VAULT_GITHUB_TOKEN` in the server environment. Keep the production vault and its credentials out of Vercel Preview.

Hub lists Markdown files directly inside `notes/`. Filenames are note titles. Use plain Markdown checklists and Obsidian `[[Note title]]` links. Hub searches titles and shows linked notes. The pilot does not import attachments or nested folders.

To verify the workflow:

1. Open the staging preview from the iPhone Home Screen and save a sample note.
2. Clone the same repo into Obsidian, add a wiki link between two notes, and commit and push the edit.
3. Reopen that note in Hub and check the edit. In Obsidian, check the link in Graph view.
4. Open a note in Hub, change it in Obsidian and push, then try saving the older Hub draft. Confirm Hub reports the conflict and keeps the draft visible.
5. Try the same Vault route while signed out and as a non-owner. Neither should see the notes.

Drafts live in the open editor tab. Keep it open when comparing a conflict. Use the sample vault until the phone and desktop workflow passes before importing your Keep export.
