# Bills and Subscriptions — Behavior Spec

**Status:** Current baseline. Refined after the owner reported that two unpaid CEB bills were absent from the Bills page’s payable amount (2026-12-09).  
**Rule IDs:** BILL-001–BILL-004 in [`CORE_RULES.md`](../CORE_RULES.md).  
**Decision sources:** `DECISIONS.md` C56–C59, C74, C106, C110 and the current owner clarification in this spec. This document describes intended behavior; code references below show where it is enforced.

## Purpose and scope

Give the household a dependable view of obligations across two sources:

1. **Bills and subscriptions:** expected recurring or one-off payments, advanced through payment history.
2. **Electricity bills:** actual invoices recorded per meter, paid or unpaid independently of their due-date completeness.

Electricity bills are listed, paid and changed on the Bills page (C106, C245). Electricity invoices are never part of monthly recurring commitments.

## The page (redesign, C244–C261, C380, C429, C430, C431)

- **To pay** is one paper: each bill's and subscription's current obligation and every unpaid electricity bill, soonest due first, with the total on top. The total is the sum of the printed lines.
- **The invoice on a computer** (C431) prints, for up to five bills, the details of each: an electricity bill's readings, units, bill date and account number; another bill's frequency, payment method and the bill (or due date) it settled. A longer month prints short lines. Then the totals: electricity with its units, other bills, the total, and what is left to pay (while something is owed: what was paid this month). "Left to pay" of a past month counts the bills due in it that are still owed; a dash means their amount is not known.
- **Mark paid** takes one press and offers Undo for six seconds. Only an item's oldest line can be paid.
- **Paid this month** lists payments dated in the current month, archived items included.
- **Nothing owed** (C429): this month's paid bills stay on the invoice under an ALL PAID stamp, and Later stands open.
- **Past months** (C430): every payment and paid electricity bill belongs to the month it was paid in, back to the first one; a month without payments is kept. On a computer the arrows on the invoice turn it to that month; on a phone the invoice stays on what is owed and the arrows are on its paid part. A past month carries the stamp unless a bill due in it is still owed.
- **Summary** (C430, computer): while no bill is open, the card shows what was paid in the month looked at, the difference from the month before, electricity and bills apart, a usual month (the average of the last six finished months, from two on), the year so far, and what is next to pay.
- **Later** holds every active item with nothing to pay now, so it can still be opened.
- **Add and change on a slip** (C259, C355): Repeats, Once or Electricity; essentials shown, the rest under More. Changing an electricity bill changes its reading and amount only; an unchanged reading keeps the units printed on the bill.
- **Archive** hides an item under Archived, with Bring back. **Hold to delete**, and **Not paid** on a payment, hide the line at once and delete six seconds later unless Undo is pressed.
- **Every month** shows what recurring items come to (electricity and one-off bills not counted, BILL-003) and what was paid in each of the last six months, electricity included. It replaces the month calendar.
- A link to `/bills#item-<id>` or `/bills#electricity-bill-<id>` opens that line, in its month.

## Data and status

### Bills and subscriptions

An item stores its kind, name, frequency, next due date, optional usual amount, optional monthly anchor day, autopay flag, payment-method label, notes, and archive state. Frequencies are weekly, monthly, quarterly, yearly, or one-off. Payment history stores paid date, actual amount (optional), the date settled, note, and optional receipt.

- A payment records the due date it settles.
- A recurring payment advances the next due date by the item’s frequency while preserving a monthly anchor day (for example, a due day of 31 returns to 31 after February).
- A one-off item becomes finished after payment.
- Deleting the most recently recorded payment can restore the due date when no later manual schedule edit would be overwritten. Older payment history remains.
- A monthly non-autopay bill is processed on its bill day and can be paid from the following day. Its stored due date is the pay-by date. Other item types use their recorded next due date as the payable date.
- Autopay items remain visible as heads-up obligations. Never store card numbers; a payment-method field is a human-readable label only.

### Electricity bills

An invoice stores meter, issue (bill) date, reading date, previous/current reading, units, optional LKR amount, derived due date, optional paid date, and notes. Amounts use decimal-safe hundredths for totals.

- Due date is 30 calendar days after issue date. The app calculates and saves it; a submitted due date is ignored. Legacy rows with no due date derive it from issue date when read.
- The first reminder starts 10 calendar days after issue date (20 days before due). The normal due-day, pre-due push, and overdue handling continue until paid.
- Paid means a valid paid date is present. Marking unpaid clears that date. Paid invoices remain in history and on the paid receipt.
- An unpaid invoice remains owed when its meter is archived. Keep it visible and payable; do not let meter archival hide outstanding debt.
- Do not create new invoices against an archived meter.
- Electricity readings/units do not determine whether an invoice is paid. Payment status is an explicit dated action.
- Electricity bill statements are not uploaded to the Hub under the existing decision C74.

## Payable summary

The Bills page’s **To pay now** figure is a combined current obligation view, taken from two sources (the page prints them as one list):

