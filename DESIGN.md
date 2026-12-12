---
name: InstaAudit
description: Follower history read as a midnight metro line; who left between two stations, answered first.
colors:
  enamel: "#0b1230"
  enamel-deep: "#070c22"
  enamel-raised: "#111b42"
  enamel-high: "#18245a"
  rule: "rgba(245, 243, 234, 0.1)"
  rule-strong: "rgba(245, 243, 234, 0.2)"
  porcelain: "#f5f3ea"
  porcelain-dim: "#b4bddb"
  porcelain-faint: "#7f8bb4"
  cobalt: "#3d7bff"
  cobalt-bright: "#6b9bff"
  cobalt-soft: "rgba(61, 123, 255, 0.16)"
  cobalt-fill: "#2f66e8"
  cobalt-fill-hover: "#285bd8"
  scarlet: "#ff4b55"
  scarlet-soft: "rgba(255, 75, 85, 0.14)"
  scarlet-hover: "#ff6a72"
  scarlet-ink: "#ffd9db"
  amber: "#ffc20e"
  amber-soft: "rgba(255, 194, 14, 0.14)"
  amber-ink: "#ffeab0"
  green: "#2ecc71"
  green-soft: "rgba(46, 204, 113, 0.14)"
  signal-white: "#ffffff"
typography:
  display:
    fontFamily: "Sofia Sans Condensed, Overpass, system-ui, sans-serif"
    fontSize: "clamp(72px, 10vw, 112px)"
    fontWeight: 800
    lineHeight: 0.86
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Sofia Sans Condensed, Overpass, system-ui, sans-serif"
    fontSize: "clamp(40px, 6vw, 60px)"
    fontWeight: 800
    lineHeight: 0.98
    letterSpacing: "-0.01em"
  figure:
    fontFamily: "Sofia Sans Condensed, Overpass, system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Sofia Sans Condensed, Overpass, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 800
    lineHeight: 1.05
  station:
    fontFamily: "Sofia Sans Condensed, Overpass, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 800
    letterSpacing: "0.03em"
  sign-label:
    fontFamily: "Sofia Sans Condensed, Overpass, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 700
    letterSpacing: "0.12em"
  body:
    fontFamily: "Overpass, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "tnum"
  lead:
    fontFamily: "Overpass, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.5
  control:
    fontFamily: "Overpass, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "14px"
    fontWeight: 600
  meta:
    fontFamily: "Overpass, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "13px"
    fontWeight: 400
  mono:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    fontSize: "0.86em"
rounded:
  sm: "8px"
  pill: "10px"
  md: "12px"
  lg: "16px"
  dialog: "20px"
  full: "50%"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  gutter: "28px"
components:
  button:
    backgroundColor: "{colors.enamel-raised}"
    textColor: "{colors.porcelain}"
    typography: "{typography.control}"
    rounded: "{rounded.sm}"
    padding: "0 16px"
    height: "40px"
  button-hover:
    backgroundColor: "{colors.enamel-high}"
  button-primary:
    backgroundColor: "{colors.cobalt-fill}"
    textColor: "{colors.signal-white}"
    typography: "{typography.control}"
    rounded: "{rounded.sm}"
    padding: "0 16px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.cobalt-bright}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.porcelain-dim}"
    rounded: "{rounded.sm}"
    padding: "0 10px"
    height: "40px"
  button-ghost-hover:
    backgroundColor: "{colors.enamel-raised}"
    textColor: "{colors.porcelain}"
  button-danger:
    backgroundColor: "{colors.scarlet}"
    textColor: "{colors.enamel-deep}"
    rounded: "{rounded.sm}"
    padding: "0 10px"
    height: "30px"
  icon-button:
    backgroundColor: "transparent"
    textColor: "{colors.porcelain-dim}"
    rounded: "{rounded.sm}"
    size: "34px"
  panel:
    backgroundColor: "{colors.enamel}"
    rounded: "{rounded.lg}"
    padding: "24px"
  search-field:
    backgroundColor: "{colors.enamel-deep}"
    textColor: "{colors.porcelain}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "46px"
  segmented:
    backgroundColor: "{colors.enamel-deep}"
    rounded: "{rounded.md}"
    padding: "4px"
  segmented-current:
    backgroundColor: "{colors.enamel-high}"
    textColor: "{colors.porcelain}"
    rounded: "{rounded.sm}"
    height: "38px"
  slot-toggle-active:
    backgroundColor: "{colors.cobalt-fill}"
    textColor: "{colors.signal-white}"
    typography: "{typography.sign-label}"
    width: "32px"
    height: "28px"
  station-tag:
    backgroundColor: "{colors.enamel}"
    textColor: "{colors.porcelain}"
    rounded: "{rounded.full}"
    size: "26px"
  count-pill:
    backgroundColor: "{colors.enamel-high}"
    textColor: "{colors.porcelain}"
    rounded: "{rounded.pill}"
    height: "20px"
    padding: "0 6px"
  tooltip:
    backgroundColor: "{colors.enamel-high}"
    textColor: "{colors.porcelain-dim}"
    rounded: "{rounded.md}"
    padding: "10px 12px"
  tabbar-item:
    backgroundColor: "transparent"
    textColor: "{colors.porcelain-faint}"
    rounded: "{rounded.md}"
    height: "54px"
  tabbar-add:
    backgroundColor: "{colors.cobalt-fill}"
    textColor: "{colors.signal-white}"
    rounded: "{rounded.md}"
    height: "54px"
