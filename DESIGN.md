---
name: InstaAudit
description: Your followers as the audience in a dark auditorium, seen from the stage; whoever left has left an empty seat.
colors:
  house: "#002028"
  house-deep: "#00151c"
  house-raised: "#002a33"
  house-high: "#013843"
  house-top: "#124c57"
  rule: "rgba(243, 238, 225, 0.13)"
  rule-strong: "rgba(243, 238, 225, 0.26)"
  ink: "#f3eee1"
  ink-dim: "#afcacd"
  ink-faint: "#81aab1"
  ink-on-light: "#244f58"
  gone: "#ffa53a"
  new: "#b2f0a0"
  renamed: "#edb1fb"
  kept: "#4b838f"
typography:
  statement:
    fontFamily: "Besley, Rockwell, Roboto Slab, Georgia, serif"
    fontSize: "clamp(42px, min(6.4vw, 11.5vh), 92px)"
    fontWeight: 900
    lineHeight: 1
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Besley, Rockwell, Roboto Slab, Georgia, serif"
    fontSize: "28px"
    fontWeight: 900
    lineHeight: 1.1
    letterSpacing: "-0.015em"
  figure:
    fontFamily: "Besley, Rockwell, Roboto Slab, Georgia, serif"
    fontSize: "30px"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.01em"
  brand:
    fontFamily: "Besley, Rockwell, Roboto Slab, Georgia, serif"
    fontSize: "21px"
    fontWeight: 800
    letterSpacing: "-0.01em"
  lead:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.45
  handle:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 700
  body:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.45
    fontFeature: "tnum"
  control:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 600
  small:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
rounded:
  sm: "6px"
  md: "10px"
  lg: "18px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "20px"
  gutter: "32px"
components:
  button:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.control}"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "40px"
  button-hover:
    backgroundColor: "{colors.house-high}"
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.house}"
    typography: "{typography.control}"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "40px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink-dim}"
    rounded: "{rounded.md}"
    height: "40px"
  button-danger:
    backgroundColor: "{colors.gone}"
    textColor: "{colors.house-deep}"
    rounded: "{rounded.md}"
    height: "36px"
  icon-button:
    backgroundColor: "transparent"
    textColor: "{colors.ink-faint}"
    rounded: "{rounded.md}"
    size: "36px"
  tab-current:
    backgroundColor: "{colors.house-top}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "7px 10px 9px"
  search-field:
    backgroundColor: "{colors.house}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "44px"
  name-plate:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.house}"
    rounded: "{rounded.md}"
    padding: "9px 13px 10px"
---

# Design System: InstaAudit

## Overview

**Creative North Star: "The view from the stage"**

*Audit*, *audience* and *auditorium* all come from the Latin *audire*, to hear. InstaAudit takes that literally. You are the one on stage, the house lights are down, and every account that ever followed you has a seat. When someone unfollows, their seat is empty, and you can see it.

The picture is the data, not an illustration of it. One seat is one account, always. A seat belongs to its account for good: a renamed account is the same person in the same seat with a new name tag, and someone who comes back sits where they sat before. That is what stable account ids mean, drawn.

The house is the one loud thing on the page. Everything around it is flat, quiet and set in the ink of the text.

The system is dark-only by brand commitment; there is no light theme and none should be drafted.

**Key Characteristics:**
- A room drenched in one deep teal, with a single warm light on the stage.
- Four inks that belong to people and mean one thing each. Controls never use them.
- Every state has its own shape as well as its own ink.
- A Clarendon for statements and figures, a hyperlegible sans for everything read.
- The house and the list point into each other: a row lights its seat, a seat finds its row.

## Colors

### The room
- **House** (`house`): the page. Also the ink on every light fill.
- **Deep House** (`house-deep`): the phone's dock.
- **Raised House** (`house-raised`): the list of people beside the house.
- **High House** (`house-high`): hover, the compared stretch of the timeline, notes, dialogs.
- **Top House** (`house-top`): the current tab and a picked row.
- **Rule** and **Strong Rule** (`rule`, `rule-strong`): hairlines between rows and around buttons.

