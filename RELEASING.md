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

### Received cheques (issue #178)

Before merging the cheques feature into `staging`, apply migrations `0021` through `0027` in that order
with `pnpm db:migrate` against the configured database. The preview shares the live database; its page,
reminder loader and notification planner read `cheques` as soon as the new code deploys. The migrations
create the owner-only table, prevent concurrent uploads from taking the same photo or return CRN slot, enforce valid lifecycle dates, and remove the unused cheque number column. They were applied to the shared database on 8 December 2026 after verified backups; the cheque table was empty before the column was removed.

On the PR preview, check an owner at phone and desktop widths: create dated, undated and blank disposable cheques; attach front/back images; record a deposit and return; attach a private return CRN; settle and realise; inspect the archive; correct a status and remove the test records. Also verify that a shared
person with broad section access cannot open `/cheques` or a copied cheque-photo or return-CRN link. Check the
staging branch preview again after merging and before proposing the 1.1.0 production release.
The cheque RC follows [the lifecycle spec](docs/cheques-lifecycle.md): dated, undated and signed blank cheques; deposited awaiting result; realised, bounced, unrealised and settled outcomes; private return CRN; completed archive. Automatic deletion remains undecided in issue #300. Confirm the combined release scope and owner approval before opening a `staging` to `main` PR.
Merge this feature PR with **Create a merge commit**: the owner-requested December 4, 5 and 7
commit history has explicit retrospective footers and must stay visible in `staging` and `main`.

Migration `0028_cool_avengers.sql` adds the returned-to-issuer and discarded/lost outcomes for blank cheques. It was applied to the shared database on 9 December 2026 after a verified backup; the five existing blank-cheque records remained intact and row-level security stayed enabled. The three-dot card menu and write-and-deposit flow still need signed-in preview review before the next production release.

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
