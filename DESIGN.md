# Personal Hub design system

**Direction:** Category standard, executed with product-specific clarity and the Hub's signature blue identity. Simplify layout and hierarchy without discarding the brand or meaningful instrument visuals.

**Product truth:** The Hub is a private household workspace. Home prioritizes Electricity & Bills, then Vehicles and owner-only Cheques; Each person sees or edits only the sections granted to them. Read `CORE_RULES.md` and the feature specifications before changing any behavior.

## Design principles

- Put the next useful action and the information that explains it together.
- Keep Electricity & Bills first in navigation and page hierarchy; Vehicles and Cheques remain independent sections.
- Use plain language. Menus are icons only (C205); every icon-only control has an accessible name.
- Remove repeated summaries, labels, decorative eyebrow text, generic icon tiles, and containers that do not help someone decide or act.
- Use visual instruments when they encode a real value: meter readings, slab limits, progress, and comparison. Each visual must have a text equivalent and explain its scale.
- The menus and header use the hub's own icon set (`src/components/shell/icons.tsx`, C322 to C325): one thin line, rounded ends. Elsewhere Lucide React stays until that page is redrawn.
- Dark only for now (C357). No page offers a light look or a theme choice; the emails keep a light version (C353).
- **This is the look of 2.0.0** (PLAN.md, Phase X, C174 to C474). Where this file and a later decision differ, the decision log wins. Earlier looks are kept in [`docs/HISTORY.md`](docs/HISTORY.md).
- Keep vehicle photos proportional and uncropped unless the owner chooses a crop. Keep cheque photos visible and optimized through the shared upload pipeline.

## Tokens

The source of truth is [`src/theme/theme.css`](src/theme/theme.css). Use semantic tokens instead of page-specific color literals.

| Role | Value |
|---|---|
| Background | `#000000` |
| Surface | `#0A0A0A` |
| Raised surface | `#17181A` |
| Text | `#F0F0F0` |
| Secondary text | `#A1A4A5` |
| Hairline | white at 10% |
| Control edge | white at 28% |
| Primary action | `#F0F0F0` with black text |
| Mark and focus ring | `#4388F5` |
| Close to a limit, due soon | `#FF9138` |
| Good for now, on Vehicles' due dates and Warranties (C443) | `#7CD68A` |
| Filling a button while it saves, nothing else (C418) | `#3DDC84` |
| Late, over | `#FF4D55` |

State colours communicate recorded state only and always appear with text or an icon. On Vehicles the days ring is green over 30 days, orange from 30 and red only when late; the number, name and date beside it stay white and grey (C443). The odometer form writes the km driven in the same green (C451). Blue is for the mark and the focus ring, not for actions.

## Type and shape

- Geist Sans for interface text and titles; Geist Mono for dates, meter values, plates, amounts, and aligned measurements.
- Establish hierarchy with readable size and weight changes. Avoid oversized display numbers for decorative effect and avoid all-caps micro-labels as a substitute for headings.
- Base corner radius is 10px. Most controls use 8–10px; cards and dialogs use 12–16px. Reserve pill shapes for chips and compact status marks.
- Use one clear border or one soft shadow to define a surface, not both. Keep ordinary content flat and let spacing separate sections.
- **One picture on every screen (C400).** Up to 1800px of page the sizes are as designed; on a wider window the root text size grows and everything grows with it. So write sizes in rem (`text-[0.6875rem]`, or `rem(11)` from `src/lib/rem.ts` for a drawing), never px, except hairlines and text inside a `viewBox` drawing. Check every visible change at 1800x950 (Mac, 80%), 3200x1640 (32-inch monitor, 80%), 1366x650 and 1708x812 (laptop, 100% and 80%), 440x850 and 430x826 (iPhone 16 and 14 Pro Max).
- Minimum 44px touch targets on coarse pointers. Body text and controls must remain readable at mobile widths and browser zoom.

## Vehicle drawings

A vehicle without a photo is drawn as a car, bike or scooter in slate grey, whole and never cropped, with a pool of soft grey light and a contact shadow on the floor. No coloured light, floor grid or ground line (C323). The number plate is drawn as issued in Sri Lanka wherever it shows (C271). A photo on the vehicle's own page fills the right side of the section up to its edges and fades only to the left, into the dark behind the words; a tall one loses some sky and ground (C438, `hero-photo.tsx`). Before a photo arrives its own blurred small copy stands there and the photo fades in over it, never the drawing; the photo in the list is carried into the vehicle's page (C439, `photo-memory.ts`).

## Layout and navigation

