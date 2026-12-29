# Access and sharing spec

**Status:** Current owner decision (2026-12-10). This spec is normative with `CORE_RULES.md` HUB-007.

## Grant levels

Each shared section has three states:

- **Hidden:** no grant row exists; the section and its records are unavailable.
- **Read only:** the person can view records and files covered by the grant, but cannot create, change, delete, or upload.
- **Edit:** the person can perform all actions an owner can perform within that section, including create, change, delete, and file upload/removal.

There is no Add-only level. Existing Add grants are converted to Edit, as explicitly approved by the owner. Cheques and cheque return documents remain owner-only and cannot be granted.

## Sections and relationships

- **Electricity readings are everyone's** (2026-12-21, C188, C210, C219): every person who has been let in can view meters and usage, add, change and delete readings, and set the live meter, whatever else they were given. It cannot be hidden or set to Read only, and they hear its notices. Meters, slab rules and everything owner-only stay with the owners.
- Electricity bills and other bills/subscriptions are granted independently (C247). The standard invite preset grants Edit to those three sections together because electricity and bills are the common household share.
- Vehicles and vehicle documents remain separately grantable. A vehicle cover photo follows Vehicles; other vehicle papers follow Vehicle documents.
- Reminders reflect the sections a person can see. Attached files obey the access of the record they belong to; a file with no section (left from the removed Tasks and notes) is for owners only.
- There is no Tasks and notes permission (C367). Stored `tasks_notes` grants are ignored and not rewritten.
- Notifications hang from the bell (C461): what is due, for a person with Reminders, and their own devices. The hub's switches, forecast, daily check and send log are Settings › Notifications, rendered and queried only for owners. Settings, reached from More or the bottom of the rail, is the owners', except What Home shows (below).
- **What Home shows** (C196, C199, C200): everyone who has been let in chooses which Home tiles they see (Bills, Vehicles, Cheques), listing only what they may see; the meters and every date always show. A part switched off loses its tile on a phone and becomes a small pin on a computer's turntable (C471). A shared person reaches it from More on a phone and from the bottom of the rail on a computer (C469), on a Settings page that holds only this; every other Settings page and the CSV export refuse them. The demo and people waiting for approval have no Settings. What is stored is each person's hidden tiles, so a newly shared section starts shown, and it is removed with the person. It changes only the phone's tiles, never a list of dates (C202), and grants nothing.
- **Characters** (C466): everyone who has been let in picks their own avatar from the hub's collection. The admin's one is shown to everyone but only an owner can use it; the server refuses it to others. An owner sees people's characters in People and roles.
- Cheques, including cheque photos and return CRN files, are owner-only.

## Enforcement

The server enforces access at page loads, actions, notifications, and private file routes. Hiding a control is not authorization. Read-only access may not trigger an action that asks the person to make a change, and an action must check Edit again when submitted.

## Migration and rollback

Migration `0029_quiet_access_levels` copies each Add grant's person and section into the RLS-protected `access_grant_add_rollback` table, then changes the grant to Edit. A database trigger also converts and records any Add written by an older app instance during rollout. Reads normalize any remaining legacy Add row to Edit; new application writes accept only Read only or Edit. Do not remove that compatibility until all deployed instances are upgraded and the rollback window is closed.

To roll back safely, first drop the `access_grants_add_to_edit` trigger, then restore a grant to Add only when it still has Edit and its `(person_id, area)` is recorded in `access_grant_add_rollback`; leave all other Edit grants untouched. After a successful rollback or after the agreed rollback window, a separate contract migration can remove legacy Add acceptance and the rollback table.

```sql
DROP TRIGGER access_grants_add_to_edit ON public.access_grants;
UPDATE public.access_grants AS grant_row
SET level = 'add'
FROM public.access_grant_add_rollback AS old_grant
WHERE grant_row.person_id = old_grant.person_id
  AND grant_row.area = old_grant.area
  AND grant_row.level = 'edit';
```

## Acceptance checks

- A person with no grants can take a reading and switch the live meter, and cannot see electricity bills.
- Settings only offers Hidden, Read only, and Edit.
- A shared person opening Settings sees only What Home shows with a switch per section they may see; Meters and rules, Reminders, Notifications, Data and backup, People and roles and the CSV export are refused.
- A person with only electricity bills can switch the Bills tile; no one but an owner can save a Cheques choice; one person's choice never changes another's.
- Read only can view a section but server actions reject every write or file mutation for it.
- Edit can use all section actions, including deletion and file management.
- An old Add grant resolves as Edit, and migration preserves a rollback record before conversion.
- Cheques remain inaccessible to every non-owner regardless of submitted form data.
- Standard invite grants Edit to electricity readings, electricity bills, and bills/subscriptions; presets do not grant Cheques.

## Invitation email (C353)

The invitation email lists each section the person gets, one row each, with Read only or Edit. Its only picture is the fixed band at the top, the same address in every email.

| Example | Result |
|---|---|
| An invite with Vehicles at Edit and Bills & subscriptions at Read only | Two rows: "Vehicles, Edit" and "Bills & subscriptions, Read only". |
| The mail app blocks pictures | The name still shows on the black band; nothing else is missing. |

## Signing in and invitation links

The methods are a code by email and Google (C66). Signing in grants nothing by itself; the checks above are unchanged.

- A sign-up link with a code that works welcomes the person by the inviter's first name and shows no address (C154).
- A link with a code that ended (14 days), was used, was withdrawn or never existed shows "This invite has burned out." with **Ask to join** (sign-up without the code, which waits for approval) and **Sign in**. It never says which of these it was and shows no name or address (C361 to C364, replacing C154's "a bad code looks exactly like no code").

Acceptance checks:

- A working code shows "invited you" and never the invited address.
- An unknown, ended or used code shows the burned-out page, the same words for each.
- No code shows the plain form.
- If the code cannot be looked up (a database fault), the plain form is shown, never the burned-out page.
