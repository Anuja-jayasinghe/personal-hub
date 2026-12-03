<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Staging and releases

- Merge ordinary changes into `staging` and review the combined Vercel preview. Use a separate staging-to-main PR for production.
- Choose versions by user impact. Use a patch for fixes, performance, polish, and reliability work on existing features. Use a minor version for a new usable capability, such as the Obsidian Vault. Use a major version for a breaking change to a supported interface or workflow.
- Batch changes that are ready together. The number of PRs and the size of a version number do not determine the next version. When Conventional Commits would select a different bump, use release-please's `Release-As` commit footer to set the agreed version.
- When staging is stable, proactively propose a release to the owner. Include the proposed version, changes, preview link, check results, and remaining manual verification. Confirm the owner has approved production before merging the release PR. After deployment, verify the live checks and the published version.
