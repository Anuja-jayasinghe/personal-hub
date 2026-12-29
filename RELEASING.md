# Staging and releases

`main` is the production branch for `hub.anujajay.com`. `staging` is the long-lived integration branch and
Vercel Preview. A merge into `staging` updates the preview; a merge into `main` deploys the live site.

## Collect changes

1. Start feature branches from the latest `staging` and open PRs **to `staging`**. Use a Conventional Commit
   title such as `fix(bills): make due dates clearer`. The PR gets its own Vercel preview.
2. Review the PR preview and wait for the required CI checks. Squash-merge a finished feature PR into
   `staging`. Repeat for as many changes as belong in the next release.
3. Review the combined build at the **branch preview URL** for `staging` (the Vercel deployment page shows it).
   This address stays the same as staging advances; a commit preview URL identifies one exact build.

The preview is protected by Vercel Authentication. It uses Clerk's development keys, but it currently reads
and writes the **live Supabase database and private file storage**. The signed-out sample data is suitable for
visual review. Use labelled disposable TEST rows for any signed-in write test and remove them afterward.
Do not treat the preview as an isolated data sandbox.

## Keep the outgoing version

For a release that changes how the hub looks, or a new major version (C475). Other releases need nothing extra: the
tag, the release page and the changelog keep them.

**Before the release**

1. Picture the new version from `staging`: `pnpm history:pictures v3.0.0=staging`. It opens the signed-out demo, so only
   made-up data is shown. Look at every picture in `docs/history/v3.0.0/` before committing it. The outgoing version
   was pictured the same way when it was released; if it was not, picture it from its tag:
   `pnpm history:pictures v2.4.1`.
2. Add the version to [`docs/HISTORY.md`](docs/HISTORY.md): what was added, what changed, what left. Point the README's
   pictures and its Status section at the new version, and check the other documents for things that are no longer true.
3. For a new major version, keep the last code of the old one on a branch: `archive/2.x`, made from its last tag, with
   one commit that says so in its README and turns off Vercel deployments in its `vercel.json`
   (`"git": { "deploymentEnabled": false }`). Never merge, change or deploy it afterwards. The tag stays the exact copy.
4. Give the outgoing version's release page a title and a short summary above its generated notes.
5. Open a milestone named after the new version, without the `v`, and put the work for it there from the start.

**After the release**

6. Write a title and summary on the new release page, above the notes release-please made, with a link to
   `docs/HISTORY.md`.
7. Close the milestone.

Old tags, release pages and pictures are never moved, renamed or deleted.
The one exception is `v2.0.0`, moved once on its release day with the owner's yes (C479).

## Publish the batch

1. Check that the latest staging preview is ready, the CI checks are green, and any database migration needed
   by the batch has a safe deployment order. Review the combined UI at phone and desktop widths.
2. Open a PR **from `staging` to `main`**. List the included feature PRs and migration steps in its body. Keep
   its title Conventional, for example `feat: release the staged household improvements`.
3. Merge this PR with **Create a merge commit** after review. Do not squash the batch: the individual staged
   Conventional Commit messages must remain in `main` for release-please's version and changelog calculation.
   `main` then triggers a Vercel production deployment. The successful deployment triggers the live Playwright
   test. Review both results.
4. Release-please opens or updates its version PR on `main`. Review its proposed changelog and merge that PR
   when its notes and version are right; this creates the GitHub tag and release. The version PR also deploys
   its metadata change to production.
5. Bring `main` back into `staging` through a PR **from `main` to `staging`**, using a merge commit. This keeps
   the release version and ancestry in sync without rewriting the staging branch. Continue collecting the
   next batch.

For a critical hotfix that cannot wait for the next batch, open a PR directly to `main`; it will deploy on
merge. Then sync `main` back to `staging` before continuing. The regular release path remains through staging.
