# Personal Hub design system

**Direction:** Category standard, executed with product-specific clarity and the Hub's signature blue identity. Simplify layout and hierarchy without discarding the brand or meaningful instrument visuals.

**Product truth:** The Hub is a private household workspace. Home prioritizes Electricity & Bills, then Vehicles and owner-only Cheques; Tasks & Notes follow when available. Each person sees or edits only the sections granted to them. Read `CORE_RULES.md` and the feature specifications before changing any behavior.

## Design principles

- Put the next useful action and the information that explains it together.
- Keep Electricity & Bills first in navigation and page hierarchy; Vehicles and Cheques remain independent sections.
- Use labeled navigation and plain language. Icon-only controls must have accessible names and visible labels where people need to orient themselves.
- Remove repeated summaries, labels, decorative eyebrow text, generic icon tiles, and containers that do not help someone decide or act.
- Use visual instruments when they encode a real value: meter readings, slab limits, progress, and comparison. Each visual must have a text equivalent and explain its scale.
- Use icons from Lucide React consistently. Pair unfamiliar icons with a visible label.
- Support light, dark, and system theme choices. Preserve the existing dark default.
- Keep vehicle photos proportional and uncropped unless the owner chooses a crop. Keep cheque photos visible and optimized through the shared upload pipeline.

## Tokens

The source of truth is [`src/theme/theme.css`](src/theme/theme.css). Use semantic tokens instead of page-specific color literals.

| Role | Light | Dark |
|---|---|---|
| Background | `#ECF0F5` | `#11151D` |
| Surface | `#FFFFFF` | `#1A2230` |
| Raised surface | `#F5F7FA` | `#222D3D` |
| Text | `#171D29` | `#F2F5FA` |
| Secondary text | `#4B5566` | `#A3ADBD` |
| Border | `#D5DBE4` | `#303B4B` |
| Primary action | `#2869D8` | `#4388F5` |
| Selected surface | `#DCE8FD` | `#1D355A` |
| Success | `#167A52` | `#3DD68C` |
| Due soon | `#80500F` | `#F1C478` |
| Overdue | `#A93632` | `#F08A80` |

State colors communicate recorded state only and always appear with text or an icon. Keep the primary action color for actions and current selection.

## Type and shape

- Geist Sans for interface text and titles; Geist Mono for dates, meter values, plates, amounts, and aligned measurements.
- Establish hierarchy with readable size and weight changes. Avoid oversized display numbers for decorative effect and avoid all-caps micro-labels as a substitute for headings.
- Base corner radius is 10px. Most controls use 8–10px; cards and dialogs use 12–16px. Reserve pill shapes for chips and compact status marks.
- Use one clear border or one soft shadow to define a surface, not both. Keep ordinary content flat and let spacing separate sections.
- Minimum 44px touch targets on coarse pointers. Body text and controls must remain readable at mobile widths and browser zoom.

## Layout and navigation

- Desktop: a compact, icon-only left navigation rail; Home, Electricity, Vehicles, Bills, Cheques, Tasks & Notes, with owner Settings separate. Keep accessible names and show labels on hover or keyboard focus. Keep Reminders beside the profile control in the page header.
- Phone: retain a five-item bottom bar; put the most frequently used pages first and keep the current destination visibly selected.
- Page headers use one title, optional short explanation, relevant page actions, reminders, and profile. Do not repeat the page name in decorative label rows.
- Start with the task’s essential value and action, then supporting records and history. Use responsive columns only where they improve comparison or save scrolling.
- Lists are the default for records that users compare or manage. Cards are reserved for media, distinct instruments, or grouped actions that benefit from separation.

**Warranties** is a list of cards, items in use first. Each card shows the name, brand and room, one chip saying when the next cover ends (the words carry the meaning, the colour repeats it), and a Private tag for owners. The item page holds Cover, Receipt and warranty card, Details and Claims. It is reached from the desktop rail and from More on a phone.

## Data visuals and motion

- Electricity meters use a real scale with a labeled reading, units used, current limit, live/idle state, and last-read date. Mark the 120 and 180 limits without relying on color alone. The needle follows the underlying reading and uses a short easing transition.
- Charts use the existing calculations and include a readable text summary, clear units, period boundaries, and missing-data states. Never invent values, infer an unknown reading, or present a forecast as a measurement.
- Use small section icons to identify electricity, bills, vehicles, cheques, tasks, and settings. Keep their stroke weight consistent and their size subordinate to labels.
- Animation explains a data change or state transition. No ambient motion, glowing effects, or repeated entrance animations. Respect `prefers-reduced-motion`.

## Forms, states, and accessibility

- Preserve the existing workflows and server-side authorization. Visual controls must never imply access a person does not have.
- Labels sit above fields; optional fields say so. Show inline validation and preserve entered values after recoverable errors.
- Provide deliberate empty, loading, error, disabled, overdue, and complete states. Empty states say what belongs there and offer one useful next action.
- Maintain keyboard access, visible focus, semantic headings, accessible names, sufficient contrast, and non-color cues for status.

## Reference bar

- [SolarEdge](https://solaredge.anujajay.com/): clear live readings, explanatory gauges, and period comparisons. Borrow the data-visualization discipline, not its colors or layout.
- [SkillsUI](https://skillsui.app/skills): useful examples of restrained dashboard hierarchy and varied data views. Treat the catalogue as inspiration, not a template.
- [Dribbble](https://dribbble.com/): broad visual references only. The dashboard search requested a bot check and was not used.

These references are not implementation assets. Use the Hub’s own real records, product language, and local brand mark.
