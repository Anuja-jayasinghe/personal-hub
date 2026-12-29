# Product Rules and Specs — Maintenance Plan

**Purpose:** stop product behavior from drifting away from the owner’s rules as the Hub grows. This plan makes the source of truth clear, identifies what still needs reconciliation, and defines the change path for future work.

**Started:** 2026-12-09  
**Status:** Phase 1 in progress. `CORE_RULES.md` is the initial cross-feature baseline; feature coverage and stale-document reconciliation remain.

## Document authority

| Document | Authority | Change it when… |
| --- | --- | --- |
| [`CORE_RULES.md`](../CORE_RULES.md) | Current cross-feature product invariants and links to detailed specs | A rule affects more than one feature or is a product-wide constraint. |
| [`docs/<feature>-spec.md`](.) | Normative behavior for one feature: data, states, access, reminders, edge cases, acceptance examples | A feature’s intended behavior changes or becomes clearer. |
| [`DECISIONS.md`](../DECISIONS.md) | Append-only dated history of confirmed, pending, and rejected choices | The owner makes a new decision, replaces an earlier one, or explicitly approves a proposed choice. Mark what is superseded; do not rewrite history to make it look current. |
| [`PRODUCT.md`](../PRODUCT.md) | Product purpose, users, operating context, principles | The product’s purpose, audience, priorities, or constraints change. |
| [`DESIGN.md`](../DESIGN.md) | Visual language and interaction standards | A design system or page-level interaction rule changes. Keep current navigation and workflows aligned with feature specs. |
| [`PLAN.md`](../PLAN.md) | Work order and delivery state | Scope, sequencing, owner gates, or milestone state changes. A plan item does not itself authorize changing a rule. |
| [`AGENTS.md`](../AGENTS.md) | Instructions agents must follow while changing the repository | The documentation workflow or release process changes. |

When sources disagree, use the latest explicit owner decision and the current feature spec. If no current answer exists, mark it **Review** and resolve it with the owner before implementing dependent behavior. Existing code and tests show what currently happens; they do not settle what should happen.

## Required change path

For each behavior change:

1. Identify the affected rule IDs and read their detailed spec and linked decisions.
2. Write the proposed behavior and acceptance examples in the feature spec. Mark uncertain decisions as open; do not smuggle assumptions in as requirements.
3. Record a new owner decision in `DECISIONS.md` when the change resolves an open product choice or replaces a confirmed one. Link old and new decision IDs.
4. Implement against the updated spec. Keep rule IDs in the spec stable when wording changes; create a new ID only for a genuinely new invariant.
5. In the same PR, include the implementation, spec/decision edits, and a short “Rules affected” note. Update `CORE_RULES.md` only when the cross-feature invariant or index changed.
6. Verify the acceptance examples at the layer that protects the rule (pure logic, server validation/access, or UI flow). Record what was checked and what remains unchecked. Do not claim verification that did not happen.
7. Review staging preview and release impact using the existing staging/release gate in `AGENTS.md`.

## Feature coverage and reconciliation queue

