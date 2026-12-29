# Core Product Rules

**Status:** Working baseline, assembled 2026-12-09 from current owner instructions, feature specs, and confirmed decisions. This is the cross-feature rules index; it does not replace detailed feature specs or the decision history.

## How to use this document

- Read this file and the relevant feature spec before changing product behavior.
- Stable rule IDs below name invariants. Detailed steps and edge cases stay in the linked feature spec.
- `DECISIONS.md` is a chronological record. A later confirmed decision supersedes an earlier one; do not treat an old row as current just because it appears in the log.
- `PRODUCT.md` explains purpose and users. `DESIGN.md` governs visual and interaction design. Feature specs govern their workflows. `PLAN.md` orders work; it does not authorize a behavior change.
- If these sources disagree, pause the affected behavior change, record the conflict in `docs/RULES_GOVERNANCE.md`, and get the owner’s decision. Do not resolve a product conflict by guessing from the current code.
- A feature change that affects a rule updates the relevant spec and its acceptance criteria in the same pull request. Code is evidence of implementation, not the authority for intended behavior.

Rule status: **Current** means supported by current owner-approved product intent; **Review** means this baseline needs a specific reconciliation before implementation relies on it.

## Product-wide invariants

| ID | Status | Rule |
| --- | --- | --- |
| HUB-001 | Current | The Hub is a private household admin tool. Keep household records and documents private; do not expose service secrets in the browser. |
| HUB-002 | Current | Use Asia/Colombo to interpret “today” and display time-based events. Store calendar-only business dates as dates, not timestamps, so they do not shift across time zones. |
| HUB-003 | Current | Money is in LKR. Keep units, thresholds, and other changeable product settings in configuration when the rule calls for it; do not scatter constants through screens. |
| HUB-004 | Current | Record what the user knows. Do not invent dates, measurements, payment outcomes, or estimates that cannot be explained. Make assumptions visible and correctable. |
| HUB-005 | Current | Preserve useful history when a record changes state. Do not silently overwrite dates or erase evidence needed to understand an earlier state. |
| HUB-006 | Current | Destructive changes, retention periods, and automatic deletion require an explicit decision. Until then, preserve records and private files. |
| HUB-007 | Current | Access is checked at the page, action, and private-file boundary. A visible control is not authorization; the server decides access. |
| HUB-008 | Current | Forms and screens must handle incomplete data and empty collections as normal states, with a clear next action and no fabricated values. |
| HUB-009 | Current | Keep the app usable on phones and keyboards. Provide visible focus, readable contrast, labelled controls, adequate touch targets, and respect reduced-motion preferences. |
| HUB-010 | Current | Deleting one record is held, then offers Undo for six seconds; what cannot be undone is held longer and says what goes (C350, C351). Older screens move to this as they are rebuilt. |

## Access and sharing

**Spec source:** [`docs/access-spec.md`](docs/access-spec.md); owner decision 2026-12-10.

| ID | Status | Rule |
| --- | --- | --- |
| ACCESS-001 | Current | A shared section is Hidden (no grant), Read only, or Edit. Edit includes every owner action within that section; there is no Add-only level. |
| ACCESS-002 | Current | Existing Add-only grants convert to Edit with a protected rollback record. Cheques and cheque return documents remain owner-only. |
| ACCESS-003 | Current | Electricity readings are everyone's at Edit, including the live meter (C188, C219). Electricity bills and other bills are granted independently; the standard invite preset groups the three as Edit. Vehicles and vehicle documents remain separate. |
| ACCESS-004 | Current | Enforce access on the server for pages, mutations, notifications, and private files. Attached records and files also obey the access of their parent section. |

## Domain rules

### Electricity

**Spec sources:** `DECISIONS.md` C82–C88 and the electricity rules in `PRODUCT.md` / `PLAN.md`.

