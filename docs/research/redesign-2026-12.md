# Redesign research (21 December 2026)

Status: research only. Nothing here is decided. No app code has changed.

## Already recorded (please say if any of it has changed)

- Stack: Next.js 16 (R2). Hosting: Vercel, `hub.anujajay.com` (C62, C115).
- Sign-in: Clerk plus an allowed-email list. Sharing: Hidden, Read or Edit per section (ACCESS-001).

## Where the app is now

Checked in the signed-out demo on a local dev server.

- Dark, flat, blue, Geist. Instrument dials for meters, rendered vehicles with number plates.
- **Overlap bug:** on `/electricity` at about 1200 px wide, the large usage number covers the dial arc, the "0" label and the pace label.
- **Low density:** on Home at 375 px, one meter card fills the first screen. On Vehicles at about 1200 px, one scooter fills the window.

Production build, gzip size of the scripts referenced by each prerendered page:

| Page | JavaScript |
|---|---|
| Sign in | 204 KB |
| Home | 285 KB |
| Electricity | 290 KB |
| Vehicle detail | 309 KB (largest) |

CSS is 21 KB on each page. These figures leave out Clerk's own script and anything loaded later. LCP, frame rate and memory have **not** been measured.

## Conflicts between the new brief and written rules

| New brief | Written rule |
|---|---|
| Subtle idle animations, glossy accents | `DESIGN.md`: "No ambient motion, glowing effects, or repeated entrance animations." |
| Glassmorphism | `DESIGN.md`: flat content, one border or one shadow per surface. |
| Few labels and numbers | `DESIGN.md`: every visual has a text equivalent; HUB-009: readable, labelled controls. |
| Visual first | ELEC-003 and PRODUCT principle 1 say units **left** must lead. The live dial leads with units **used** (history below). |
| (identity) | `DECISIONS.md` C90 and C109 name Oxanium. The app and `DESIGN.md` use Geist since `3bc8038` (9 December). No decision entry records the change. |

## Apple's approach (Liquid Glass)

The flat design rule is dropped (C174).

