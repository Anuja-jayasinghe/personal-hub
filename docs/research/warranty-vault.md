# Warranty vault: research and proposed design

Written 20 December 2026. Nothing here is a decision. Items become decisions only when the owner confirms them and they are recorded in `DECISIONS.md`.

## What the Hub already has

- The module was planned: `PLAN.md` "Later", and C83 lists warranties fourth after electricity, sharing and vehicles.
- The design work already shows a Warranties icon and a "Warranties: off, turn on in Settings" tile (`design/hub-vision/`, `DESIGN.md`).
- Reusable: shared attachments, tasks and notes (`owner_type` + `owner_id`), reminder sources, section grants, the demo database, private storage (10 MB per file, images and PDFs).
- Cheques (C158, on `origin/staging`) is a precedent for owner-only records: `OWNER_ONLY_OWNER_TYPES` makes their files, tasks and notes owner-only too.
- Upstream added a spec-first process (`CORE_RULES.md`, `docs/RULES_GOVERNANCE.md`). A warranty spec must cover its nine points before code.

## Research

| Topic | Finding | Effect on design |
| --- | --- | --- |
| Common fields | Trackers usually keep product, brand, model, serial number, purchase date, seller, price, receipt and expiry reminders. | Base record below. |
| Claims | Claim history is uncommon in consumer apps. [Warracker](https://github.com/sassanix/warracker) lists claim tracking and several user accounts. | A small claim log is worth having. |
| Receipts | Thermal receipts fade. Copies are often accepted, but it depends on the seller ([CHOICE](https://www.choice.com.au/shopping/consumer-rights-and-advice/your-rights/articles/faded-receipts), Australian). | Ask for a photo when the item is added. Keep a note of where the paper original is. |
| Sri Lankan law | [Consumer Affairs Authority Act No. 9 of 2003](https://documents.gov.lk/view/acts/2003/3/09-2003_E.pdf), section 32, covers implied warranties and lets the Authority inquire into breaches. The full section text was not read. No statutory period is confirmed here. | Do not compute any "legal warranty" date. Record only what the seller or maker gave. |

Also from the household side (not researched, to confirm with the owner): appliances often carry different periods per part, for example compressor or motor longer than the rest; some warranties need registration or regular servicing to stay valid.

## Proposed data model

- **Item:** name, category, room, brand, model, serial number, purchase date, seller and seller phone, price (optional), where the paper is kept, visibility, status (active, replaced, sold, thrown away), notes.
- **Coverage (one or more per item):** what is covered, provider, start date, length in months or end date, conditions.
- **Claim:** date, problem, who was contacted, reference number, outcome, cost.
- **Files:** existing attachments on the item and on a claim.

Only the name is required. Unknown dates stay empty and never create reminders (HUB-004, HUB-008). Ended warranties stay as history (HUB-005).

## Hiding items (the new part)

Today access is per section only. Warranties need one level more.

- **Option A, recommended:** each item is `shared` or `private`. Private means owners only. New items start private. Shared items follow the person's Warranties grant.
- **Option B:** choose people per item. Needs a second grant table and a picker. More to get wrong for a household of three.

Every address in `ALLOWED_EMAILS` is an owner, so all owners see private items.

This serves HUB-007, ACCESS-004 and FILE-001. Cheques hides a whole record type. Warranties hides single records, so files, tasks and notes need a check on the item itself. Reminders can be split into two sources, one of them for owners only.

The flag must be enforced on the server everywhere an item can show:

1. List and detail pages, and their counts on Home.
2. Server actions.
3. `/files/<id>`, which today checks only the section.
4. Tasks and notes attached to an item, which today check only the section.
5. The reminder source, so also the Reminders page, Home and the notification preview.
6. Notifications sent to people.
7. Demo data, which must contain only invented items.

Each of these needs a test with a person who has the grant and an item that is private.

## Reminders

Use the lead days in Settings (30, 14, 7, 1, 0 by default). Consider an extra 60 day notice, to leave time to get a fault checked before cover ends.

## Outside version 1

Reading receipts automatically, recall checks, serial number scanning, and moving existing vehicle warranty papers out of Vehicle documents.

## Since then

Option A (private or shared) was chosen on 20 December 2026 (C171), and `docs/warranties-spec.md` is now the normative document.

## Open questions

Version 1 lets people with Edit access add and change shared items, following `docs/access-spec.md`. The owner has not confirmed this for warranties.
