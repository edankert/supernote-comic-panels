---
type: "[[test]]"
id: TST-0013
title: "The new look and the help page on a Supernote"
status: active
owner: user:owner
created: 2026-12-24
updated: 2026-12-30
source: ["Handwritten on a page after trying version 0.0.32, 2026-12-24, on the new layout rules and the correct widgets"]
scope: feature
level: acceptance
entrypoint: "\"Comic panels\" toolbar button"
command: ""
last_verified: ""
covers: ["[[FEAT-0012-The-Screens-Look-Like-Supernotes-Own-Plugin]]"]
issues: []
tasks: ["[[TASK-0111-The-Toolbar-Gets-Redesigned-Icons-And-A-New-Order]]", "[[TASK-0097-Every-Page-Takes-The-Shared-Title-Bar-Message-Band-And-Sizes]]", "[[TASK-0098-The-Working-Page-Has-A-Toolbar-Of-Icons-And-Two-Rows-Under-The-Picture]]", "[[TASK-0099-A-Help-Page-Names-Every-Icon]]"]
artifacts: []
adequacy: ""
mutation_score: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
area: "Comic Panels: the screens"
after: ["[[TST-0010-One-Working-Page-On-Device]]"]
---

# The new look and the help page on a Supernote

## Purpose
Shows that Cancel and Draw work from the title bar, that a draw cannot be left halfway, that the icons can be told apart, and that the smaller text can be read.

## Setup
**Walk version 1.0.0:** install it from `MyStyle` on the tablet (Settings, Apps, Plugins). Work on a COPY of a note with a page that has a template of comic panels.

## Steps
1. Open Comic panels. Read the whole page at the distance you normally hold the tablet.
2. Say what each toolbar icon does before you look it up. Then tap a panel to select it, tap "?" at the right end of the band, and compare. Scroll to the end of the page, reading each topic. Tap ‹.
3. Tap "Page set-up", then "Panel layers". Tick and untick a layer by its name. Tap ‹ twice.
4. Tap "Draw on layer", tap "+ New layer", type a name, and tap ‹.
5. Tap "Clear drawing", then ‹. Tap Layout on a page without panels, then ‹.
6. Tap "Cancel".
7. Open Comic panels again, add a line, pick a new layer with a name, and tap "Draw". While it draws, tap "Cancel" once.
8. On a page with at least six panels, select three of them. Press "Select all". Select three again, and press "Deselect all".
9. Amended on 2026-12-30, because the Template page is gone: tap "Template" in the row "Draw panels in". Open Page set-up and read the row "Page" and its sentence. Go back with ‹. Tap the row "Templates", then "New", look at the name, the ticks and the picture, and tap ‹ twice without saving.
10. Open Comic panels, say what each of the thirteen icons does, then tap "?" and compare.

## Expect
1. A black bar has "Cancel", "Comic Panels" and "Draw". The message stands right under it, with a round "?" at its right end. Nothing is at the foot. All text can be read.
2. The names on the help page are the ones you said. The page is called "Comic Panels Help". Its first topic, "The Buttons", shows the icons in the same rows as the toolbar, with its empty places, so "Layout" stands under "Snap". Nine more topics follow, from "Start a Page" to "White Gaps", and nothing is cut off. After ‹ the panel is still selected and everything is as it was.
3. Each page has a white bar with a black ‹. The layers use the full width and have square boxes.
4. The page "Layer" shows a round ✓ on the chosen layer. The row under the picture shows the name you typed.
5. Both pages have the same white bar with ‹.
6. The plugin closes and the note is unchanged.
7. The title says "Drawing…", and the step and the squares stand under it. "Cancel" is grey and does nothing, and the "?" is gone. The plugin closes by itself, and the line is on the new layer with the name you typed.
8. With three of the panels selected, both buttons are black. "Select all" selects the rest, and then it is grey while "Deselect all" stays black. "Deselect all" lets go of the three, and then it is grey. Neither button moves, and Undo stays as it was.
9. Page set-up shows the row "Page" with "Update this page", or "No change" and the reason on a page that cannot be updated. "Templates" and "New Template" each have a white bar with a black ‹. The name starts as a free one such as "Template 1", "The page's template" and "Panels" are ticked, and nothing is saved.
10. The names on the help page are the ones you said; name the icons you could not tell. Each icon is sharp, and the grey of "Select all" can be seen.

## Evidence
Not walked yet.