Sources: [HIG: Materials](https://developer.apple.com/design/human-interface-guidelines/materials), [Meet Liquid Glass](https://developer.apple.com/videos/play/wwdc2025/219/) (WWDC25), [Get to know the new design system](https://developer.apple.com/videos/play/wwdc2025/356/) (WWDC25).

### The idea

Two layers. **Content** (lists, cards, figures) sits below. **Controls and navigation** float above it in glass. Glass shows what is a control and what is content, and lets the content stay in view underneath.

### Rules Apple gives

1. No Liquid Glass in the content layer. Content uses standard materials (blur, vibrancy, thicker or thinner) or solid fills.
2. Use it sparingly, on the most important functional elements.
3. Never glass on glass. What sits on glass uses fills and vibrancy.
4. **Regular** variant by default: it blurs and adjusts brightness to stay readable. **Clear** only over rich media, with bold content on top and a dimming layer (35% black over bright content).
5. Bigger glass is thicker: deeper shadow, stronger lensing, softer scattering.
6. Scroll edge effects: content dissolves as it passes under glass, instead of a hard divider.
7. Tint only the primary action. If everything is tinted, nothing stands out.
8. At rest, content and glass should not overlap.

### What makes it feel liquid

- **Lensing:** it bends light, it does not only blur it.
- **Highlights and shadows** that react to what is behind, and sometimes to device movement.
- **Response to touch:** it flexes and lights up from under the finger.
- **Materialising and morphing:** controls change shape between states and a menu grows out of its button.
- **Quiet at rest, alive on touch.** Apple's sessions do not ask for constant idle motion.

### Shape

Concentric corners (inner radius = outer radius minus padding), capsules for touch controls, rounded rectangles for dense desktop controls.

### Accessibility

Reduced transparency makes glass frostier, increased contrast makes it near black or white with a border, reduced motion calms the movement.

### Since 2025

Secondary reports say iOS 27 made the default less transparent and added a transparency slider under Settings, after legibility complaints ([gadgetbond](https://gadgetbond.com/apple-liquid-glass-transparency-slider-wwdc-2026/), [liquidglassdesign](https://liquidglassdesign.com/blog/ios-27-liquid-glass-changes)). Not checked against an Apple page.

### On the web

| Apple trait | Web | iPhone |
|---|---|---|
| Blur and brightness adjustment | `backdrop-filter: blur() saturate()` | Works |
| Lensing (refraction) | SVG displacement in `backdrop-filter` | Does not work |
| Edge highlight and shadow | Gradient border, inset and drop shadow | Works |
| Glow under the finger | Radial gradient at the pointer position | Works |
| Menu growing from its button | View transitions | Works |
| Scroll edge effect | Gradient mask with light blur | Works |
| Adapting to what is behind | Not automatic; we fix the tint per theme | n/a |

This can look close to Liquid Glass but cannot copy it on iPhone. The design is for our own identity, following the same layering rules.

## Meter number history

C87 put units left first. C109 (19 November) put units used first. The UI review of 1 December moved units left back. `6ed5269` (#295, 6 December, a "fix: polish" commit) put units used first again, with no decision entry. `CORE_RULES.md` (9 December) still says units left lead. The code is unchanged for now.

## Open questions

- Should sharing automations be part of this redesign? Assumed not until you say.
- Which devices must run smoothly?
- Location: time of day and current screen only, or GPS?
- May a motion package be added if a gesture needs it?

## Options and costs

### Glass

- `backdrop-filter` blur cost grows with blurred area and radius, and stacked blurs add GPU passes. The evidence is developer reports, not benchmarks: [W3Tweaks](https://www.w3tweaks.com/css/css-filter-backdrop-filter/), [setlist-roller#66](https://github.com/silverbucket/setlist-roller/issues/66).
- Apple's material is meant for the floating navigation and control layer, not for content, and not glass on glass (secondary summaries: [designed for humans](https://designedforhumans.tech/blog/liquid-glass-smart-or-bad-for-accessibility), [superapp](https://superapp.dev/blog/how-to-design-a-liquid-glass-app-for-ios)).
- True refraction (`backdrop-filter: url()`) works in Chromium only, so not on iPhone ([liquidglassdesign](https://liquidglassdesign.com/blog/liquid-glass-css-svg)).
- Safari and iOS do not support `prefers-reduced-transparency` ([caniuse](https://caniuse.com/wf-prefers-reduced-transparency)). A "reduce glass" switch would have to be in Settings.

Recommended: blur on the tab bar, rail, headers and sheets only. Cards stay solid with a gradient and a highlight edge for gloss. No new package. Not recommended: refraction libraries (no iPhone effect), blur on every card (scroll cost).

### Transitions and motion

| Option | Added JavaScript | Use | Limit |
|---|---|---|---|
| React `<ViewTransition>` (ships with React 19.3; no config in Next 16) | No library | Page changes, card to detail, loading to content | Older browsers do not animate; Safari may differ (`node_modules/next/dist/docs/01-app/02-guides/view-transitions.md`) |
| CSS transitions and keyframes | None | Press states, needles, idle loops | No physics, awkward to interrupt |
| `motion` with `LazyMotion` | About 6 KB first render, plus feature bundles loaded later ([motion.dev](https://motion.dev/docs/react-lazy-motion)) | Springs, drag, interruptible gestures | New package, needs your approval |

Same-document view transitions are in all three engines since October 2025 ([web.dev](https://web.dev/blog/same-document-view-transitions-are-now-baseline-newly-available)).

Recommended: the first two. Add `motion` only if a named gesture cannot be done well without it.

### Idle and ambient movement

- WCAG 2.2.2 (level A): motion that starts by itself, lasts over 5 seconds and sits beside other content needs a way to pause, stop or hide it ([W3C](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide)). So: a Settings switch, plus respect for reduced motion.
- Recommended: movement that carries data (current flowing to the live meter, a slow glow on an item due soon), only transform and opacity, stopped when the tab is hidden.
- Not recommended: a full-screen WebGL or canvas shader. It draws continuously, costs battery, and says nothing. A CSS gradient can give most of the atmosphere.

### Location awareness

The app currently blocks geolocation (`src/config/security-headers.ts`, `geolocation=()`, covered by a test). Time of day and the current screen need no permission. GPS would change that security setting and store or handle where you are.

## Design format (C175: design everything first)

| Format | For | Against |
|---|---|---|
| Claude Design canvas (private artifact; used for the hub vision and Phase S boards) | Boards side by side like Figma, clickable, built from HTML so blur and motion are real | Less hand-editing than Figma |
| Figma | Full hand-editing, familiar tool | The connector is not authorized yet; web blur, motion and cost are only approximated |
| One clickable prototype page | Closest to the real app on the phone, with switches for variants | Poor for seeing all screens at once |

Recommended: the Design canvas. Creating it uploads the mock-ups to claude.ai, so it needs your yes. Use sample data only.

## Proposed order

Round 1 (three directions) is on the [canvas](https://claude.ai/artifact/HybAA8nPmUXVtfwjWo4QYZ). Its look is dropped: black and grey like Resend, no gradient backgrounds (C179). Mix and match (C178).

1. Components page on the same canvas: pick one visual for each kind of data (C180). The test comes from the SolarEdge town: it is the thing itself, it is countable, the number stays, every state is honest, motion means something.
2. Screens built from the chosen components, with every state.
3. You approve. Then `DESIGN.md`, `CORE_RULES.md` and `DECISIONS.md` are updated to match.
4. Only then code, one issue and pull request into `staging` per screen.

Open: whether brand blue stays as an accent, the state colours (C92), the fonts, what the real meters look like, and which devices must run smoothly.

## Motion (C186)

Prototype: block 05 on the canvas's Components page.

- **Rolling figures:** a changing figure rolls like a mechanical counter. A higher wheel moves only as the wheels to its right pass 9. A large jump (page load) caps the fast wheels at two extra turns, so they do not strobe. A new value mid-roll continues from what is on screen. Reduced motion shows the value at once.
- **Page load:** the skeleton is the meter with blank wheels. The register rolls from the last bill's reading to today's while usage counts from 0.
- **Building it (later):** in Next.js the loading fallback and the content are separate trees. The meter therefore needs to be a client component that draws its own loading state, or use React `<ViewTransition>` on the reveal. No package is needed for the wheel maths.

Open: which other figures roll (to pay, countdowns, odometer), and whether the load animation plays on every visit or only when data was loading or has changed.