- Desktop: a floating, rounded, icon-only rail; the mark on top is Home, then Electricity, Bills, Vehicles, Cheques, Warranties. Settings stands alone at the bottom of the rail (C469). Phone: a floating glass pill with Home, Electricity, Bills, Vehicles, More. The mark carries a moving light only at Home, and on hover on a computer; it is still with reduced motion (C344, C345). The selected section sits in one clear piece of glass whose rim catches the light; it slides from icon to icon at the click, fast at first and landing softly, and quicker when you switch quickly (C401, C402). At Home the moving mark alone shows where you are: the glass glides there and dissolves as it arrives; with reduced motion the glass stays (C399).
- A row of tabs or a two-way switch with a filled highlight uses `useGlide` and `GlidePill` (`src/components/shared/glide.tsx`), or `Either` in a form: the highlight glides to the choice, never jumps (C473).
- Home on a computer (C470): the two meters hang on slack, twisted cables from the top of the page, and everything else stands on one turntable in order of date, drawn with the app's own papers, leaves, vehicles and items. Things are sized in hundredths of the disc's width, so the whole picture grows with the screen. It turns by itself, waits under the pointer or the keyboard, and stands still with reduced motion. A part switched off in Settings is a pin (C471). On a phone Home is meters, next up and tiles.
- Phone: retain a five-item bottom bar; put the most frequently used pages first and keep the current destination visibly selected.
- A date is picked in the hub's own calendar, never the browser's: `<Input type="date">` opens it (C416).
- A text field with suggestions uses `SuggestInput`, never a `<datalist>`: one tap shows every choice in the calendar's look, the picked one white, and own words stay possible (C447).
- A field that picks one of a fixed set uses `SelectInput`, never a `<select>`: the same list, without own words (C449).
- Page headers use one title, optional short explanation, relevant page actions, the bell, and the profile bubble (account, Settings on computer, Sign out). Both round buttons open the same clear glass card, which grows out of its button (`components/shell/header-card.ts`, C461, C465). A person is always shown as one of the hub's own characters (`components/avatars/`, C466), never a photo from Google: dark household objects with a thick outline, one bright colour for the face, open eyes and a kind expression. Do not repeat the page name in decorative label rows.
- The bell opens a glass card that grows out of it and hangs under it, lined up with the page's right edge (C461): what is late, the next 7 days and the next 30, then this device's switch. The page behind is neither dimmed nor moved. Its red dot shows only while something is late. There is no Reminders or Notifications page.
- Start with the task’s essential value and action, then supporting records and history. Use responsive columns only where they improve comparison or save scrolling.
- Lists are the default for records that users compare or manage. Cards are reserved for media, distinct instruments, or grouped actions that benefit from separation.

**Settings** shows what it changes (C462). On a computer the list of sections stays at the left, the chosen one under the menu's clear glass, and the section stands in two columns: what you set, and a picture of the result that follows every tap, saved or not. A picture never holds a figure of the house. A section with nothing to picture uses the second column for its next group. On a phone each section is one column; the small phone is left out there. Forms grow out of their button; a person or a meter is one row that opens the rest.

**Warranties** is a wall of drawings, one per thing (C275 to C286, C458 to C460): the protective film on each is the time left, orange in the last 30 days, gone and the drawing grey once ended. A tile grows into the item's page, which holds the drawing, whether it is still under warranty, the shop, serial number and purchase, and the receipt. The drawing is picked from the item's name and can be changed; a thing with no drawing is a plain parcel, never something that only looks like it. Add and Edit grow out of their button, and the film follows the dates while they are changed. It is reached from the desktop rail and from More on a phone.

## Data visuals and motion

- Electricity meters use a real scale with a labeled reading, units used, current limit, live/idle state, and last-read date. Mark the 120 and 180 limits without relying on color alone. The needle follows the underlying reading and uses a short easing transition.
- Charts use the existing calculations and include a readable text summary, clear units, period boundaries, and missing-data states. Never invent values, infer an unknown reading, or present a forecast as a measurement.
- Page titles carry no icon.
- Animation explains a data change or state transition. No ambient motion, glowing effects, or repeated entrance animations. Exceptions: the meters count up to their figures when the hub is opened or fully refreshed, once per load (C186, C407); on an ordinary refresh only the units used and the tenths spin, in 0.6 seconds (C408). And the Electricity charts grow into place when they come into view (C414). When a vehicle's page opens, each grey bar becomes its words from left to right, the date rings fill and the odometer's line is drawn, once per opening (C444). The form for changing a reading grows out of the row that was pressed and goes back into it (C419). Respect `prefers-reduced-motion`.

## Forms, states, and accessibility

- A wrong field turns red, nudges once and says why in one short sentence under it (C436). This is automatic for every form (`components/shell/field-errors.tsx`): use `required`, `min`, `max` and `type`, wrap the field in its `<label>`, and never use the browser's bubbles or `window.confirm`. Saving uses `SaveButton`, in every form: it is grey by itself while a `required` field is empty (never for a wrong one, which must be able to say so), and `useSaveForm` keeps it grey until something changed (C450); deleting uses `HoldButton`.
- A loading screen shows at once what is already known (frames, headings, and what the list knew), and a `Slot` for each value still to come. The page uses the same `Slot`, in the same text style, around the value and sits in `Arrival`, so nothing is swapped and nothing jumps (`components/shared/slot.tsx`, `arrival.tsx`, C444). Where one grey block is enough, `Skeleton` has the same light. Tiles keep their frames and only the contents arrive, and there are as many tiles as this device showed last time (`last-shown.tsx`, C472). An SVG gradient needs an id of its own for each drawing: the loading screen and the page left behind stay in the document, hidden.
- A form opened from a button grows out of it (`grow` on `SheetButton`, `growFrom` on `SheetPanel`).
- Preserve the existing workflows and server-side authorization. Visual controls must never imply access a person does not have.
- Labels sit above fields; optional fields say so. Show inline validation and preserve entered values after recoverable errors.
- Provide deliberate empty, loading, error, disabled, overdue, and complete states. Empty states say what belongs there and offer one useful next action.
- Maintain keyboard access, visible focus, semantic headings, accessible names, sufficient contrast, and non-color cues for status.

## Reference bar

- [SolarEdge](https://solaredge.anujajay.com/): clear live readings, explanatory gauges, and period comparisons. Borrow the data-visualization discipline, not its colors or layout.
- [SkillsUI](https://skillsui.app/skills): useful examples of restrained dashboard hierarchy and varied data views. Treat the catalogue as inspiration, not a template.
- [Dribbble](https://dribbble.com/): broad visual references only. The dashboard search requested a bot check and was not used.

These references are not implementation assets. Use the Hub’s own real records, product language, and local brand mark.
