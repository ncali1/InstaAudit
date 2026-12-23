---
version: 2
slug: "src-app-tsx"
primary_target: "src/App.tsx"
related_targets: ["src/App.css","src/components"]
---

# Surface brief: InstaAudit app (whole app shell)

Scope: the single-page app (welcome, single list, comparison, list management, how-to dialog, made-up audience). Mode: Operate.
Audience/job: the owner checks, weekly to monthly and often on a phone at night, who stopped following them between two lists.
Constraints: dark-only; privacy promise visible; no behaviour changes to parsing or comparison; not red; standard web controls.

## Direction contract

THESIS: Your followers are the audience, you are on stage, and an unfollow is an empty seat you can see. Audit, audience and auditorium share one Latin root.

OWN-WORLD: A room in one deep teal (#002028 family) with a warm light on the stage. Four inks for people only: orange = empty chair (gone), green = new, lilac = renamed, dusty teal = still here. Controls in the ink of the text. Besley (a Clarendon, the playbill letter) for statements and figures; Atkinson Hyperlegible Next for handles and reading.

STORY: Visitor reads how many seats emptied, sees where, points at one to learn who, drags the timeline to watch the house change, and acts on accounts in the list (copy, open, CSV).

FIRST VIEWPORT: Desktop: the room (statement, house, timeline) fixed on the left, the list of people on the right. Phone: statement, house, keys, timeline, then the list, with a dock for Your lists, Paste and Add list.

PHONE: lists are collected on a computer and carried to the phone by camera, screen to screen. On a phone, "Copy from your computer" is the welcome's main action.

FORM: a seat map seen from the stage. Signature interaction: the list and the house light each other up, and the timeline's brackets empty and fill the house as they are dragged.

FINISH: DESIGN.md is the reference. Replaces the Midnight Transit Map.