---

# Design System: InstaAudit

## Overview

**Creative North Star: "The Midnight Transit Map"**

InstaAudit reads a follower history the way a rider reads a metro diagram at night. Each snapshot is a station; the follower count is a line that runs level and bends at exactly 45 degrees when it rises or falls; the accounts that left peel off as scarlet branches and the new ones climb away in green. The ground is deep enamel blue, the text is porcelain, and colour is never decoration: every saturated ink is a line with one job. The comparison between two stations, A and B, is the bright stretch of track that burns over the dim line, and the number of people who left is the biggest thing on the screen.

The density is that of an operating tool used weekly to monthly, often on a phone late at night: a sticky top bar, a strip map of snapshots in a left rail, the route map, a journey summary, and the account list, all as flat enamel panels separated by hairline porcelain rules. Type speaks in two voices. Signs and figures (station names, dates, counts, section names) are set in a condensed sans in caps, the way a transit system labels its stops; everything a person reads at length is set in a highway-signage humanist sans that holds up small.

The system is dark-only by brand commitment; there is no light theme and none should be drafted. It refuses the generic dark stat-card dashboard: numbers sit in a legend under strokes of their line's ink, not in boxed KPI tiles.

**Key Characteristics:**
- Enamel blue ground in four steps, porcelain text in three, hairline porcelain-alpha rules.
- Four line inks with fixed jobs: cobalt (your line, every control and selection), scarlet (left), amber (renamed), green (new).
- Condensed caps for signs and figures; humanist sans for reading; tabular numerals everywhere.
- Stations are porcelain-ringed dots on enamel; A and B are larger interchange rings carrying their letter.
- Lines only bend at 45 degrees; strokes have round caps and joins.
- Motion traces the line: the selected stretch draws in from A to B, then the branches at B extend.

## Colors

A midnight enamel field with porcelain type and four saturated line inks, each locked to one meaning.

### Primary
- **Cobalt Line** (`cobalt`): your follower line, and therefore every control that acts on it: the primary button, the active A/B slot, the mobile Add tab, the "kept" readout stroke, the dim body of the route line (at 32% opacity), text selection and `accent-color`.
- **Lit Cobalt** (`cobalt-bright`): the lit state of the cobalt line. The selected A-to-B stretch of the route map, the in-range segment of the snapshot strip, the journey track between A and B, focus outlines, the caret, links, primary-button hover and the current-tab stroke in the mobile bar.
- **Cobalt Wash** (`cobalt-soft`): the faint cobalt disc behind an empty-state icon; also used, as a raw `rgba(61,123,255,0.1–0.12)` radial glow, to light the shell and the route panel from above and below.

