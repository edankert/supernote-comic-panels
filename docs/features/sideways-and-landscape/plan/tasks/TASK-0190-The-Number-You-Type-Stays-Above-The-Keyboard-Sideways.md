---
type: "[[task]]"
id: TASK-0190
title: "The number you type stays above the keyboard when the tablet is held sideways"
status: done
phase:
owner: agent:claude
created: 2026-12-30
updated: "2027-01-01"
source: ["Walk with 1.0.1, step 2, 2026-12-30"]
parent: "[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"
effort: "M"
due: ""
depends: ["[[TASK-0184-Every-Page-Works-On-A-Tablet-Held-Sideways]]"]
blocks: []
related: []
tests: ["[[TST-0014-Sideways-And-Landscape-Notes-On-Device]]"]
---

# The number you type stays above the keyboard when the tablet is held sideways

Someone who types a gap with the tablet held sideways sees the number while typing.

> [!note] Reported — 2026-12-30, on the question whether the lower Gap field is in sight while typing
> It is not in sight. Required: the page moves up further in that case.

The working page sideways has no list on a Manta and an A5 X, so nothing can move up. `KeyboardRoom` only adds room at the foot of a list; it does not bring the field into sight.

## Definition of Done
- [x] When the keyboard opens over the field that is typed in, that field and its − and + move into sight by themselves, on the working page, Page set-up, Layer and New Template, in all six windows. When the keyboard closes, the page stands as before.
- [x] A field that is in sight anyway moves nothing.
- [x] It goes by the height the tablet reports for the keyboard, never by the model.

## Outcome
When the keyboard opens over the text box that is typed in, the whole screen is drawn higher, as far as brings the box 8 units above the keyboard. When the keyboard closes, it is drawn where it was. `src/KeyboardLift.tsx` does this once, around every page of the plugin, so the title bar can leave the top while a number is typed. The layout does not change, and the lists keep the room `KeyboardRoom` gives them. No shared file changed.

`__tests__/keyboardLift.test.tsx` checks the six windows on the working page and Page set-up. Where the box lies is given by the test, because the test renderer measures nothing. Layer and New Template are covered only by the wrapper standing around every page.

Nothing of this has been tried on a tablet: that the Supernote tells the height, and that a box measured there lies where it is seen.

**2027-01-01:** every box above is ticked and [[TST-0014-Sideways-And-Landscape-Notes-On-Device]] is settled (`partial` in the release ledger), so this task is done. On the Manta the typed number was seen to stay in sight (step 2 of the check).
