# Hub UI and UX review

> **History.** This review is of the 1.x design. The 2.0.0 redesign replaced the pages it describes; the current look is in
> [`DESIGN.md`](DESIGN.md) and the older ones in [`docs/HISTORY.md`](docs/HISTORY.md).

Reviewed 1 December 2026. This review covers the deployed Hub and SolarEdge sites, the local signed-out demo at desktop, 390 px, and 320 px widths, and the related UI code. A temporary local test account was used to exercise task editing, bill payment, reading validation, and the existing file-sharing flow. The account and its test records were removed after the walkthrough.

## Direction

SolarEdge works well because its first screen has a calm hierarchy: one useful status, short labels, generous space, and visual detail tied to live information. Hub should carry that clarity into its own identity. Its dark instrument panel, blue meter arcs, plate artwork, circuit timelines, and household language are already distinctive. Keep those elements, and let the next decision or action lead each screen.

## Screen scan

| Area | What works | Friction found | Action |
| --- | --- | --- | --- |
| Home | The greeting, urgent items, and area glances have a coherent visual language. | A long urgent list pushed electricity below the first phone viewport; the electricity ring led with used units. It also pushed the electricity summary below a short desktop viewport. The date and some metadata were very small. | Done: show the top three urgent items at all widths with a link to the rest, make combined room left the ring’s main number, and raise the date and urgent metadata size. Verified at 390 × 844 and 1280 × 740; the electricity summary begins in both first screens. |
| Electricity | The two instruments explain the slab rule visually and feel specific to this product. | The largest numeral was units used, while the product principle says units left should lead. The page description also led with used units. | Done: units left or over is now the main instrument number; usage remains legible under it. |
| Vehicles | The artwork, number plate, and detail tabs give each vehicle an identity. | The hero was tall enough to put “Needs you” below the first desktop viewport. | Done: reduced the desktop hero height while retaining its artwork and phone layout. |
| Bills | The amount due and linked due list give a useful overview. | The 60-day timeline repeated the due list and delayed actionable items on phones. View-only visitors saw payment and edit controls. | Done: due list comes first on phones; payment and file controls follow access levels. The timeline now explains its dots and gives the number of items and due days, while the linked list remains the way to open a bill. |
| Reminders | Grouping by urgency makes the cross-module list easy to scan. | The three-week visual strip occupied the first phone viewport before the overdue list. | Done: urgent rows lead on phones; the strip remains after the lists. |
| Tasks and Notes | Focused cards and ownership links make mixed household items understandable. | Demo and see-only users saw controls that server actions would refuse. Repeated Edit and Files rows added clutter. | Done: mutation controls now match access. Files only appear when present or upload is allowed. Next: consider a single details area for editable cards. |
| More and navigation | The rail and phone bar use a recognizable structure. | The signed-out demo was labelled “Signed in” and offered Sign out. There was no direct keyboard skip to content. | Done: account state is accurate; unavailable sign-out is hidden; a focusable skip link now targets the main content. |
| Sign in and Settings | The deployed sign-in form has a clear title, one main action, and consistent brand treatment. Settings groups rules, appearance, and account actions in code. | The sign-in form showed an empty frame while Clerk loaded. Owner Settings could not be visually assessed in the signed-out demo. | Done: the sign-in and sign-up cards now show a shaped form fallback, and faint settings row text has readable contrast. Owner-only Settings still need a visual review with an owner account. |

## Completed follow-up pass

- The temporary signed-in account exercised a lower-than-last-reading validation message without saving a meter reading, a rejected task cost with the title preserved, task creation/start/edit, one-time bill creation and payment, and file upload through the existing sharing test.
- The Home first screen was tightened at phone and laptop sizes. More of the useful electricity state is visible before scrolling.
- Important dates and status labels in Home, Bills, Tasks, and the Reminders strip were enlarged. The quiet token measures about 2.2:1 against cards in either theme, so it is now limited to decoration in the controls reviewed here; label text measures at least 4.79:1.
- Timeline text now states how many items fall on how many days. Linked due rows remain the primary interaction. Bills and Reminders retain their urgent-first phone order.
- Sign-in and sign-up show a form-shaped loading state. Bills and Reminders show page-shaped loading states. Empty task and bill messages now distinguish between an editor who can add and a viewer who cannot.
- The local browser check confirms keyboard focus returns after closing a reading sheet and Bills has no horizontal overflow at 200% zoom. The global reduced-motion rule was reviewed in CSS, and the skip link provides a direct path to main content.