### Secondary
- **Departure Scarlet** (`scarlet`): who left. The headline count of departures, left branches and their figures on the route map, the "Not in B" readout and tab stroke, the falling change beside the follower total, negative deltas in the strip map, the destructive confirm button, and the error banner (as `scarlet-soft` fill with a 45% scarlet border and `scarlet-ink` (#ffd9db) text).

### Tertiary
- **Rename Amber** (`amber`): who changed their handle. The renamed readout and tab stroke, the strike-through colour on an old handle, the rename arrow and row note, and the notice banner (as `amber-soft` fill, a 40% amber border and `amber-ink` (#ffeab0) text).
- **Arrival Green** (`green`): who is new. New branches and figures on the route map, the "New in B" readout and tab stroke, rising change and positive deltas, and the copy button's success check.

### Neutral
- **Enamel** (`enamel`): the panel surface; the fill inside every station dot and slot tag.
- **Deep Enamel** (`enamel-deep`): the page ground beneath panels, the top bar and mobile tab bar (88–92% opaque with a 14px blur), and the recessed wells of inputs, the segmented control and the A/B toggle.
- **Raised Enamel** (`enamel-raised`): default button fill and ghost-button hover; the inset callout in the how-to dialog.
- **High Enamel** (`enamel-high`): the highest step. Button hover, the segmented control's current-tab slab, tooltips, avatar tiles, count pills, inline code, the scrollbar thumb and the logo tile.
- **Porcelain** (`porcelain`): primary text, station rings, slot tags and step numbers.
- **Dim Porcelain** (`porcelain-dim`): secondary text: section signs, taglines, labels, unselected tabs, full names.
- **Faint Porcelain** (`porcelain-faint`): tertiary text: meta lines, file names, hints, placeholders, unselected station figures, ghost station rings. It holds 5.0:1 or better on every enamel step; do not go fainter.
- **Rule** (`rule`) and **Strong Rule** (`rule-strong`): 1px porcelain hairlines. `rule` divides panels, rows, toolbars and readouts; `rule-strong` outlines buttons, tooltips, the dialog, `kbd` keys and the dashed empty-state frame.
- **Signal White** (`signal-white`): label colour on a `cobalt-fill` only (5.0:1). Never on scarlet or on the stroke cobalt.

### Named Rules
**The One Ink, One Job Rule.** Cobalt is you and your controls; scarlet is who left; amber is who renamed; green is who is new. An ink never borrows another's meaning, never appears as decoration, and no fifth saturated hue joins the set.

**The Not By Colour Alone Rule.** Left and new are told apart by more than red versus green: left branches drop below the line and carry a minus sign, new branches climb above it and carry a plus, and every readout and tab names its category in words.

**The Burning Segment Rule.** The cobalt line rests dim (32% opacity); only the stretch between A and B is drawn in `cobalt-bright` at full strength. One lit stretch per map.

## Typography

**Display Font:** Sofia Sans Condensed (with Overpass, system-ui, sans-serif)
**Body Font:** Overpass (with system-ui, -apple-system, Segoe UI, sans-serif)
**Label/Mono Font:** JetBrains Mono (with ui-monospace, SFMono-Regular, Menlo, Consolas), only for inline `code`

**Character:** Sofia Sans Condensed is the station sign: tall, narrow, set heavy and mostly in caps, it names places and states figures. Overpass descends from highway signage and carries everything read at length; its font-face metrics are overridden (`ascent-override: 98%`, `descent-override: 28%`) so its capitals sit centred in buttons. All three faces are self-hosted variable woff2 files; nothing loads from another origin.

### Hierarchy
- **Display** (Sofia 800, `clamp(72px, 10vw, 112px)`, line-height 0.86, -0.02em): the departures count in the journey summary, in scarlet. Exactly one per screen.
- **Headline** (Sofia 800, `clamp(40px, 6vw, 60px)`, 0.98, uppercase): the welcome screen's statement. A calmer variant (`clamp(32px, 4vw, 44px)`, 1.05) replaces the display figure when nobody left.
- **Figure** (Sofia 800, 40px, line-height 1; 34px under 900px): the current follower total atop the route map. Readout values use the same voice at 30px (26px on phones).
- **Title** (Sofia 800, 28px, 1.05, uppercase): dialog headings; 24px for the empty-state title and drop target.
- **Station** (Sofia 800, 18px, +0.03em, uppercase): snapshot dates in the strip map. On the route map, counts are 15px/700 and dates 13px/600 at +0.06em uppercase; journey stops are 16px/700 at +0.06em.
- **Sign label** (Sofia 700, 15px, +0.12em, uppercase, `porcelain-dim`): section names ("Snapshots", "Your follower line"). They are real `h2` headings, not decorative kickers.
- **Body** (Overpass 400, 15px, 1.5, tabular numerals): default reading text. Hint copy keeps a 72ch measure; the welcome lead is 17px at 58ch.
- **Control** (Overpass 600, 14px): button and tab labels.
- **Meta** (Overpass, 13px; 12px for file names and mobile tab labels): timestamps, file names, privacy line, readout labels.

### Named Rules
**The Sign and Script Rule.** Sofia Sans Condensed sets names of places and quantities: section signs, dates, counts, slot letters. Overpass sets sentences. A sentence is never set in the condensed face, and a headline figure is never set in Overpass.

**The Tabular Count Rule.** Numerals are tabular throughout (`font-variant-numeric: tabular-nums` on body) so counts and deltas line up across stations.

## Layout

A sticky app shell on a CSS grid. On desktop: a top bar spanning both columns (14px × 28px padding, translucent deep enamel with a 14px backdrop blur), a 300px left rail holding the vertical snapshot strip map (sticky below the bar, scrolls on its own), and a main column (24px top, 28px sides, 48px bottom) whose content stack caps at 1240px wide with 16px gaps between panels. The page ground carries a single wide cobalt radial glow from the top right.

The main column reads top to bottom: the route map panel, the journey summary panel (A → B route line, then the departure figure beside a three-column readout legend), and the account list panel (toolbar with segmented tabs, search and actions; a hint line; rows).

Spacing is an 8px-led rhythm with 4px half-steps: 4 / 6 / 8 / 10 / 12 / 14 / 16 / 18 / 20 / 24 / 28. Panel interiors use 24px horizontal padding on desktop and 16px on phones; list rows are at least 56px tall with 14px column gaps.

Responsive behaviour:
- **Up to 1180px:** the journey summary stacks; the readouts become an equal three-column row beneath the figure, and the segmented tabs take the full toolbar width.
- **Up to 900px (phones and small tablets):** one column. The rail and main swap in the same grid area under a fixed bottom tab bar (Compare, Snapshots, Help, and a wider cobalt Add tab, at least 54px tall, honouring `safe-area-inset-bottom`). The top bar keeps only the brand and an icon-only help button. Route map first, then summary and list. Account rows fold to avatar / handle over name / actions, with 44px icon targets.
- **Up to 420px:** segmented tabs tighten to 13px labels.

The route map draws at its real pixel size rather than stretching (stations at least 112px apart, a 196px tall band) so its bends stay true 45-degree diagonals; a long history scrolls sideways, and the edge with hidden stations fades out over 40px.

## Elevation & Depth

Flat by default, depth by tonal layering. Surfaces step up through the four enamel values (deep ground → enamel panel → raised control → high slab), each divided by a 1px porcelain hairline rather than lifted by shadow. Soft cobalt radial glows light the shell and the route panel, the way a diagram glows on a backlit sign. Shadow is reserved for things that float above the page.

### Shadow Vocabulary
- **Raised** (`box-shadow: 0 18px 40px rgba(2, 5, 18, 0.55), 0 2px 6px rgba(2, 5, 18, 0.4)`): tooltips and the how-to dialog. Nothing resting in the layout uses it.
- **Interchange lift** (`filter: drop-shadow(0 2px 6px rgba(2, 5, 18, 0.6))`): the A and B interchange rings on the route map, so they sit above the line.
- **Scrims:** the dialog backdrop is `rgba(4, 7, 20, 0.72)` with a 4px blur; the file-drop overlay is `rgba(7, 12, 34, 0.78)` with a 6px blur.

### Named Rules
**The Hairline Not Shadow Rule.** Panels, rows, readouts and toolbars separate with 1px `rule` lines on stepped enamel. A box-shadow on a resting panel is wrong; only floating layers (tooltip, dialog) cast one.

## Shapes

Softly rounded rectangles for containers and controls, true circles for stations, round-capped strokes for every line.

- **Radii:** controls 8px (`sm`), wells, tooltips, banners and inner cards 12px (`md`), panels and the empty-state frame 16px (`lg`), the dialog 20px. Count pills use 10px; avatar tiles 9px; `code` and `kbd` 5px; the drop target 24px. These last four are one-off values, not scale steps.
- **Stations:** porcelain-ringed circles filled with enamel (3px stroke; 3.5px for A/B interchanges). Unbuilt or ghost stations use a faint dashed ring. Slot tags (26px), strip-map dots (18px, 28px at A/B) and how-to step numbers (32px) are the same ringed-circle form carrying a condensed letter or numeral.
- **Lines:** strokes always have round caps and joins. The route line is 7px, branches 4px, strip-map and how-to connectors 6px bars with 3px radius. Lines run level and change height only by 45-degree diagonals.
- **Line keys:** a 14 × 4px stroke with 2px radius stands for an ink in legends and readout labels; route-map keys are the same stroke tilted ±45 degrees, matching the branch direction.
- **Dashed borders** mean "drop here" or "nothing yet": the 3px dashed cobalt drop target and the 1px dashed empty-state frame.

## Components

### Buttons
Tactile but quiet: enamel slabs with a hairline edge that press in.
- **Shape:** gently rounded (8px), 40px minimum height, 16px horizontal padding, 8px gap between icon and label; 46px tall in the list toolbar and welcome actions.
- **Default:** raised enamel fill, `rule-strong` border, porcelain label (Overpass 14/600).
- **Primary:** `cobalt-fill` and border with a white label. One per view (Add list).
- **Ghost:** transparent, dim porcelain label, 10px padding (help, export).
- **Danger:** scarlet fill, `enamel-deep` label, compact (30px tall, 13px); appears only inside a delete confirmation.
- **Icon button:** 34px square, transparent, dim porcelain icon (44px in phone list rows).
- **Hover** (fine pointers only): default goes to high enamel with a 30% porcelain border; primary darkens to `cobalt-fill-hover` (#285bd8); ghost and icon buttons to raised enamel with porcelain text; danger to `scarlet-hover` (#ff6a72). Hover-in 150ms, hover-out 120ms, `cubic-bezier(0.23, 1, 0.32, 1)`.
- **Active:** `scale(0.97)` over 120ms. **Disabled:** 45% opacity, not-allowed cursor. **Focus:** 2px `cobalt-bright` outline, 2px offset, on every focusable element.
- **Copy feedback:** the copy icon cross-fades and scales (0.6 → 1, 150ms) into a green check, or a scarlet cross if the clipboard refused.
- **Filled controls:** a cobalt fill uses `cobalt-fill` (#2f66e8, white label 5.0:1) and darkens on hover to `cobalt-fill-hover` (#285bd8, 5.9:1). Line-ink `cobalt` stays for strokes. The scarlet danger button takes a `enamel-deep` label (5.9:1), never white.

### Segmented tabs
The three result categories (Not in B / Renamed / New in B) as one control.
- **Track:** deep enamel well, `rule` border, 12px radius, 4px padding.
- **Indicator:** a high-enamel slab (8px radius) that slides between tabs (`transform`, 260ms, ease-out) and carries a 28 × 3px stroke of the current tab's ink centred under the label.
- **Tab:** 38px tall, dim porcelain label; current is porcelain. The count beside each label is Sofia 16/800 in that tab's ink.

### Readout legend
A legend, not stat cards. Three figures (New in B, Renamed, Kept) sit side by side, split by 1px `rule` lines, no fill and no frame. Each label wears a 14 × 4px stroke of its ink; the value is Sofia 30/800. Readouts that switch the list tab colour their value in the ink when current, and brighten the label on hover.

### Inputs / Fields
- **Search:** deep enamel well, `rule` border, 12px radius, 46px tall, a leading search icon and a trailing `kbd` hint for the "/" shortcut (hidden on phones). The caret is `cobalt-bright`; the placeholder is faint porcelain.
- **Focus:** the border shifts to `cobalt-bright` (`:focus-within`); no glow.

### Panels
- **Corner Style:** 16px radius.
- **Background:** enamel, on the deep enamel ground.
- **Border:** 1px `rule`.
- **Shadow Strategy:** none (see Elevation & Depth).
- **Internal Padding:** 20–24px desktop, 16–18px phones; list panels run edge to edge with rows divided by `rule` hairlines and a 3% porcelain hover wash.

### Account rows
A 32px avatar tile (high enamel, 9px radius, a crisp-edged 5 × 5 identicon drawn from the handle), the @handle in Overpass 700, the full name in dim porcelain with ellipsis, and trailing icon actions (copy, open profile). A renamed account shows the old handle struck through in amber and an amber arrow to the new one.

### Navigation
- **Desktop top bar:** brand mark (38px logo tile) with the name in Sofia 22/800 caps and a 13px tagline; actions sit to the right (ghost help, primary Add list, default Paste).
- **Snapshot strip map (rail):** a vertical line of stations. Each stop is an 18px porcelain-ringed dot joined to the next by a 6px cobalt bar at 34% strength, lit `cobalt-bright` inside the A–B range; A and B become 28px interchange dots and their cards gain an enamel fill and `rule` border. Each card shows the date (Station style), count, file name, a +/- delta chip in green and scarlet, an A/B toggle (deep enamel well; the active slot is `cobalt-fill` with a white letter), and a delete icon.
- **Mobile tab bar:** fixed to the bottom, translucent deep enamel with blur, `rule` top border. Items are 54px tall icon-over-label stacks in faint porcelain; the current item turns porcelain and gains a 26 × 4px `cobalt-bright` stroke at its top. The Add item is a cobalt-filled tab.

### Route Map (signature)
The follower count drawn as a metro line across every snapshot.
- **Line:** a 7px cobalt stroke at 32% opacity, level between stations and bending only at 45 degrees, its height banded so every bend keeps a flat run on either side. Future or placeholder stretches are dotted (`2 12` dash, 5px).
- **Selected stretch:** A to B redrawn in `cobalt-bright` at full strength.
- **Branches:** at each station a 4px green branch climbs off above the line for who joined and a 4px scarlet branch drops below for who left, each ending in a signed Sofia 14/700 figure. They rest at 38% opacity and go to full strength at B.
- **Stations:** porcelain-ringed enamel dots; A and B are larger interchange rings with their letter and a drop shadow. Count above and date below each, in faint porcelain, turning porcelain inside the selected range.
- **Interaction:** every station is a full-height transparent button (12px radius, a 3.5% porcelain wash on hover, inset focus outline) with roving tab order and Left/Right arrow keys. A tooltip (high enamel, `rule-strong` border, raised shadow) gives the date, count, and green/scarlet changes.
- **Motion:** when the pair changes, the selected stretch traces in from A to B (`stroke-dashoffset`, 720ms, `cubic-bezier(0.65, 0, 0.35, 1)`), the branches at B extend (320ms ease-out, after 600ms), and their figures light up (240ms, after 860ms). With reduced motion the map appears settled.
- **Keys:** "New" and "Left" legends drawn as ±45-degree strokes in their inks.

### Welcome planned line
On first run, a dotted cobalt track with a dotted scarlet branch and dashed ghost stations (the first one solid) arrives once from the side (1.6s ease-out, branch 0.25s later), above the uppercase headline, then rests.

### How-to dialog
A native `dialog`: enamel, `rule-strong` border, 20px radius, raised shadow, rising in (8px and 0.98 scale, 240ms). Its three steps are 32px ringed step numbers joined by a 6px cobalt bar at 60%, the same strip-map grammar as the rail.

## Do's and Don'ts

### Do:
- **Do** keep each line ink to its one job: cobalt for your line and every control or selection, scarlet for left, amber for renamed, green for new.
- **Do** pair every scarlet/green distinction with position and sign: departures below the line with a minus, arrivals above with a plus, and the category named in words.
- **Do** set station names, dates, counts and section signs in Sofia Sans Condensed (700–800, caps for names), and all sentences in Overpass.
- **Do** separate surfaces with 1px porcelain-alpha rules on stepped enamel (`enamel-deep` → `enamel` → `enamel-raised` → `enamel-high`).
- **Do** draw lines with round caps and joins, and bend them only at 45 degrees.
- **Do** mark A and B as porcelain interchange rings carrying their letter, and draw only the A-to-B stretch in `cobalt-bright`.
- **Do** answer the user with ease-out motion (`cubic-bezier(0.23, 1, 0.32, 1)`, 150ms in / 120ms out, 0.97 press), and keep ease-in-out for the line tracing across the map.
- **Do** keep colour and opacity changes under reduced motion while switching off everything that moves, draws or scales.
- **Do** keep a 2px `cobalt-bright` focus outline with 2px offset on every interactive element.

### Don't:
- **Don't** add a light theme or a theme toggle; the interface is dark-only.
- **Don't** introduce a fifth saturated hue, or use a line ink as decoration, a gradient fill, or a background for a whole surface.
- **Don't** put figures in boxed stat cards; readouts are a legend under strokes of their ink, split by hairlines.
- **Don't** cast a box-shadow from a resting panel; shadows belong to tooltips and dialogs.
- **Don't** set body text in the condensed face, or set text fainter than `porcelain-faint`.
- **Don't** load fonts, images or scripts from another origin; type is self-hosted and avatars are identicons drawn locally.
- **Don't** put a white label on the stroke `cobalt`, `cobalt-bright` or `scarlet`; filled controls use `cobalt-fill` (white label) or a scarlet fill with an `enamel-deep` label.
