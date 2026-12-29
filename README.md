> [!IMPORTANT]
> **This branch is an archive.** It holds the hub as it was at 1.2.1, the last release before the 2.0 redesign. Nothing
> here is changed, merged or deployed. This note and the setting that turns deployments off are the only differences from
> the release: the exact copy is the tag [`v1.2.1`](https://github.com/Anuja-jayasinghe/personal-hub/tree/v1.2.1). The hub
> as it is today is on [`main`](https://github.com/Anuja-jayasinghe/personal-hub).

<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="design/brand/logo/png/lockup-horizontal-dark.png">
  <img alt="hub" src="design/brand/logo/png/lockup-horizontal-light.png" width="360">
</picture>

**One private place to keep on top of the house.**

Two electricity meters on a slab tariff, the bills that come back every month, the vehicles and their
renewals, and one list of everything that is due. Built for one household in Sri Lanka, by one person.

[**Live demo**](https://hub.anujajay.com) · [**Core rules**](CORE_RULES.md) · [**Rules plan**](docs/RULES_GOVERNANCE.md) · [**Changelog**](CHANGELOG.md) · [**Plan**](PLAN.md) · [**Decisions**](DECISIONS.md) · [**Design**](DESIGN.md) · [**Hosting**](HOSTING.md)

<br>

[![Latest release](https://img.shields.io/github/v/release/Anuja-jayasinghe/personal-hub?include_prereleases&sort=semver&style=flat-square&label=release&color=4388F5)](https://github.com/Anuja-jayasinghe/personal-hub/releases)
[![Released](https://img.shields.io/github/release-date-pre/Anuja-jayasinghe/personal-hub?style=flat-square&label=released&color=4388F5)](https://github.com/Anuja-jayasinghe/personal-hub/releases)
[![Last commit](https://img.shields.io/github/last-commit/Anuja-jayasinghe/personal-hub?style=flat-square&color=4388F5)](https://github.com/Anuja-jayasinghe/personal-hub/commits/main)
[![CI](https://github.com/Anuja-jayasinghe/personal-hub/actions/workflows/ci.yml/badge.svg)](https://github.com/Anuja-jayasinghe/personal-hub/actions/workflows/ci.yml)
[![Live e2e](https://github.com/Anuja-jayasinghe/personal-hub/actions/workflows/e2e-live.yml/badge.svg)](https://github.com/Anuja-jayasinghe/personal-hub/actions/workflows/e2e-live.yml)
[![License](https://img.shields.io/github/license/Anuja-jayasinghe/personal-hub?style=flat-square&color=4388F5)](LICENSE)

![Next.js](https://img.shields.io/github/package-json/dependency-version/Anuja-jayasinghe/personal-hub/next?style=flat-square&label=Next.js&logo=nextdotjs&logoColor=white&color=000000)
![React](https://img.shields.io/github/package-json/dependency-version/Anuja-jayasinghe/personal-hub/react?style=flat-square&label=React&logo=react&logoColor=white&color=149ECA)
![TypeScript](https://img.shields.io/github/package-json/dependency-version/Anuja-jayasinghe/personal-hub/dev/typescript?style=flat-square&label=TypeScript&logo=typescript&logoColor=white&color=3178C6)
![Tailwind CSS](https://img.shields.io/github/package-json/dependency-version/Anuja-jayasinghe/personal-hub/dev/tailwindcss?style=flat-square&label=Tailwind&logo=tailwindcss&logoColor=white&color=06B6D4)
![Supabase](https://img.shields.io/badge/Supabase-Postgres-3FCF8E?style=flat-square&logo=supabase&logoColor=white)
![Clerk](https://img.shields.io/badge/Clerk-login-6C47FF?style=flat-square&logo=clerk&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-Singapore-000000?style=flat-square&logo=vercel&logoColor=white)

</div>

---

> [!NOTE]
> This is a personal app, not a product. There is nothing to install: the code is public so it can be read,
> and [the live site](https://hub.anujajay.com) opens a **demo with made-up data** for anyone who is not signed in.

<div align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/hub-map-dark.svg">
  <img alt="hub at the centre of electricity, bills, vehicles, reminders, tasks and notes" src="docs/readme/hub-map-light.svg" width="760">
</picture>
</div>

## Why it exists

Running a house means keeping a lot of small things in your head: which meter the house is on this month,
when the water bill is due, whether the car's insurance runs out before the licence does. Each of them is
easy. Together they slip.

hub keeps them in one place, shows what needs you next, and shares the right parts with the people who help:
someone can add meter readings without ever seeing the bills.

## A look around

<table>
  <tr>
    <td width="50%"><img alt="Home: both meters, what needs you next, and the next 30 days" src="docs/readme/demo-home.png"></td>
    <td width="50%"><img alt="Electricity: one instrument per meter with the slab limits" src="docs/readme/demo-elec.png"></td>
  </tr>
  <tr>
    <td align="center"><sub><b>Home</b>: both meters, what needs you next, the next 30 days</sub></td>
    <td align="center"><sub><b>Electricity</b>: one instrument per meter, the slab limits on the dial</sub></td>
  </tr>
  <tr>
    <td><img alt="A vehicle: the plate, the next renewal and every renewal as a countdown" src="docs/readme/demo-vehicle.png"></td>
    <td><img alt="Bills: what to pay now, the next 60 days and monthly commitments" src="docs/readme/demo-bills.png"></td>
  </tr>
  <tr>
    <td align="center"><sub><b>A vehicle</b>: the plate in the address, renewals as countdowns</sub></td>
    <td align="center"><sub><b>Bills</b>: what to pay now, the next 60 days, the monthly total</sub></td>
  </tr>
</table>

<sub>Screenshots from the live demo. Every name, plate, account and amount in them is made up.</sub>

## The rule everything is built around

The house has **two electricity meters**, and the price per unit jumps after **120 units** in a billing
cycle. So one meter should stay at 120 or below, while the other is allowed up to **180**. The first meter to
cross 120 becomes the one that may run high, and the house is switched to whichever meter is "live".

Every screen in the Electricity part answers one question: *which meter should the house be on right now,
and how much room is left?* The limits are editable in Settings, because tariffs change.

<div align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/slab-rule-dark.svg">
  <img alt="two meters: one stays under 120 units, the other may run to 180" src="docs/readme/slab-rule-light.svg" width="720">
</picture>
</div>

## What it does

| Part | What you get |
| --- | --- |
| **Home** | Both meters, what needs you next, and the next 30 days |
| **Electricity** | Readings for both meters, the live meter, usage per cycle against the 120 / 180 limits, a projection to the end of the cycle, bills with due dates |
| **Vehicles** | Each vehicle under its plate number, with two tabs. **Overview**: what needs you, renewals (revenue licence, insurance, emission test) as countdowns, services and mileage. **Documents**: every paper in one place, by kind. One **Add** button adds a paper, a service, a reading or a note; one flow for papers: pick the file and what it is, and the hub names it and, if you may, creates its renewal or service record from it |
| **Bills & subscriptions** | Everything paid again and again: what is due, what is late, a calendar, and what it costs per month. A monthly bill follows its **bill day**: it is processed on that day, so it is listed and reminded only once it can be paid (autopay items and subscriptions are shown ahead), and the screens speak in bill dates ("Bill of 6 Nov, pay by 6 Dec") |
| **Cheques (staging)** | The current draft records dated cheques, their deposit and result, with up to two private photos and owner-only reminders. The [lifecycle spec](docs/cheques-lifecycle.md) also covers undated and signed blank cheques, unresolved returns and settlement; those paths are not built yet |
| **Reminders** | One list of everything due soon across every part, with lead times you choose |
| **Tasks** | To-dos, on their own or attached to a vehicle, a meter or a bill, with files |
| **Notifications** | A daily run each morning (Colombo time) sends a plan-ahead email and an iPhone push when something is due, a meter nears its limit or someone is waiting for approval. Both are off until switched on in Settings, and the email goes to the owner only |
| **Sharing** | The owner gives each person a level per part (Hidden, See, Add or Edit), by inviting them with an emailed sign-up link or approving them after they sign in by themselves. They get pushes only for what they may see |
| **Phone and installed app** | Added to a phone's Home Screen it opens full screen, with edge swipes for back and forward and pull to refresh (an ordinary browser keeps its own). On any touch screen a sheet closes with a swipe down and a vehicle's two tabs swap with a sideways swipe |
| **Demo** | Anyone not approved sees the whole hub with sample data, so the app explains itself |

## How it works

<div align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/how-it-works-dark.svg">
  <img alt="browser to Next.js on Vercel, Clerk sign-in, Supabase for approved people, PGlite sample data for the demo" src="docs/readme/how-it-works-light.svg" width="760">
</picture>
</div>

- **One Next.js app** (App Router, Server Components, Server Actions, cache components) on Vercel in Singapore,
  close to the database and to the people using it.
- **Every Server Action starts with an access check**, and a unit test fails if one does not. Pages hide
  what a person may not see; the server refuses what they may not do.
- **The demo cannot leak real data.** Signed-out visitors and people waiting for approval get an in-memory
  Postgres ([PGlite](https://pglite.dev)) built from the same migrations and filled with sample data. Pages
  read through one function that hands out the real database only to approved people, and a test fails if
  any other code reaches for it.
- **Files** go straight from the browser to a private storage bucket through one-time links, and open
  through short-lived signed links.

## Who sees what

<div align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/who-sees-what-dark.svg">
  <img alt="the owner sees everything, approved people see what is shared, everyone else sees the demo" src="docs/readme/who-sees-what-light.svg" width="760">
</picture>
</div>

**How access works.** Anyone can sign in (Clerk: email code or Google), but signing in grants nothing. The owners are
the addresses in the `ALLOWED_EMAILS` setting and may do everything; if it is empty, nobody gets in. Everyone else
is a row in the `people` table with a level per part. Someone who signs in by themselves is recorded as waiting and
sees the demo until the owner approves them. An **invitation** is an empty placeholder that holds the access the owner
chose; it comes alive only when the person signs in with the invited address, verified by Clerk, within 14 days.
Past that it is an ordinary request, and a different address never inherits it. The link's code only shows a
welcome and is not a credential.

## Security, in short

- **Private by default.** Files live in a private storage bucket and open only through a 60-second signed link, after
  the person's access to that kind of file is checked. Every table has row-level security switched on, with no
  policies: the browser never talks to the database, only the server does.
- **Owners and people.** Owner-only parts (meters, rules, Settings, backups) refuse everyone else on the server, not
  only in the page. Every Server Action and file link checks the person first, and tests fail if one does not.
- **Secrets stay out of the browser and the repo.** Keys live in `.env.local` and the host's settings, never in git.
- **The repository is public, so no real data goes in it:** no real addresses, plates, names or files, only made-up
  demo data. The live test uses a TEST account and deletes what it creates.

## Run it yourself

Not needed to use the hub, but the code is meant to be read and run. You need Node 22 or newer and pnpm.

```sh
pnpm install
cp .env.example .env.local   # then fill it in: your own Supabase project and Clerk application
pnpm db:migrate              # creates the tables in your database
pnpm storage:setup           # creates the private files bucket
pnpm dev --port 3100
```

`.env.example` explains every setting; email, push and the end-to-end tests are optional. Put your own address in
`ALLOWED_EMAILS`, or nobody is let in. `pnpm lint`, `pnpm typecheck`, `pnpm test` and
`pnpm build` are the checks CI runs. [SETUP.md](SETUP.md) walks through a second computer and [HOSTING.md](HOSTING.md)
covers the live site.

## How it ships

```mermaid
flowchart LR
  A[Feature PR] --> B[staging]
  B --> C[Vercel preview]
  C --> D[Release PR]
  D --> E[main]
  E --> F[Live site]
  F --> G[Live Playwright check]
  E --> H[Release notes and version PR]
```

Every change is a GitHub issue and a pull request with a [Conventional Commits](https://www.conventionalcommits.org)
title. Feature PRs target `staging`; CI runs lint, types, unit tests and the production build, and Vercel gives
each PR and the combined `staging` branch a protected preview. Merge a feature into `staging` to collect it
without changing the live site. When the combined preview is ready, one reviewed `staging` → `main` PR is the
production release gate. That final PR uses a **merge commit** so release-please can read each feature commit.

Vercel deploys `main` to the live site. A **Playwright test then runs against the live site**: it signs in a TEST
person, checks access, uploads a file, and removes its test data. [release-please](https://github.com/googleapis/release-please)
proposes the version and notes after the production merge. See [RELEASING.md](RELEASING.md) for the exact steps
and the current Preview data limitation.

## Built with

| | |
| --- | --- |
| **App** | Next.js (App Router), React, TypeScript, Tailwind CSS, shadcn/ui on Base UI |
| **Data** | Supabase Postgres through Drizzle ORM, a private Supabase Storage bucket, PGlite for the demo |
| **Login** | Clerk (email code and Google), with the app's own approval and per-section access |
| **Notifications** | Resend (email, through its REST API) and Web Push (iPhone), sent by a daily Vercel Cron run |
| **Hosting** | Vercel (Singapore), Cloudflare DNS |
| **Quality** | Vitest unit tests, Playwright end-to-end tests on the live site, GitHub Actions, release-please |
| **Design** | Its own brand: Oxanium, Sora and JetBrains Mono on dark charcoal with one blue ([DESIGN.md](DESIGN.md)) |

## How it was made

hub is built together with an AI coding agent, with the owner deciding every step. Nothing is merged, no
service is added and no data is touched without an explicit yes, and every answer is written down:

| Document | What is in it |
| --- | --- |
| [PLAN.md](PLAN.md) | The phases, from the foundation to hosting and CI/CD, and what is next |
| [DECISIONS.md](DECISIONS.md) | Every decision with its date and number (C = confirmed, P = pending, R = rejected) |
| [PRODUCT.md](PRODUCT.md) | Who it is for and what it is for |
| [DESIGN.md](DESIGN.md) | How it must look, down to the components |
| [HOSTING.md](HOSTING.md) | How the live site is set up |
| [RELEASING.md](RELEASING.md) | How to collect changes in staging and publish a batch |
| [CHANGELOG.md](CHANGELOG.md) | What each version changed |
| [CLAUDE.md](CLAUDE.md) | The working rules the agent follows |

## Status

**1.0.0 — The First Stable Home — is the first stable release.** [hub.anujajay.com](https://hub.anujajay.com) runs `main`:
the reviewed staging batch goes live when its PR merges to `main`, and the live test runs right after. The
[latest tagged release](https://github.com/Anuja-jayasinghe/personal-hub/releases) can briefly lag behind the
live code until the release-please version PR is merged. What each release changed is in the
[changelog](CHANGELOG.md); what comes next is in the [plan](PLAN.md).

What 1.0.0 does not have yet, on purpose:

- **Received-cheque reminders** (issue #178) are on the staging path for 1.1; they are not live in 1.0.0.
- **Scheduled backups** (issue #41): back up by hand with `pnpm backup` (see [BACKUP.md](BACKUP.md)); an automatic, private copy comes later.
- **Real-phone checks:** the phone layout, gestures and installed-app behaviour were tested in a browser, not yet on every real device (issue #42).

## License

Released under the [MIT License](LICENSE). The hand-drawn font inside the diagrams is Excalidraw's Virgil, under the SIL Open Font License.

---

<div align="center">

**Built by [Anuja Jayasinghe](https://anujajay.com)**

</div>
