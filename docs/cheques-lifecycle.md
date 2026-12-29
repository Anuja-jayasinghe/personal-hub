# Received cheques — lifecycle spec

Owner clarifications, 2026-12-08 and 2026-12-09. This is the intended product behavior for issue #178. Retention is deliberately undecided in issue #300.

## Record what is actually known

- A normal received cheque records the issuer, amount in LKR, bank and the date written on the cheque. That written date is the expected first deposit day, **not** the date on which the owner actually deposited it. Notes and front/back images may be added when available. The cheque number is not collected.
- An **undated cheque** can be saved without a written date. Record any known issuer, amount, bank, purpose and images; leave unknown fields empty. Do not invent a date to make the form accept it.
- A **signed blank cheque**, commonly held for insurance or security, can also be saved with a visible **Blank cheque** tag. It may have only the signature and whatever issuer, bank or purpose information is known. Do not invent an amount or deposit date. It remains distinguishable from an ordinary cheque awaiting deposit.
- The owner may fill in missing information later. A cheque without a usable date does not produce a date-based deposit or stale reminder; any separate custody or review reminder for blank/undated cheques needs its own decision.
- Each cheque is drawn as a cheque leaf from what is known, with a stamp for where it stands (C294). Tapping it opens its page, which holds the moves, front and back photos, the return document, the history, Undo and hold to delete. Adding (from the list) and editing (from that page) are forms that open over the page (C456). Every move opens a window and is saved only when it is confirmed there (C457); only "Undo the last move" acts at once.
- Photos keep their side: removing the front does not turn the back into the front. A side's photo can be replaced; the old one is removed only after the new one is saved.

All cheque records and attached files are owner-only financial data in private storage. A return document must not consume either of the front/back image slots.

## Deposit and outcome

1. A dated cheque is **Waiting** until it is actually taken to the bank. The usual deposit day is the written date, but the actual deposit can be later. The written date must not be silently copied into the actual deposit field. The six-month stale date is a warning/review signal for a waiting cheque, not an outcome.
2. The owner marks it **Deposited** and records the actual deposit day. This stops deposit and stale reminders immediately. It stays visibly **Deposited · awaiting result** for however long the bank takes; a Friday deposit may not be realised until Monday. There is no repeat deposit notification during this wait, and deposit is not itself completion.
3. If the bank pays it, the owner marks it **Realised**. This is a completed transaction and moves to the completed archive. The current code calls this `cleared`; the owner-facing term should be **Realised** when the lifecycle is implemented.
4. If it **Bounces** or is **Unrealised**, the owner marks that outcome. It remains **unresolved**, visible for follow-up and retained until the matter is settled. The owner can attach one bank **return CRN** as a separate private image or PDF (up to 10 MB); it does not use a cheque photo slot. It can be replaced by deleting the old document first.
5. The owner marks a returned cheque **Settled**, records the settlement day (today by default) and may add a short description of how it was settled. It then moves to the completed archive. The return CRN remains attached.
6. A mistaken status can be corrected. The record and private documents remain, and each status transition is saved in a visible history with its deposit and completion dates. Moving back to Waiting clears the current deposit/completion fields so reminders resume, while the earlier dates remain in that history. A corrected returned cheque can also be moved back to Deposited.

## Undo the last move

"Undo the last move" takes back one move at a time (C299). Nothing leaves the history: an entry saying the move was undone is added. The cheque's status, type and dates go back to what they were before it; undoing Write and deposit makes the cheque blank again and clears the written amount and date. If the dates of an earlier step were not kept, or the written date has since been moved past a deposit, the hub says so and changes nothing. A cheque saved before moves were recorded offers "Move back to waiting" instead.

## Acceptance examples

- A cheque dated 10 Dec, seen on 22 Dec, shows "Ready to deposit · 12 days old". The day after its stale date it moves to "Needs review".
- A cheque deposited on 16 Dec, seen on 22 Dec, shows "… · 6 days · follow up"; on the fifth day it does not. No notification is sent for this.
- Realise a cheque, then Undo twice: it is Waiting again and the history holds four entries.
- Tap Return to issuer on a held blank cheque, then close the window: the cheque is still held and its history has no new entry.

## Signed blank cheque outcomes

- **Write and deposit:** collect the amount and date actually written on the cheque, plus the day it was deposited. This changes the existing record from blank/waiting to regular/deposited in one operation; it keeps the cheque's identity, photos and history. It then follows the ordinary deposited → realised or bounced/unrealised → settled path. The written date cannot be after the actual deposit day.
- **Return to issuer:** mark a still-held blank cheque as returned to the person who issued it. It leaves active custody and moves to the closed blank-cheque group. It has no date-based reminder.
- **Discard or lost:** mark a still-held blank cheque as damaged or lost and record which occurred. It moves to the same closed group. Lost is retained as an explicit outcome, not represented as a successful deposit or a return to the issuer.
- A mistaken return/discard can be restored to blank/waiting. Its earlier outcome stays in status history. A closed blank cheque must be restored before changing it into a regular cheque.

## Archive and retention

The completed archive contains realised cheques and bank-returned cheques that have subsequently been settled. Cancelled records and closed blank cheques are grouped separately. Bounced/unrealised cheques that are still unresolved are **not** complete and must not be swept into cleanup. No automatic deletion is approved. The suggested 30-day period is only a question for [issue #300](https://github.com/Anuja-jayasinghe/personal-hub/issues/300); that issue must decide the period, which records and files it covers, backup/recovery needs and whether deletion happens at all. Until then, retain the records and private files.

## Release candidate boundary

The RC supports this lifecycle, with one deliberate exception: no retention timer or automatic deletion. The data field for a realised cheque remains `cleared` for compatibility; the owner-facing label is **Realised**. A cheque needs a written date before it can be marked Deposited. The stale date remains a warning; recording a genuine deposit after that warning is allowed. The planned release scope and production approval remain separate from RC readiness.