| ID | Status | Rule |
| --- | --- | --- |
| ELEC-001 | Current | Meter readings are entered by a person; the system does not read meters automatically. Each meter is cumulative kWh, a reading is the whole units on its five digits (an older one with a decimal counts as its whole part), and a reading cannot be lower than its previous valid reading. There is no "meter replaced" option: a new physical meter is added as a new meter and the old one archived (C421). A swap found in older data still counts correctly. |
| ELEC-002 | Current | The household has two meters and only one is live at a time. The configured slab rule keeps one meter at or below 120 units and permits the other up to 180; the first meter to pass 120 becomes the 180-unit meter for that cycle. A finished cycle is judged the same way by its totals: the meter that used most may have up to 180, and any other above 120 was over (C413). |
| ELEC-003 | Current | Each meter shows the units used since its last bill, its limit, how far it is from it (a filling rim, warming colour and words), whether it is live, and its latest reading (C220, C242, C377). A line under the meters gives slab advice only when it needs action: the live meter is near its limit, any meter is over, or none is marked live and one is near; a resting meter near its limit only says "resting" with its units left (C403). A line also says when a meter check is due. Calculations must be explainable from recorded readings and the configured rule. |
| ELEC-004 | Current | In the paired-reading form a person types what they read. With two active meters and today's date, one typed reading that is higher than its last one is enough: the other meter takes its last reading, shown as "Same as last time", and can still be typed over. If the typed meter has not moved, for an earlier date, or with any other number of meters, every meter must be typed; until then the last reading only shows dimmed as a guide. No reading may be lower than its last one (C418, C421, C477). For today's date and a last reading at most 30 days old, only the last three digits are typed: the first two follow from the last reading, moving on by one when the three digits are lower than the last ones. When that makes the rise unusual, the form says which reading it counts as and asks before saving. Otherwise all five are typed (C478). If the meter then named as live is the one that was filled in, its real reading is asked for before that answer is saved; "Not now" leaves it as it is. Changing an earlier day always shows every meter; one that was not read that day may be filled in or left empty (C422). |
| ELEC-006 | Current | The meters always appear in the same order, the first one added on the left (Old Meter, then New Meter), on every page, form and chart. Which meter is live never changes the order (C418). On a phone, where one meter shows at a time, the page opens on the live one (C427). |
| ELEC-005 | Current | Do not add tariff or cost estimates until the tariff rule is explicitly decided. |

### Reminders

**Spec sources:** `DECISIONS.md` C139–C144, C303–C312 and C367; `src/features/reminders/`. Tasks and Notes are gone from the app (C303–C305, C367); their tables stay until the database cleanup.

| ID | Status | Rule |
| --- | --- | --- |
| REM-001 | Current | Reminder dates use the configured app time zone and are derived from active source records. A source supplies a destination link and meaningful item identity. |
| REM-002 | Current | Notifications are event-driven by the current notification rules: send nothing when there is nothing new, avoid repeats beyond the approved per-item limits, and honor each recipient’s current access and channel settings. C139–C144 supersede the early in-app-only notification decisions. This governs notification delivery, not the bell, whose card lists what is due (C461). |

### Vehicles

**Spec sources:** `DECISIONS.md` C24, C46, C71–C72, C112, C150; `src/features/vehicles/`.

| ID | Status | Rule |
| --- | --- | --- |
| VEH-001 | Current | Service reminders are date-based. Odometer values are history and validation context only; the system does not issue kilometre-based reminders. |
| VEH-002 | Current | Renewing a licence, insurance, or emission record creates a new dated record and preserves the previous record as history. Deleting the current record makes the newest one left of that type current again if it has not ended (C452). |
| VEH-003 | Current | Archived vehicles and superseded renewal records do not produce active vehicle reminders. Do not remove their retained history as a side effect. |
| VEH-004 | Current | Keep vehicle photos proportional and uncropped unless the owner chooses a crop. Responsive grids may change card size and count per row, but must not stretch the image or individual cards to fill a short row. |

### Bills and subscriptions

**Spec sources:** [`docs/bills-spec.md`](docs/bills-spec.md), `DECISIONS.md` C56–C59, C74, C106, and C110.

