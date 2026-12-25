# Warranties spec

**Status:** Version 2.2, 28 December 2026 (the redesign: C277 to C290, C385; the forms: C458, C459; the pictures: C460). The two-way private or shared choice is the owner's decision (C171).

This spec is normative with `CORE_RULES.md` HUB-007 and `docs/access-spec.md`.

## Intent and scope

Answer one question for each thing in the house: is it still under warranty, and where is the proof. An item and its warranty period, nothing more (C281).

Out of scope: claims, several covers on one item, reminders and notifications (C282), reading receipts automatically, and moving vehicle warranty papers out of Vehicle documents. On a computer's Home, a warranty the person may see stands on the turntable when it ends within 30 days, or later when little else is due (C470); on a phone Warranties are not on Home (C289).

## Records

- **Item:** its name (the only thing required), its picture (WARR-010), the shop, the serial number, and who can see it.
- **Period:** either the day it was bought plus a length in months, or the end date alone.
- **File:** a photo or PDF of the receipt or card.

Brand, model, price, seller's phone, room, category, paper location, notes, status, claims and extra covers from version 1 are no longer shown or changed. They stay saved until the database clean-up (step 13, C366). Where an item has several old covers, the page shows the next one to end.

## Rules

| ID | Rule |
| --- | --- |
| WARR-001 | The hub records what the seller or maker gave. It never works out a legal or assumed warranty period. |
| WARR-002 | Only the item's name is required. Unknown values stay empty and are never guessed. A new item's form starts at today and 12 months, both visible and changeable. |
| WARR-003 | Each item is private or shared. Private items, with their periods and files, are for owners only. New items start private. Only an owner can set this; an item added by a shared person is shared. |
| WARR-004 | Removed with Tasks and Notes (C303 to C305, C367). |
| WARR-005 | The period ends on the end date given, or on the purchase date plus a length of 1 to 600 months. With neither, the item is kept and says "Warranty not set". |
| WARR-006 | An item is "ending soon" (orange) in the 30 days up to and including its last day. |
| WARR-007 | The film on the drawing is the time left. It peels only when the purchase date is known, keeps a small piece to the last day, and is gone, with the drawing grey, once ended. |
| WARR-008 | Saving an item changes only what the form shows. The period is rewritten only when its end date or length changes. An end date before the purchase date is refused. |
| WARR-009 | Deleting is by holding the button, with Undo for a few seconds, and removes the item's periods and files. Nothing is deleted automatically. |
| WARR-010 | An item's picture is a drawing found from its name, by whole words; the last word that means something wins. Another can be picked, and then the name no longer changes it, until the name's own is picked again. A name that means nothing, or only what goes with a thing (a charger, a stand), shows a plain parcel. |

## Access

The **Warranties** section follows `docs/access-spec.md`: Hidden, Read only or Edit.

| Who | Private item | Shared item |
| --- | --- | --- |
| Owner | See and change | See and change |
| Edit | Not there | See and change, not its visibility |
| Read only | Not there | See |
| No grant, demo of private items, signed out | Not there | No grant and signed out: not there. The demo shows invented shared items. |

"Not there" means the same answer as for an item that does not exist. The server enforces this on pages, actions and `/files/<id>`. Warranty files are served as the original through a short-lived link, never from the browser-cached resized copy.

Every address in `ALLOWED_EMAILS` is an owner, so all owners see private items.

## Reminders and notifications

None (C282). The wall shows what is ending.

## Errors and empty states

An empty list offers one next step. Add and Edit are forms that grow out of their button (C458). A form error keeps what was typed and never repeats it in the message or the log. Typed words are also kept when a form is closed without saving; a chosen receipt is not. If the item is saved but its receipt is not, saving again retries on the same item and never adds a second.

## Acceptance checks

- An item with only a name saves. Without a name, or in Edit without a change, Save stays grey.
- Choosing 3 years, then typing 18 months, ends 18 months after the purchase date and no button stays chosen.
- 24 months from 10 March 2026 ends on 10 March 2028.
- A person with Edit cannot list, open, change or delete a private item, or open its receipt by its file address.
- Renaming an item saved by version 1 keeps its brand, price, notes and the cover's own words.
- "Wireless mouse" shows a mouse, "Rice cooker" a rice cooker, "Laptop charger" a plain parcel. An item saved as Other before the drawings grew shows the one its name gives.
- A picked picture stays when the name is changed. "Something else" on a "Mouse" shows the parcel.
- Nothing about a warranty appears in Reminders or notifications.

## Code and verification

`src/features/warranties/`, `src/app/(app)/warranties/`, `src/components/warranties/`, `src/db/schema/warranties.ts`. The kinds and their words are in `src/features/warranties/kinds.ts`, their drawings in `src/components/warranties/item-art.ts`. Access and privacy checks are in `src/features/warranties/privacy.test.ts`.
