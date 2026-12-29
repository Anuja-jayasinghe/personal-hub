<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="design/brand/logo/png/lockup-horizontal-dark.png">
  <img alt="hub" src="design/brand/logo/png/lockup-horizontal-light.png" width="360">
</picture>

**One private place to keep on top of the house.**

Two electricity meters on a slab tariff, the bills that come back every month, the vehicles and their
papers, cheques, warranties, and one list of everything that is due. Built for one household in Sri Lanka, by one person.

[**Live demo**](https://hub.anujajay.com) · [**Core rules**](CORE_RULES.md) · [**Rules plan**](docs/RULES_GOVERNANCE.md) · [**History**](docs/HISTORY.md) · [**Changelog**](CHANGELOG.md) · [**Plan**](PLAN.md) · [**Decisions**](DECISIONS.md) · [**Design**](DESIGN.md) · [**Hosting**](HOSTING.md)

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
  <img alt="hub at the centre of electricity, bills, vehicles, warranties and reminders" src="docs/readme/hub-map-light.svg" width="760">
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
    <td colspan="2"><img alt="Home: two meters hanging on cables above a turntable of bills, vehicles and warranties" src="docs/history/v2.0.0/home.webp"></td>
  </tr>
  <tr>
    <td align="center" colspan="2"><sub><b>Home</b>: both meters, and everything with a date standing on one turntable</sub></td>
  </tr>
  <tr>
    <td width="50%"><img alt="Electricity: both meters, the cycle chart, the bill months and the readings" src="docs/history/v2.0.0/electricity.webp"></td>
    <td width="50%"><img alt="Bills: the month's bills printed on paper, and a slip of what is paid" src="docs/history/v2.0.0/bills.webp"></td>
  </tr>
  <tr>
    <td align="center"><sub><b>Electricity</b>: units used on each meter, against its limit</sub></td>
    <td align="center"><sub><b>Bills</b>: what to pay this month, and what is paid</sub></td>
  </tr>
  <tr>
    <td><img alt="A vehicle: the number plate, the drawing and the due dates" src="docs/history/v2.0.0/vehicle.webp"></td>
    <td><img alt="Warranties: each thing drawn, wrapped in a film that shows the time left" src="docs/history/v2.0.0/warranties.webp"></td>
  </tr>
  <tr>
    <td align="center"><sub><b>A vehicle</b>: its plate, and how many days each paper has left</sub></td>
    <td align="center"><sub><b>Warranties</b>: the film on each thing is the time left</sub></td>
  </tr>
</table>

<sub>Screenshots from the demo. Every name, plate, account and amount in them is made up.</sub>

### How it got here

<table>
  <tr>
    <td width="25%"><img alt="Home in 0.6.0" src="docs/history/v0.6.0/home.webp"></td>
    <td width="25%"><img alt="Home in 1.0.0" src="docs/history/v1.0.0/home.webp"></td>
    <td width="25%"><img alt="Home in 1.2.1" src="docs/history/v1.2.1/home.webp"></td>
    <td width="25%"><img alt="Home in 2.0.0" src="docs/history/v2.0.0/home.webp"></td>
  </tr>
  <tr>
    <td align="center"><sub><b>0.6.0</b><br>The first pre-release</sub></td>
    <td align="center"><sub><b>1.0.0</b><br>The first stable release</sub></td>
    <td align="center"><sub><b>1.2.1</b><br>The last 1.x release</sub></td>
    <td align="center"><sub><b>2.0.0</b><br>The complete redesign</sub></td>
  </tr>
</table>

The same pages in each of these versions are in [**How the hub grew**](docs/HISTORY.md).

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
| **Home** | Both meters, and everything with a date in the order it comes: bills, vehicle papers, warranties. Each person chooses what stands there |
| **Electricity** | Readings for both meters, the live meter, usage in this cycle against the 120 / 180 limits, where the cycle is heading, and past bill months. Everyone who is let in can take readings |
| **Bills & subscriptions** | The month on one printed paper: what to pay, what is late, what is paid, and what comes later. A monthly bill follows its **bill day**, so it is listed only once it can be paid. Electricity bills are here too |
| **Vehicles** | Each vehicle under its number plate, with two tabs. **Overview**: how long the revenue licence, insurance, emission test and engine oil have left, the odometer and the services. **Documents**: every paper in one place. Adding a paper names it and creates its record |
| **Cheques** | For the owner only. Received cheques, dated or blank, drawn as leaves and followed from deposit to paid, returned or settled, with private photos. See the [lifecycle spec](docs/cheques-lifecycle.md) |
| **Warranties** | What is covered, until when, and the receipt that proves it. Each item is private or shared |
| **Reminders** | The bell on every page: what is late, then the next 7 and 30 days, from every part |
| **Notifications** | A daily run each morning (Colombo time) sends a plan-ahead email and an iPhone push when something is due, a meter nears its limit or someone is waiting for approval. Both are off until switched on in Settings › Notifications, and the email goes to the owner only |
| **Sharing** | The owner gives each person a level for each part (Hidden, Read only or Edit), by inviting them with an emailed sign-up link or approving them after they sign in by themselves. They get pushes only for what they may see |
| **Phone and installed app** | Added to a phone's Home Screen it opens full screen, with edge swipes for back and forward and pull to refresh (an ordinary browser keeps its own). On any touch screen a sheet closes with a swipe down and a vehicle's two tabs swap with a sideways swipe. With no connection, the page you are on stays readable |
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
| **Design** | Its own look: real things drawn in black and grey, colour only for what needs attention, Geist and Geist Mono ([DESIGN.md](DESIGN.md)) |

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
| [docs/HISTORY.md](docs/HISTORY.md) | How the hub looked and what it could do, version by version, and how that history is kept |
| [CHANGELOG.md](CHANGELOG.md) | What each version changed |
| [CLAUDE.md](CLAUDE.md) | The working rules the agent follows |

## Status

**2.0.0 is the complete redesign.** [hub.anujajay.com](https://hub.anujajay.com) runs `main`: a reviewed batch goes live
when it merges from `staging`, and the live test runs right after. The
[latest release](https://github.com/Anuja-jayasinghe/personal-hub/releases) can lag behind the live site for a few minutes,
until its version pull request is merged. The big steps are
[milestones](https://github.com/Anuja-jayasinghe/personal-hub/milestones?state=closed), and what comes next is in the
[plan](PLAN.md).

Not there yet, on purpose:

- **Scheduled backups** ([#41](https://github.com/Anuja-jayasinghe/personal-hub/issues/41)): back up by hand with `pnpm backup` (see [BACKUP.md](BACKUP.md)).
- **Checks on every real phone** ([#42](https://github.com/Anuja-jayasinghe/personal-hub/issues/42)): phone screens are tested in a browser at phone sizes.
- **Deleting old cheques by itself** ([#300](https://github.com/Anuja-jayasinghe/personal-hub/issues/300)): nothing is deleted automatically.

## License

Released under the [MIT License](LICENSE). The hand-drawn font inside the diagrams is Excalidraw's Virgil, under the SIL Open Font License.

---

<div align="center">

**Built by [Anuja Jayasinghe](https://anujajay.com)**

</div>
