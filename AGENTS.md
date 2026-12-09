<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Product rules and specs

- Before changing product behavior, read [`CORE_RULES.md`](CORE_RULES.md) and the relevant feature spec and decision entries. The decision log is historical: a later confirmed decision supersedes an earlier one.
- If the current rule is unclear or documents conflict, stop the dependent behavior change and record the question in [`docs/RULES_GOVERNANCE.md`](docs/RULES_GOVERNANCE.md) for the owner. Do not infer product behavior from code alone.
- Update the feature spec and its acceptance examples in the same pull request as any approved behavior change. Record new or superseding owner decisions in `DECISIONS.md`; update `CORE_RULES.md` when a cross-feature invariant changes.
- Pull requests that affect product behavior include a short “Rules affected” note and state what was verified and what remains unverified.

## Staging and releases

- Merge ordinary changes into `staging` and review the combined Vercel preview. Use a separate staging-to-main PR for production.
- Choose versions by user impact. Use a patch for fixes, performance, polish, and reliability work on existing features. Use a minor version for a new usable capability. Use a major version for a breaking change to a supported interface or workflow.
- Batch changes that are ready together. The number of PRs and the size of a version number do not determine the next version. When Conventional Commits would select a different bump, use release-please's `Release-As` commit footer to set the agreed version.
- When staging is stable, proactively propose a release to the owner. Include the proposed version, changes, preview link, check results, and remaining manual verification. Confirm the owner has approved production before merging the release PR. After deployment, verify the live checks and the published version.