1. Include the next scheduled occurrence for each bill/subscription item if it is overdue or due within the current 31-day period. Include overdue occurrences once. This is the existing S.5 window rule.
2. Add every unpaid recorded electricity invoice with a known amount, regardless of how far away its derived due date falls beyond the short-term calendar window. Electricity invoices are actual received bills, not forecasts.
3. Count an unpaid electricity invoice without an amount as an item without an amount; do not invent or estimate the amount.
4. Derive due date from issue date for every electricity invoice, including legacy rows with a null stored due date, and use it consistently in Upcoming, Reminders, status, and notification scheduling.
5. Do not count paid electricity invoices. Do not count electricity invoices twice by both adding them as scheduled occurrences and adding them as unpaid invoices.
6. If the viewer cannot see one of the source sections, the summary must not imply that it is an unrestricted household-wide total. Use only authorized data and label its scope as needed.

Keep the payable summary compact: show the total without per-category counts under it. Continue to report its scope when the viewer cannot see every source section.

## Upcoming, reminders, and commitments

- Upcoming entries require a date. Undated electricity invoices stay on the To pay paper, not assigned an invented day.
- Unpaid electricity invoices appear as date-based upcoming entries on their derived due date. Paid invoices show on the paid receipt by their paid date.
- An unpaid electricity invoice enters Reminders 10 days after issue, using its derived due date. Marking it paid stops its unpaid reminder. An archived meter does not silence it.
- Bills/subscriptions use recurrence rules from `src/features/bills/schedule.ts` and `src/features/bills/upcoming.ts`. Autopay items are still visible as heads-up items; their notification lead time is shorter under C56/C139.
- Electricity invoices may be displayed in Bills but are excluded from monthly commitments, which are based on recurring bill/subscription items only.

## Access and validation

- Bills and subscriptions require the `bills` section grant. Electricity invoices require `electricity_bills`. A viewer may see the combined page with access to either section; fetch and display each source only when allowed.
- Payment, edit, archive, and delete actions check server-side access. A hidden button is not an access control.
- Dates must be real calendar dates. An electricity due date is derived from its issue date and cannot be submitted independently. LKR amounts must be non-negative, valid decimals with at most two fractional digits.
- Missing amount is distinct from a legacy null due date. Never infer an amount from a date; derive the date from the issue date.

## Acceptance cases

| Case | Expected behavior |
| --- | --- |
| An electricity bill is issued on 5 Nov 2026 | It is due 5 Dec and first enters Reminders/sends its plan-ahead email on 15 Nov 2026. |
| A legacy unpaid electricity bill has a null stored due date and an issue date | Derive issue date +30 days for status, Upcoming, Reminders, and notifications. |
| An unpaid electricity bill has a due date 45 days away | Its amount is included in the payable summary; it appears in Upcoming when inside their horizon; it does not appear in the 31-day payable schedule unless overdue. |
| An unpaid electricity bill is overdue | Its amount is included once in the payable summary and it appears in date-based overdue views. |
| An unpaid electricity bill has no amount | It does not change the monetary total. |
| An electricity bill is marked paid | It leaves the unpaid total and unpaid reminders; the dated payment remains available in history. |
| An unpaid bill belongs to an archived meter | Keep it on the To pay paper, with the opened bill saying the meter is archived; include its amount if known; do not offer Add bill for that meter. |
| A November bill is paid on 3 Dec | It is listed in December. |
| A bill due in November is still unpaid in December | It is on the current invoice; November has no ALL PAID stamp. |
| A past month has two electricity bills and one other, all paid | The computer's invoice prints the details of all three, the totals, Left to pay 0 and the ALL PAID stamp. |
| A month has six bills | Short lines without details, then the totals. |
| A recurring bill item is due within the next 31 days | Include its next occurrence once in the payable summary and show its explanatory bill-date/pay-by wording. |
| A recurring item has multiple old dates due to an overdue schedule | Count the current overdue obligation once per item, not once per elapsed recurrence. |
| The viewer can see Bills but not Electricity | Do not query electricity data; state that the total covers the sections they can access rather than claiming it covers the whole household. |

## Implementation map

- Page composition and payable summary: `src/app/(app)/bills/page.tsx`.
- What is printed on the papers: `src/features/bills/paper.ts`, the details under a bill: `print.ts`; the papers and printers: `src/components/bills/papers.tsx`, `printers.tsx`.
- Scheduled item arithmetic: `src/features/bills/line.ts`, `upcoming.ts`, `schedule.ts`.
- Electricity unpaid totals: `src/features/electricity/overview.ts` (`unpaidTotal`).
- Electricity date-based occurrences/reminders: `src/features/bills/electricity.ts`, `src/features/reminders/sources/electricity-bills.ts`.
- Electricity invoice query, validation, and display: `src/features/electricity/queries.ts`, `bill-validate.ts`, `src/components/bills/slip.tsx`.
- Payment transitions: `src/features/bills/payments.ts` and the related server actions.

## Verification status

The payable summary uses every unpaid invoice. Due dates derive from issue date +30 days, with the first reminder at issue date +10 days. The Bills page hides the count explanations under the total. Archived meter bills remain visible whenever history exists, with Add disabled for archived meters. No live records were changed.

Verification: local lint and typecheck pass (one unrelated unused import warning remains in `src/components/cheques/cheque-form.tsx`); all Vitest tests pass (1,482/1,482); `pnpm build` passes. Playwright's vehicle-grid browser test passes; four environment-backed flows were skipped because this checkout has no local database or Clerk test credentials. The signed-in Bills flow includes assertions for calculated due date, the day-10 reminder, and the compact payable summary. GitHub CI passes and Vercel has deployed a preview; a signed-in browser review of Bills remains unverified.
