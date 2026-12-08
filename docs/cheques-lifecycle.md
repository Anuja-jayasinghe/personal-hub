# Received cheques — lifecycle spec

Owner clarification, 2026-12-08. This is the intended product behavior for issue #178. It also records where draft PR #299 is narrower, so a later implementation does not mistake the current fields and statuses for the complete rule. Retention is deliberately undecided in issue #300.

## Record what is actually known

- A normal received cheque records the issuer, amount in LKR, bank and the date written on the cheque. That written date is the expected first deposit day, **not** the date on which the owner actually deposited it. The cheque number, notes and front/back images may be added when available.
- An **undated cheque** can be saved without a written date. Record any known issuer, amount, bank, number, purpose and images; leave unknown fields empty. Do not invent a date to make the form accept it.
- A **signed blank cheque**, commonly held for insurance or security, can also be saved with a visible **Blank cheque** tag. It may have only the signature and whatever issuer, bank or purpose information is known. Do not invent an amount or deposit date. It remains distinguishable from an ordinary cheque awaiting deposit.
- The owner may fill in missing information later. A cheque without a usable date does not produce a date-based deposit or stale reminder; any separate custody or review reminder for blank/undated cheques needs its own decision.

All cheque records and attached files are owner-only financial data in private storage. A return document must not consume either of the front/back image slots.

## Deposit and outcome

1. A dated cheque is **Waiting** until it is actually taken to the bank. The usual deposit day is the written date, but the actual deposit can be later. The written date must not be silently copied into the actual deposit field. The six-month stale date is a warning/review signal for a waiting cheque, not an outcome.
2. The owner marks it **Deposited** and records the actual deposit day. This stops deposit and stale reminders immediately. It stays visibly **Deposited · awaiting result** for however long the bank takes; a Friday deposit may not be realised until Monday. There is no repeat deposit notification during this wait, and deposit is not itself completion.
3. If the bank pays it, the owner marks it **Realised**. This is a completed transaction and moves to the completed archive. The current code calls this `cleared`; the owner-facing term should be **Realised** when the lifecycle is implemented.
4. If it **Bounces** or is **Unrealised**, the owner marks that outcome. It remains **unresolved**, visible for follow-up and retained until the matter is settled. The owner can attach the bank's **return CRM** as a separate private document; its accepted file types and naming should be designed separately from cheque photos. The settlement action and fields (for example how and when it was settled) still need a product decision. Once settled, it moves to the completed archive.
5. A mistaken status can be corrected without losing the record. Reopening a completed or returned cheque must also keep its important history and attachments; the exact correction history is to be specified with the implementation.

## Archive and retention

The completed archive contains realised cheques and returned cheques that have subsequently been settled. Bounced/unrealised cheques that are still unresolved are **not** complete and must not be swept into cleanup. No automatic deletion is approved. The suggested 30-day period is only a question for [issue #300](https://github.com/Anuja-jayasinghe/personal-hub/issues/300); that issue must decide the period, which records and files it covers, backup/recovery needs and whether deletion happens at all. Until then, retain the records and private files.

## Current implementation and gaps

Draft PR #299 supports dated cheques with required issuer, amount and cheque date, optional bank/number/note, up to two private images, deposit with an actual date, and owner-only reminders that stop at **Deposited**. It calls success `cleared`, treats `bounced` as finished, has no separate return CRM or settlement/archive workflow, and does not accept undated or signed blank cheques. It also rejects a deposit recorded after its calculated stale date. Those are implementation limits, **not** amendments to this spec. Decide the production release scope against these gaps before calling the lifecycle complete.
