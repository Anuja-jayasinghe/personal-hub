# Product

<!-- impeccable:product-schema 1 -->

Current cross-feature invariants are indexed in [`CORE_RULES.md`](CORE_RULES.md). Detailed behavior belongs in feature specs; [`DECISIONS.md`](DECISIONS.md) remains the dated decision history, including superseded choices.

## Platform

web

## Users

The owner runs the household's recurring admin and reads the two electricity meters by hand every so often. Other adults in the house are let in by the owner, so that readings get entered when the owner forgets, and each sees only the parts shared with them. All read English. They use it mostly on a phone browser, sometimes on a laptop.

## Product Purpose

One private place to keep on top of the things a household must not forget, so nothing lapses and nothing is a surprise.

It exists because of electricity. The house has two meters and only one is live at a time. The price per unit jumps after 120 units in a billing cycle, so each cycle one meter must stay at 120 units or below and the other may run up to 180. Which meter is which is decided by the readings (DECISIONS.md C82). Success: after entering both readings in seconds, the owner can see each meter's units left to its current limit, the combined headroom, and when each meter was last checked, and can decide when to switch the house to the other meter.

Around that stand the other things that lapse quietly: the bills that come back, the vehicles with their papers and expiry dates, received cheques, and what is still under warranty.

## Positioning

Utility apps and budgeting apps do not model two hand-read meters against a two-slab rule, nor tell the household which meter should carry the load. This does, because it was built for one house's real meters and bills, in Sri Lankan rupees, with a private login and the family's own documents.

## Operating Context

- Both meters are read by a person at the meter, a few times a month, and typed in. Nothing is read automatically.
- A bill arrives about the 3rd or 4th of each month as a PDF statement per account; its figures are typed in by hand (bill files are deliberately not stored, DECISIONS.md C74).
- Usage is counted from the last bill's reading. A billing cycle is about 30 days.
- Time zone Asia/Colombo, currency LKR, calendar dates rather than timestamps.
- The owner opens the hub on a phone near the meters or at home; other people add readings from their own accounts.
- It runs at hub.anujajay.com ([`HOSTING.md`](HOSTING.md)). A daily run sends an email and pushes when something is due. Backups are made by hand; scheduled ones are planned (issue #41).

## Capabilities and Constraints

### Received cheques

The [cheque lifecycle spec](docs/cheques-lifecycle.md) records the owner's rules for dated, undated and signed blank cheques; deposit, realisation, returned cheques, settlement and private return CRN documents. It has been live since 1.1.0. Archive retention and possible automatic deletion are an open decision in [issue #300](https://github.com/Anuja-jayasinghe/personal-hub/issues/300).

- Built: login (Clerk plus an allowed-email list), sharing by person and by part (Hidden, Read only, Edit), the demo for everyone else, Home, Electricity (meters, readings, the limits rule, bill months), Bills and subscriptions, Vehicles (papers with expiry dates, services, odometer, documents), Cheques (owner only), Warranties, reminders, email and push notifications.
- Not in the hub: Tasks and Notes left with 2.0.0 (DECISIONS.md C303 to C305). Prices per unit are not worked out until the tariff rule is decided (ELEC-005).
- Constraints: private data only; secrets never reach the browser; every change goes through a confirmed issue and pull request; the numbers 120 and 180 live in configuration so the rule can change.
- Undecided: how long completed cheques are kept (issue #300).
- Terms: "units" are kWh; a "live" meter is the one carrying the household load right now.

## Brand Commitments

The name is **hub**, with the line "ACCESS. TRACK. MANAGE." and the J mark (DECISIONS.md C90). Name, colours and fonts are kept in configuration. The look is in [`DESIGN.md`](DESIGN.md); how it changed over time is in [`docs/HISTORY.md`](docs/HISTORY.md). Screens are English only for now.

## Evidence on Hand

- The hub is in daily use with one household's real records. They are private: nothing from them, not even a count, goes in this public repository.
- Decisions and plan: DECISIONS.md and PLAN.md in the project root.
- No testimonials, customers or usage statistics exist and none should be invented.

## Product Principles

1. Electricity comes first: units used, warming as the limit comes near, is the first thing a meter shows, before any other figure (DECISIONS.md C181).
2. Entering a reading takes seconds and is hard to get wrong: sensible defaults, checks against the last reading, a question before anything irreversible, and an easy way back.
3. Every figure comes from what was typed in or a rule written down; the app never invents estimates it cannot explain.
4. Private by default; access is granted per person and per module, and each reading says who entered it.
5. Sparse data is normal: a screen with nothing yet offers one clear next step rather than an empty box.

## Accessibility & Inclusion

Standard accessibility basics: readable contrast, labelled controls, keyboard use, tap targets large enough for a phone, and meaning never carried by colour alone. No larger-text requirement has been set.