| ID | Status | Rule |
| --- | --- | --- |
| BILL-001 | Current | Track recurring and one-off items in LKR, including the due date, frequency, autopay state, and payment method label. Never store payment-card numbers. |
| BILL-002 | Current | Marking an item paid records a dated payment and advances recurring items according to their frequency; one-off items become complete. Keep payment history. |
| BILL-003 | Current | Electricity bills are listed, paid and changed on the Bills page, in the one list with the other bills (C106, C245). They are not counted in recurring commitments. Bill statement PDFs are not stored. |
| BILL-004 | Current | An electricity bill is due 30 calendar days after its issue date. The reminder starts 10 days after issue (20 days before due), with normal due/overdue handling continuing until paid. Legacy rows without a stored due date derive it from the issue date. The payable total includes every unpaid bill with a known amount regardless of date or schedule horizon. |

### Received cheques

**Spec source:** [`docs/cheques-lifecycle.md`](docs/cheques-lifecycle.md), the owner’s clarifications of 2026-12-08 and 2026-12-09.

| ID | Status | Rule |
| --- | --- | --- |
| CHEQ-001 | Current | Store only known cheque details. A blank signed cheque is distinct from a regular deposit cheque; a regular cheque may be undated. Do not require or collect a cheque number. |
| CHEQ-002 | Current | The written cheque date is the earliest usual deposit day, not proof of actual deposit. Recording the actual deposit date stops deposit reminders while the bank result is pending. |
| CHEQ-003 | Current | Realised cheques and settled bounced/unrealised cheques are complete. Bounced/unrealised cheques remain unresolved and retained until settled. Keep return CRN documents separate from front/back photos. |
| CHEQ-004 | Current | Blank cheques can be written and deposited, returned to issuer, or marked discarded/lost. These outcomes remain distinct and reversible through the documented lifecycle. |
| CHEQ-005 | Current | No automatic retention or deletion is approved. Follow the open retention decision in issue #300 and the lifecycle spec. |
| CHEQ-006 | Current | Status history is only ever added to. Undoing a move adds an entry and restores what the cheque was before that move (C386). |

### Files, images, and storage

**Spec sources:** `DECISIONS.md` C19, C27, C33–C34 and current upload/access code.

| ID | Status | Rule |
| --- | --- | --- |
| FILE-001 | Current | User files live in private storage. The database stores file metadata and an object path; viewers get access-checked, short-lived or private responses. |
| FILE-002 | Current | Validate file type and size on the server before granting an upload path, then validate the stored object before recording it. |
| FILE-003 | Current | A new photo the browser can open is shrunk to at most 1920 pixels on its longest side and stored as WebP; the full-size original is not kept. When that saves little, or the browser cannot open the photo (HEIC in some browsers), it is stored unchanged. PDFs and photos already stored are left alone (C368). |

### Warranties

**Spec source:** [`docs/warranties-spec.md`](docs/warranties-spec.md), DECISIONS C171, C277 to C290, C385.

| ID | Status | Rule |
| --- | --- | --- |
| WARR-001 | Review | Record only the warranty the seller or maker gave; never work out a legal or assumed period. |
| WARR-003 | Current | Each item is private (owners only) or shared (follows the Warranties grant). The server enforces it on pages, actions and private files. Warranties send no reminders or notifications (C282). |

## Feature-spec minimum

Every feature spec should state:

1. Owner intent and scope, with links to relevant decision IDs.
2. Entities, allowed states, and state transitions.
3. Required, optional, unknown, and invalid data.
4. Access rules for viewing, changing, deleting, and opening files.
5. Reminder or notification behavior, including when an item stops reminding.
6. History, archive, retention, and deletion rules.
7. Edge cases and user-visible error recovery.
8. Acceptance examples, including empty, incomplete, and corrected records.
9. Code entry points and verification evidence, kept separate from the normative rules.

## Open rule reviews

These are not decisions. Track and resolve them through the plan in [`docs/RULES_GOVERNANCE.md`](docs/RULES_GOVERNANCE.md):

- Conflicts between historical decision entries, current product intent, and implementation.
