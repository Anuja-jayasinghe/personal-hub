# How the hub grew

What the hub could do at each stage, and how it looked. The pictures are the real old versions, built again and
opened with the demo's made-up data, so nothing in them is real. They were all taken on 29 December 2026, which is
why every version shows the same date.

| Version | Date | What it was |
| --- | --- | --- |
| [0.6.0](#060-the-first-pre-release) | 20 November 2026 | The first pre-release |
| [1.0.0](#100-the-first-stable-release) | 25 November 2026 | The first stable release |
| [1.2.1](#121-the-last-1x-release) | 20 December 2026 | The last 1.x release |
| [2.0.0](#200-the-complete-redesign) | See its [release page](https://github.com/Anuja-jayasinghe/personal-hub/releases/tag/v2.0.0) | The complete redesign |

Every version, with every change in it, is in the [changelog](../CHANGELOG.md) and on the
[releases page](https://github.com/Anuja-jayasinghe/personal-hub/releases). Why things changed is in the
[decision log](../DECISIONS.md).

## Home, version by version

| 0.6.0 | 1.0.0 |
| --- | --- |
| ![Home in 0.6.0: one ring for both meters and a list of what is due](history/v0.6.0/home.webp) | ![Home in 1.0.0: a greeting and a red Needs you panel](history/v1.0.0/home.webp) |
| **1.2.1** | **2.0.0** |
| ![Home in 1.2.1: two large meter dials](history/v1.2.1/home.webp) | ![Home in 2.0.0: two drawn meters on cables above a turntable](history/v2.0.0/home.webp) |

## Electricity, version by version

| 0.6.0 | 1.0.0 |
| --- | --- |
| ![Electricity in 0.6.0: a dial for each meter](history/v0.6.0/electricity.webp) | ![Electricity in 1.0.0: a dial for each meter](history/v1.0.0/electricity.webp) |
| **1.2.1** | **2.0.0** |
| ![Electricity in 1.2.1: dials with the figures under them](history/v1.2.1/electricity.webp) | ![Electricity in 2.0.0: meters with number drums and a turning disc, the cycle chart and the bill months](history/v2.0.0/electricity.webp) |

## Bills, version by version

| 0.6.0 | 1.0.0 |
| --- | --- |
| ![Bills in 0.6.0: the amount to pay and a 60-day line](history/v0.6.0/bills.webp) | ![Bills in 1.0.0: the same page in bill dates](history/v1.0.0/bills.webp) |
| **1.2.1** | **2.0.0** |
| ![Bills in 1.2.1: electricity bills beside the other bills](history/v1.2.1/bills.webp) | ![Bills in 2.0.0: the month's bills printed on paper](history/v2.0.0/bills.webp) |

## A vehicle, version by version

| 0.6.0 | 1.0.0 |
| --- | --- |
| ![A vehicle in 0.6.0: a small icon and four tabs](history/v0.6.0/vehicle.webp) | ![A vehicle in 1.0.0: a drawn motorbike, two tabs and due dates as rings](history/v1.0.0/vehicle.webp) |
| **1.2.1** | **2.0.0** |
| ![A vehicle in 1.2.1](history/v1.2.1/vehicle.webp) | ![A vehicle in 2.0.0: grey light, the number plate as issued, and the due dates](history/v2.0.0/vehicle.webp) |

## Warranties

They arrived in 1.2.0.

| 1.2.1 | 2.0.0 |
| --- | --- |
| ![Warranties in 1.2.1: plain cards](history/v1.2.1/warranties.webp) | ![Warranties in 2.0.0: each thing drawn, wrapped in a film that shows the time left](history/v2.0.0/warranties.webp) |

## On a phone

| 0.6.0 | 1.0.0 | 1.2.1 | 2.0.0 |
| --- | --- | --- | --- |
| ![Home on a phone in 0.6.0](history/v0.6.0/phone.webp) | ![Home on a phone in 1.0.0](history/v1.0.0/phone.webp) | ![Home on a phone in 1.2.1](history/v1.2.1/phone.webp) | ![Home on a phone in 2.0.0](history/v2.0.0/phone.webp) |

---

## 0.6.0, the first pre-release

20 November 2026 · [release](https://github.com/Anuja-jayasinghe/personal-hub/releases/tag/v0.6.0) · [code](https://github.com/Anuja-jayasinghe/personal-hub/tree/v0.6.0) · [milestone](https://github.com/Anuja-jayasinghe/personal-hub/milestone/1?closed=1)

The hub goes live at [hub.anujajay.com](https://hub.anujajay.com), in the hub brand: dark blue-grey, one blue, dials
and circuit lines.

- **Electricity:** two meters, the 120 / 180 rule, readings and bills.
- **Bills and subscriptions:** what comes back every month, with payments and a calendar.
- **Vehicles:** renewals, services, mileage and documents.
- **Reminders, tasks and notes** across every part.
- **Sharing** by person and by part, and a **demo** for everyone else.

### On the way to 1.0.0

- **Vehicles:** number plates as they are issued, drawings for vehicles without a photo, documents by kind with a viewer,
  papers that create their own record, two tabs instead of four, and the oil change rule.
- **Notifications:** a daily run, an email that plans ahead, and pushes on iPhone.
- **People:** invitations by email with a sign-up link.
- **Phone:** gestures in the installed app.

## 1.0.0, the first stable release

25 November 2026 · [release](https://github.com/Anuja-jayasinghe/personal-hub/releases/tag/v1.0.0) · [code](https://github.com/Anuja-jayasinghe/personal-hub/tree/v1.0.0) · [milestone](https://github.com/Anuja-jayasinghe/personal-hub/milestone/2?closed=1) · [all changes since 0.6.0](https://github.com/Anuja-jayasinghe/personal-hub/compare/v0.6.0...v1.0.0)

Same look, steadier underneath. Home greets you and puts everything that needs you in one panel. A new way of
connecting to the database ended the pages that sometimes failed to load.

### On the way to 1.2.1

- **1.0.1 and 1.0.2:** smaller vehicle photos, a health check for the daily run, and the separate Notes page retired.
- **1.1.0:** cheques. Received cheques are recorded and followed until they are paid, for the owner only.
- **1.2.0:** warranties, simpler pages with a new typeface, and sharing cut to Read only and Edit.

## 1.2.1, the last 1.x release

20 December 2026 · [release](https://github.com/Anuja-jayasinghe/personal-hub/releases/tag/v1.2.1) · [code](https://github.com/Anuja-jayasinghe/personal-hub/tree/v1.2.1) · [all changes since 1.0.0](https://github.com/Anuja-jayasinghe/personal-hub/compare/v1.0.0...v1.2.1)

The hub as it was before the redesign. It has every part the hub has today, and Tasks, which 2.0 leaves out. Its code is also kept
on a branch of its own, [`archive/1.x`](https://github.com/Anuja-jayasinghe/personal-hub/tree/archive/1.x).

## 2.0.0, the complete redesign

[release](https://github.com/Anuja-jayasinghe/personal-hub/releases/tag/v2.0.0) · [code](https://github.com/Anuja-jayasinghe/personal-hub/tree/v2.0.0) · [milestone](https://github.com/Anuja-jayasinghe/personal-hub/milestone/3) · [all changes since 1.2.1](https://github.com/Anuja-jayasinghe/personal-hub/compare/v1.2.1...v2.0.0)

Every page was drawn first and then built. Things look like what they are, in black and grey, and colour is kept for
what needs attention.

- **Home:** the two meters hang on their cables, and everything with a date stands on a turntable.
- **Electricity:** the meter is drawn as the real one, with number drums and a turning disc. Everyone in the house can
  take readings and switch the live meter.
- **Bills:** the month comes out of a printer; paying a bill strikes it off, and the paper is stamped when all are paid.
- **Vehicles:** the number plate as issued, due dates that turn orange and then red, and papers you can open on the page.
- **Cheques:** each one is a drawn leaf with its stamp.
- **Warranties:** each thing is drawn, and the protective film on it is the time left.
- **Everywhere:** press and hold to delete, with Undo. Reminders open from the bell on every page.
- **Gone:** the light look, Tasks and Notes.

---

## How this history is kept

Every release already keeps itself: a tag, a release page and its lines in the changelog. A release that **changes how the
hub looks**, or a new **major version**, also gets the steps below. They are part of
[RELEASING.md](../RELEASING.md#keep-the-outgoing-version).

| What is kept | Where | Good for |
| --- | --- | --- |
| The exact code | The tag, for example `v1.2.1` | Opening, building or comparing any version. Tags never move. |
| The last code of a major version | A branch, for example `archive/1.x` | Finding the old version at a glance. It is never merged, changed or deployed, and it is not a release, so the list of releases stays in order. |
| How it looked | `docs/history/<version>/` | This page. The same pages, sizes and made-up data every time, taken by `pnpm history:pictures`. |
| What was worked on | A milestone with the version's number | The issues and pull requests behind a big release. |
| Why | [DECISIONS.md](../DECISIONS.md) | The reasons, in the order they were given. |