### The text
- **Ink** (`ink`): text, focus rings, and the fill of the primary button, name plates, timeline handles and error messages.
- **Dim Ink** (`ink-dim`): secondary text. 7.4:1 or better up to High House, 5.5:1 on Top House.
- **Faint Ink** (`ink-faint`): notes and placeholders. It holds 5.0:1 up to High House; on Top House use Dim Ink instead.
- **Ink on Light** (`ink-on-light`): secondary text on a name plate, 7.8:1.

### The people
- **Gone** (`gone`): an empty chair, its orange back lit up. The complement of the room, so it is the first thing you see.
- **New** (`new`): someone who just sat down.
- **Renamed** (`renamed`): the same person wearing a name tag.
- **Still here** (`kept`): everyone else, calm enough to be a crowd.
- An account that left before the older list is a bare outline in Faint Ink.

### Named Rules
**The Inks Belong To People Rule.** Orange, green, lilac and dusty teal appear only where they stand for accounts: seats, keys, timeline bars, the line through an old handle. A button, link, focus ring or error never borrows one. The one exception is the button that deletes a list for good.

**The Shape First Rule.** An empty chair, a person, a person with a tag and an outline are four different shapes. All four inks were checked against each other for the three kinds of colour blindness (worst pair: orange and lilac to a tritanope, ΔE 10 in OKLab; green and orange to a deuteranope, ΔE 11.5), but no state may rely on its ink alone.

**The Lightness Is Load-Bearing Rule.** Green is much lighter than orange on purpose: to a deuteranope their hues are alike and lightness is what tells them apart. Don't even them out.

**The No Red Rule.** Red is out, by the owner's wish: not as the room, not as an ink, not for errors or deleting.

## Typography

**Display:** Besley, a Clarendon. Clarendons set playbills and theatre tickets for a century and a half.
**Text:** Atkinson Hyperlegible Next. It was drawn so that `I`, `l`, `1`, `O` and `0` can't be confused, which is what a list of @handles needs. That is also why its zero is slashed; leave it so.
**Mono:** JetBrains Mono, only for a file name in the how-to.

All are self-hosted variable fonts; nothing loads from another origin.

### Hierarchy
- **Statement** (Besley 900): the answer, once per screen. "11 empty seats", "Full house", "386 seated".
- **Title** (Besley 900, 28px): dialog headings.
- **Figure** (Besley 800, 30px): the four counts over the tabs.
- **Lead** (17px, Dim Ink, up to 62ch): the statement again in plain words, with both dates.
- **Handle** (17px, 700): usernames.
- **Body** (16px), **Control** (15px, 600), **Small** (14px). Nothing is smaller than 13px.

### Named Rules
**The Say It Plainly Rule.** The statement may use the metaphor. The sentence under it never does: it says how many accounts are missing from which list.

**The Proportional Figures Rule.** Besley's tabular zero doesn't take weight. Besley always uses proportional figures; tabular ones are for Atkinson.

## Layout

**From 1000px:** two panes. On the left, the room: brand and actions, statement, house, keys, timeline. It fills the window and stays put. On the right, the list of people (410–580px), which scrolls with the page under its own sticky tabs and filter. They sit side by side because each points into the other.

**Below 1000px:** one column in the same order. Your lists, Paste and Add list move to a dock under the thumb. The house is 38% of the window's height.

**Without a comparison** (welcome, or a single list) the room takes the whole width.

The house takes whatever height is left, so a short window shrinks the seats rather than pushing the timeline off. Below 760px of height the spacing tightens; if that is still not enough, the room scrolls by itself.

## Elevation & Depth

Flat. Panes and rows differ by tone and hairlines. Only things that float cast a shadow (`0 20px 48px rgba(0, 12, 16, 0.6), 0 2px 8px rgba(0, 12, 16, 0.4)`): the name plate, the timeline's tip and the centred dialogs.

The stage light is the only gradient. It is where you stand, it reaches the front rows, and seats dim towards the back because of it. Seats that changed never dim.

## Shapes

- **The chair back:** round on top, square at the bottom. It is the empty seat, the middle of the logo, the step numbers in the how-to and the target for dropped files.
- **Radii:** 10px for controls, rows and plates, 18px for the centred dialogs, 6px for keys and code.
- **The timeline's brackets** are round on the outside and square where they touch the list they mark.