## Remaining design work

1. **Owner Settings visual review.** Inspect the restricted owner pages with an owner account and check permission explanations, spacing, and form feedback. The temporary test account had limited grants, so this needs a separate permitted session.
2. **Richer timeline navigation.** The graphs now communicate density; a future iteration can let a selected due day open a grouped day view without making closely spaced markers hard to tap.
3. **Broader content audit.** Technical labels elsewhere still use 10–11 px type. Prioritize ones that carry a date, status, or decision as each feature is revisited.

The real-phone check feature and backup work are outside this UI pass.

## Physical iPhone walkthrough, 3 December 2026

Tested production Hub v1.0.1 from the iPhone 16 Pro Max Home Screen on iOS 27.0.1. Used Xcode Device Hub over USB to send taps and swipes on the physical device. The walkthrough covered Home, Vehicles, Electricity, Bills, Tasks, More, Reminders, Notifications, and the main Settings page. The Tasks screen still showed Notes in production. Its removal is already on staging.

### Verified gestures

- **Vehicles history.** Scrolled the list, opened a vehicle, swiped back from the left edge, and swiped forward from the right edge. Back restored the list's prior scroll position. Forward returned to the detail with its photo already visible on this warm run.
- **Vehicle tabs.** A swipe from inside Overview content switched to Documents after a visible delay. The initial frame still showed Overview, so the gesture appeared to have been missed.
- **Home refresh.** A downward pull from the top displayed the refresh indicator.
- **Electricity sheet.** Dragging the meter-reading sheet down by its handle dismissed it and returned visible focus to the opening button.
- **Secondary navigation.** Edge-back returned from Reminders and Notifications to More.

### Fix order

| Area | Observed on iPhone | Follow-up |
| --- | --- | --- |
| More account card | The card shows the avatar but the account text is missing and the sign-in label wraps and clips at the right edge while signed in. | Done: reserve a fixed avatar slot and allow the address and status to wrap inside a shrinkable card. |
| Form widths | The task sheet's Due date field extends past its column. The vehicle document search placeholder is clipped next to Add a paper. | Done: constrain the date grid and stack the document search and action on narrow screens. |
| Navigation feedback | Initial Vehicles and vehicle-detail loads briefly show large placeholders. Electricity and More briefly show a generic Connecting screen. The vehicle tab swipe gives little immediate feedback. | Done: destination-shaped loading views keep headings visible; recognized tab swipes announce and show the destination immediately. |
| Meter reading input | iOS offered a contact autofill suggestion while a numeric reading field was focused. The suggestion remained visible after swipe dismissal and into Bills until dismissed. | Implemented as native numeric inputs with decimal steps and explicit autocomplete suppression. Needs a physical iPhone check to confirm the contact row no longer appears and clears when the sheet closes. |
| Bills empty state | Two adjacent cards say nothing is due in the next 60 days. | Done: keep one due-window empty state; the zero-payable summary remains numeric without a second empty-state sentence. |

The first vehicle detail visit showed a loading placeholder, and one list photo appeared after its card was already visible. Cold photo load time and repeat download behavior were not established by this walkthrough. The Notifications page showed the phone's device status, but scheduled push delivery was not tested. No records were saved and no test push was sent. Resume device verification when Developer Mode is enabled again.

## Follow-up implementation, 10 December 2026

- The desktop sidebar is now a compact, icon-only blue rail with a clear active state; labels stay available to assistive technology and appear on hover or keyboard focus.
- The More account card now gives the avatar a stable-width slot and wraps long account details; its fallback matches the new minimum height.
- Electricity, More, Vehicles, and vehicle-detail routes now show destination-specific skeletons with their headings and navigation shape. The generic fallback no longer says “Connecting.”
- Vehicle tab swipes now show an accessible “Opening …” cue as soon as the gesture is recognized, then keep it briefly while navigation starts.
- Meter readings now use native number inputs with arbitrary decimal steps and explicit autocomplete suppression. The physical iPhone behavior still needs confirmation.
- Bills keeps a single empty-state sentence for the upcoming-payment window.