| Priority | Area | Current source | Work needed | State |
| --- | --- | --- | --- | --- |
| P0 | Core cross-feature rules | `PRODUCT.md`, selected `DECISIONS.md`, code | Establish shared invariants and authority order | Started in `CORE_RULES.md` |
| P0 | Electricity | `DECISIONS.md` C82–C88, `PLAN.md`, `src/features/electricity/` | Write a focused spec for paired entry (one or both typed, C418, C477), date edits, validation, replacement, limits, and last-checked reminders. Reconcile `PRODUCT.md` and `PLAN.md` claims with current Settings-driven rules. | Open |
| P0 | Reminders (Tasks removed, C303 to C305) | `DECISIONS.md` C35–C39 and C139–C144, `src/features/shared/`, `src/features/reminders/` | Document standalone vs attached tasks, access inheritance, states, reminder eligibility, notification routing/limits, and current page/navigation placement. | Open |
| P0 | Access, private files, and storage | `DECISIONS.md` C19, C27, C33–C34, C61, C114; [`docs/access-spec.md`](access-spec.md), `src/features/people/`, `src/features/shared/files.ts` | Access matrix and server boundaries are specified. Image output/quality, HEIC fallback, original retention, legacy conversion, and backup/restore behavior still need decisions before expanding compression policy. | In progress |
| P1 | Vehicles | `DECISIONS.md` C24, C46, C71–C72, C112, C150; `src/features/vehicles/` | Capture lifecycle for vehicle, service, renewal, odometer, documents, archive/delete, reminder exclusions, and responsive cards. | Grid behavior in `VEH-004`; broader spec open |
| P0 | Bills and subscriptions | [`docs/bills-spec.md`](bills-spec.md), `DECISIONS.md` C56–C59, C74; Bills code | Harden the payable total, unpaid electricity visibility, recurrence, payment history, autopay reminders, electricity display without double-counting, and document exclusions. | Spec and correction in PR #306; preview/checks pending |
| P1 | Notifications | `DECISIONS.md` C139–C144; `src/features/notifications/` | Separate reminder eligibility from channel delivery, access filtering, dedupe, retries, and device state. Clarify that a navigation shortcut is not an in-app notification feed. | Open |
| P2 | Navigation and design docs | `DESIGN.md`, current shell and page headers | Reconcile the rail, More page, Reminders shortcut, profile menu, phone layout, and accessibility/motion standards with the current UI. | Open |
| Existing | Cheques | [`docs/cheques-lifecycle.md`](cheques-lifecycle.md) | Keep lifecycle, documents, archives, reversals, and undecided retention aligned with implementation; issue #300 remains open for retention. | Spec exists |
| Existing | Backups and releases | [`BACKUP.md`](../BACKUP.md), [`RELEASING.md`](../RELEASING.md), `AGENTS.md` | Check data lifecycle and release gates when they are changed. | Spec exists |

## Known drift to resolve

These are confirmed documentation conflicts or gaps found while establishing this plan. They are not new product decisions:

1. `PRODUCT.md` says shared roles are planned, while the current application has access grants and active shared users. Update the product capability/status statement after tracing actual behavior. **Done 2026-12-29 (C475).**
2. `PRODUCT.md` still lists the two-meter targets as planned even though C85–C88 and current electricity code show them built. Reconcile the summary without changing the rules. **Done 2026-12-29 (C475).**
3. `PLAN.md` contains early phase instructions and old route/navigation assumptions alongside completed work. Preserve useful history but clearly separate it from active scope and current architecture.
4. `DESIGN.md` describes the earlier desktop rail and page-profile placement. Reconcile it with the current shell and owner-directed Reminders shortcut.
5. `DECISIONS.md` has a few entries explicitly marked as decisions made while the owner was away. Treat them as unconfirmed until the owner confirms them; do not promote them into `CORE_RULES.md` as confirmed. Reviewed on 2026-12-22: C369 says which stay, change or go.
6. Image compression has implementation behavior, but the user-facing quality, orientation, HEIC, legacy-file, and original-retention guarantees were not fully specified. Decided on 2026-12-22 (C368): the present behaviour is the rule.
7. The meter dial leads with units used since `6ed5269` (#295), against ELEC-003 and `PRODUCT.md` principle 1. No decision entry records the change. Decided on 2026-12-21 (C181): usage leads. Update ELEC-003 and `PRODUCT.md` with the redesign spec.
8. C90 names Oxanium, Sora and JetBrains Mono; the app and `DESIGN.md` use Geist since `3bc8038`. Decided on 2026-12-21 (C249): Geist and Geist Mono only.
9. C188 makes electricity every member's by default; `docs/access-spec.md`, `CORE_RULES.md` ACCESS-003 and `src/features/people/access.ts` still let it be Hidden. Readings are Edit level (C210, 2026-12-21); electricity bills stay granted separately (C247, 2026-12-21).
10. C199 puts each person's Home choice in Settings, but Settings is the owner's only (C114, `src/app/(app)/settings/layout.tsx`). Decided on 2026-12-21 (C200): shared people get a Settings page with only that choice. Update the access spec and C114's rule with the redesign spec. **Done 2026-12-22 (#365, C393).**
11. C217 has whoever takes the readings choose the live meter; C131 lets only the owner set it (`switchLive: access.owner` in `src/app/(app)/electricity/page.tsx`). Decided on 2026-12-21 (C219): shared people can set it. Change the access check and the access spec when this is built.
12. `CORE_RULES.md` BILL-003 says electricity bills are managed from Electricity and shown read-only in Bills. C106 (and the code) moved all bill handling to Bills, and C214 keeps bills only in Bills. Reword BILL-003 with the redesign spec.
13. C281 to C283 (2026-12-21) cut Warranties to an item, its period, shop, serial number, a receipt photo and private or shared. `docs/warranties-spec.md` still describes several covers, claims, reminders (WARR-007), a replaced/sold status (WARR-008) and more fields, all live since v1.2.0; `CORE_RULES.md` WARR-003 names reminders and notifications. The design is approved (C288) and Home no longer shows warranties (C289), while the live Home can. To ask before building: what happens to recorded covers, claims and the dropped fields. Counted on 2026-12-22 (C360): no claims, and no item with several covers. Decided on 2026-12-22 (C366): the dropped fields are removed after a verified backup.
14. The approved Cheques design (C294, C297, C299 to C301, 2026-12-22) differs from `docs/cheques-lifecycle.md`: the card is a drawn cheque leaf with a stamp and the photo shows on opening it (the spec has a large uncropped front image and a three-dot menu); status moves and undo sit on the cheque page; a cheque deposited for 6 days or more is flagged to follow up; the lines read "Ready to deposit · N days old". The rules themselves (written date as earliest deposit day, awaiting result, no repeat notice, history, owner only) are unchanged. Reword the spec when it is next written.
15. C303 to C305 (2026-12-22) drop Tasks and Notes entirely and keep only Reminders. `CORE_RULES.md` TASK-001 to TASK-004 and WARR-004, the Tasks and notes access area (`tasks_notes`), the task source of Reminders (C36) and the tasks and notes on records all describe a feature that is live today. To ask before building: whether any notes exist and what happens to them, and to the Tasks and notes access grants. Counted on 2026-12-22 (C360): no notes and no tasks. Decided on 2026-12-22 (C367): the Tasks and notes grants are removed for everyone. Built in step 8 (#355), code only; the tables and stored `tasks_notes` grants go with the database clean-up.
16. The approved Settings and More (C314 to C318, 2026-12-22) changes what is live: Notifications becomes one page for everyone, with the owner's extras on it (C317; since C461 there is no such page: the bell's card and Settings › Notifications); More loses the account card and Sign out, which move to a profile bubble (C316); Settings is a list that opens sections, and reminder days and the oil change gather in a Reminders section. The access grid drops Tasks and notes (C304) and keeps Cheques owner-only. Update `docs/access-spec.md` and `DESIGN.md` when these are written. Built in step 8 (#355), except What Home shows, which waits for Home (step 3).
17. C154 has an unknown, ended or used invite code look exactly like no code. The approved dead-invite page (C361 to C364, 2026-12-22) says the invite has burned out, without the reason, a name or an address. Update the access spec and the comments in `invite-banner.ts` when this is built.
18. The approved invitation email board (`Ml`, C353, C354) writes a section's level as "Look" or "Look and edit". `CORE_RULES.md` ACCESS-001, `docs/access-spec.md` and the app say "Read only" or "Edit", and the built email uses those (C387). Owner to choose: keep "Read only" and "Edit", or use "Look" and "Look and edit" in the email alone, or everywhere.

## Completion criteria

This documentation effort is complete when:

- Every active product area has a feature spec or an explicit reason it does not need one.
- Each important rule has a stable ID, clear status, decision/spec source, acceptance examples, and the implementation surface that enforces it.
- Open questions are listed with an owner decision needed; no inferred behavior is labeled confirmed.
- Historical decisions and plan notes remain traceable without being mistaken for current requirements.
- `AGENTS.md` directs future work through the spec-first change path.
- The owner has reviewed the reconciled rules and open questions.

## Suggested execution order

1. Review the current `CORE_RULES.md` baseline and resolve only the rows marked **Review**.
2. Write the Electricity and Reminders specs, since their rules drive frequent daily workflows.
3. Write Access/Files, Vehicles, Bills, and Notifications specs, following the priority table.
4. Reconcile the stale summaries in `PRODUCT.md`, `PLAN.md`, and `DESIGN.md` against current implementation and decisions; retain historical notes with clear labels.
5. Add rule-to-code/acceptance references to each spec and use this document as the PR/release checklist.
6. After the owner reviews the set, decide whether a lightweight docs consistency check belongs in CI. Avoid an automated checker until rule IDs and spec shapes have settled.
