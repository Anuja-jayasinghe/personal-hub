# Warranties spec

**Status:** Version 1, 20 December 2026. The two-way private or shared choice is the owner's decision (C171). The other rules are the proposed baseline from [the research notes](research/warranty-vault.md) and are open to change.

This spec is normative with `CORE_RULES.md` HUB-007 and `docs/access-spec.md`.

## Intent and scope

Keep track of what in the house is under warranty, until when, and where the proof is. It was listed fourth in C83.

Out of scope for version 1: reading receipts automatically, serial number scanning, recall checks, CSV export, and moving existing vehicle warranty papers out of Vehicle documents.

## Records

- **Item:** a thing with a warranty. Only the name is required. Optional: brand, model, serial number, purchase date, price, seller and phone, room, category, where the paper is kept, notes. Status: in use, replaced, sold or thrown away.
- **Cover:** what part is covered, by whom, from when and until when. An item can have several.
- **Claim:** a fault reported to the seller or maker: date, problem, contact, reference, outcome, cost.
- **Files:** photos or PDFs of the receipt, warranty card and claim papers, on the item.

## Rules

| ID | Rule |
| --- | --- |
| WARR-001 | The hub records what the seller or maker gave. It never works out a legal or assumed warranty period. |
| WARR-002 | Only the item's name is required. Unknown values stay empty and are never guessed. |
| WARR-003 | Each item is private or shared. Private items, with their covers, claims, files and reminders, are for owners only. New items start private. Only an owner can set this; an item added by a shared person is shared. |
| WARR-004 | Tasks and notes attached to a warranty item are for owners only. |
| WARR-005 | A cover ends on the end date given, else on the start date plus its length in months. The start is the purchase date unless another is given. With neither a length nor an end date, the cover is kept and never reminds. |
| WARR-006 | A cover is "ending soon" in the 30 days up to and including its last day. |
| WARR-007 | A cover of an item in use reminds up to its last day, with the lead days in Settings, then stops. It is never listed as overdue. |
| WARR-008 | Replaced, sold and thrown away items are kept as history and do not remind. |
| WARR-009 | Deleting an item is deliberate and confirmed, and removes its covers, claims and files. Nothing is deleted automatically. |

## Access

The **Warranties** section follows `docs/access-spec.md`: Hidden, Read only or Edit.

| Who | Private item | Shared item |
| --- | --- | --- |
| Owner | See and change | See and change |
| Edit | Not there | See and change, not its visibility |
| Read only | Not there | See |
| No grant, demo of private items, signed out | Not there | No grant and signed out: not there. The demo shows invented shared items. |

"Not there" means the same answer as for an item that does not exist. The server enforces this on pages, actions, `/files/<id>`, reminders and notifications. Warranty files are served as the original through a short-lived link, never from the browser-cached resized copy.

Every address in `ALLOWED_EMAILS` is an owner, so all owners see private items.

## Reminders and notifications

Shared items remind people who have both Warranties and Reminders. Private items remind owners only. Owners get an email 30 days before and a push the day before. People get the push only. A notification says "Warranty" and never an item name, serial number or price.

## Errors and empty states

An empty list offers one next step. A form error keeps what was typed and never repeats it in the message or the log.

## Acceptance checks

- An item with only a name saves.
- A 24 month cover bought on 10 March 2026 ends on 10 March 2028.
- A person with Edit cannot list, open, change or delete a private item, or open its receipt by its file address.
- A cover whose last day has passed is not in Reminders.

## Code and verification

`src/features/warranties/`, `src/app/(app)/warranties/`, `src/components/warranties/`, `src/db/schema/warranties.ts`. Access and privacy checks are in `src/features/warranties/privacy.test.ts`.
