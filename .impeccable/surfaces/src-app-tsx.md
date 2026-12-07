---
version: 1
slug: "src-app-tsx"
primary_target: "src/App.tsx"
related_targets: ["src/App.css","src/components"]
---

# Surface brief: InstaAudit app (whole app shell)

Scope: the single-page app (welcome, empty, comparison, snapshot management, how-to dialog). Mode: Operate.
Audience/job: the owner checks, weekly to monthly and often on a phone at night, who stopped following them between two snapshots.
Constraints: dark-only; privacy promise visible; no behaviour changes to parsing, storage or comparison; standard web controls.

## Direction contract

THESIS: Follower history read as a midnight metro line. Each snapshot is a station; the follower count is a line that bends at 45° when it rises or falls; departures peel off as scarlet branches. It refuses the generic dark stat-card dashboard.

OWN-WORLD: Midnight-blue enamel ground (#0b1230 family), porcelain text, line inks with fixed jobs: cobalt = your line and every control/selection, scarlet = left, amber = renamed, green = new. Station dots in porcelain, interchange rings mark A and B. Condensed transit sans in caps for station labels and figures; humanist sans for reading. 1px porcelain-alpha rules, 12px radii.

STORY: Visitor sees how many left between A and B and the list of who, understands the trend across all snapshots, picks any other pair by tapping stations, and acts on accounts (copy, open, CSV).

FIRST VIEWPORT: Desktop: top bar (brand, Add list primary, Paste, help); left rail = vertical strip map of snapshots with A/B controls; main top = horizontal route map (line bends by count, scarlet/green branches, selected A→B segment burning bright); below, the journey summary (big scarlet "left" figure, new/renamed/kept) beside the results list. Mobile: route map first, then summary and list; snapshots and help behind a bottom navigation bar; Add list in that bar.

FORM: Midnight Transit Map (challenger, catalog wayfinding-cartography-signage-midnight-transit-diagram), chosen in re-roll round 2; seed: e2ab2e31483561fb. Signature interaction: changing the pair re-draws the line, with the selected segment tracing in from A to B (stroke-dashoffset) and branches extending; reduced motion shows it settled.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