## Logo

Three seats in a row, seen from the stage. Two people, and between them the orange back of a chair that has just emptied. On the page it stands free beside the name in Besley 800; as an icon it sits on a teal tile (`#00515e`). Don't add seats: at 16px three is the most that reads.

## Components

### The house (signature)
- **Seats** fill in the order accounts first appeared, front row first, in three blocks of curved rows. They never move when a list is added.
- **The rail** separates everyone in the oldest list, in front, from everyone who came later.
- **Size:** seats are as large as fits, up to 34px. Under 8px people become dots. An empty chair is never drawn smaller than 7px, so it can be found among thousands.
- **You** stand in the light in front of the first row.
- **The spotlight** picks out one seat and halves the light on the rest: from the pointer, from a tap, or from a row in the list.
- **The name plate** hangs over the lit seat. A click or tap pins it and adds the profile link; Escape or a second tap lets go.
- **The filter** darkens everyone who doesn't match.
- **For assistive technology** it is one image with the four counts in its label. Everything in it is also in the list.

### The timeline
Every list from left to right. The follower count runs along the top in a strip of its own, because it is a different measure. Below it, new accounts rise from the base line and gone ones hang from it, *between* the two lists they happened between. Two brackets mark the lists being compared; each is a slider with arrow, Home and End keys, and they can't cross. Dragging one empties and fills the house on the way.

### Tabs
Gone, New, Renamed and Still here, each a figure over its seat and name. They double as the summary and the legend. While a filter is on, they count matches.

### Account rows
The handle and name, then what the lists prove ("First seen Sep 16, last seen Dec 9"), then a strip with one mark per list: tall if the account was in it, low if not. A renamed account shows its old handle struck through in lilac.

### Buttons
Outlined by default, filled with Ink for the one main action, bare for help. 40px tall, 44–48px under a thumb. Press scales to 0.97.

### Dialogs
Native `<dialog>`s on High House. Your lists slides in from the right over the list of people; the how-to and copying are centred.

### Copying between devices
One screen shows the history as a run of QR codes, House ink on Ink, ten a second; the other device's camera reads them behind a square finder with a progress bar and a percentage. The sending side first shows a still code with the address, so the two are never on screen together.
- **The code is as large as fits.** Every pixel per square is one less thing for a camera to miss. "Use larger squares" trades speed for size, at five codes a second: larger squares flicker more visibly, and that pace keeps them under the three flashes a second of WCAG 2.3.1.
- **The words follow the device.** A phone offers "Copy from your computer", a computer "Copy to your phone", and each offers the other way round inside.
- **It ends in the house.** When everything has arrived the dialog closes by itself and the audience files in, with a note that says how many lists came across.

### Messages
An error is a solid block of Ink with House text, so it can't be mistaken for a kind of seat. Notes sit on High House.

## Motion

One orchestrated moment: when the house appears, the older audience files in from the front row to the back (0.7s), holds for a beat, and then those who left rise out of their seats while the new ones drop into theirs. After that, motion only answers the user: another pair makes the same exchange at once (0.7s), the spotlight fades in 160ms, hover takes 150ms in and 120ms out, all easing out. Under reduced motion the house simply appears as it is.

## Do's and Don'ts

### Do:
- **Do** draw exactly one seat per account, and take gone, new and renamed from the comparison itself, so the picture and the lists can't disagree.
- **Do** say what the lists prove and no more: "first seen", not "followed since".
- **Do** keep the four inks for people and the ink of the text for controls.
- **Do** give every new state a shape before an ink.
- **Do** keep a 2px Ink focus outline on everything that can be focused.

### Don't:
- **Don't** add a light theme.
- **Don't** dress the room up: no curtains, gold, tickets or velvet textures. The seats do the talking.
- **Don't** put figures in boxed cards.
- **Don't** number the seats. Their size and rows change with the window, so a number would mean nothing.
- **Don't** link made-up accounts to Instagram: a made-up handle may be somebody's real one.
- **Don't** load fonts, images or scripts from another origin.
