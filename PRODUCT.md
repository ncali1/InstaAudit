# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The owner, personally. One person who checks their own Instagram followers now and then, on a
laptop and often on a phone. It is a personal tool, not a public product or a creator analytics
suite.

## Product Purpose

Keep a history of follower-list snapshots and compare any two of them: who left, who joined, and
who changed their @handle in between. It works when it answers "who stopped following me since
last time?" in seconds, and the answer can be trusted.

## Positioning

Everything happens in the browser. Lists are parsed locally and kept in IndexedDB, nothing is
uploaded, and no third party is contacted (the CSP allows only 'self', and no profile
pictures are loaded). Renames are detected through stable account ids, so a changed handle is
not reported as an unfollow.

## Operating Context

- Lists come from a console script or a Tampermonkey userscript run on instagram.com (built from
  `src/scripts/`), or from Instagram's official data export (JSON/CSV/TXT, which has no ids).
- Lists get into the app by drag-and-drop, the file picker, or pasting from the clipboard.
- History is exported as one JSON file to move it between browsers.
- Use is occasional, weekly to monthly, and often on mobile.

## Capabilities and Constraints

- Static Vite + React app, deployed to GitHub Pages. No backend.
- Snapshot history, a timeline for picking any two lists, and a seat for every account that was ever
  in one. Results in four lists (Gone / New / Renamed / Still here), search with the "/" shortcut,
  copy one or all usernames, CSV download, and links to profiles.
- A made-up audience for looking around without a list. It is labelled as such and never saved.
- Rename detection needs ids in both lists; the official export lacks them.
- Fonts are self-hosted; nothing loads from another origin.

## Brand Commitments

- Dark-only interface (confirmed by the owner).
- The name "InstaAudit" stays for now. The logo and tagline are not binding.

## Evidence on Hand

No real users, testimonials or metrics. Demo data must be labelled as synthetic.

## Product Principles

1. The answer first: who left is the headline of every comparison.
2. Private by construction: nothing leaves the browser, and the UI never implies otherwise.
3. Trustworthy over clever: never show a partial or ambiguous list as fact.
4. A phone is a first-class place to use it.
