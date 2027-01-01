---
type: "[[task]]"
id: TASK-0154
title: "Templates and messages on the front page"
status: done
phase:
owner: agent:claude
created: 2026-12-29
updated: 2026-12-30
source: ["Remarks on version 0.0.47, 2026-12-29, see REF-0008"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[REF-0008-Owners-Remarks-On-0.0.47]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Templates and messages on the front page

The front page shows the row Templates, holds every message in the band at the top, and says whether the chosen layer goes on top.

## What changes
| Required | After this task |
|---|---|
| The choice Templates moves to the front page. | A row "Templates" under "Draw panels in". It goes from Page set-up. |
| The messages at the foot of the page move up. | The notes about "Template" (`template-warnings` in `App.tsx`) stand in the band under the title bar. Nothing stands under the last row. |
| The buttons Layer and Template get the width of the controls above them. | The two buttons together are as wide as the drop-down of Width. |
| The choice of layer stays as it is: the user can pick any layer, and a sentence below the row tells if it goes on top (card 8d161235e674). | The sentence under "Draw on layer" says that the layer goes on top, or that it stays where it is because the drawing is on it. |

A warning still comes first in the band, in the order of today, and no message may push a warning out of sight.

## Definition of Done
- [x] Failing tests first for each row.
- [x] README, the help page and CLAUDE.md are right; `npm test`, tsc and eslint pass.
- [x] The owner sees it on the Supernote. Reported 2026-12-29, 18:01: this page moves about too much. TASK-0167 changed it.

## Outcome

Built on 2026-12-29, not installed and not seen on a Supernote.

- The row "Templates" stands under "Draw panels in" and is gone from Page set-up. ‹ on the Templates page goes back to the working page.
- The notes about "Template" stand in the band under the warnings, and nothing stands under the last row. The long note "Draw replaces this page with a copy..." is left out of the band, since the warning "Draw replaces this page. Undo cannot take it back." says it. The Template page still shows the long note. While a note or a warning shows, the band leaves out its ordinary hint and the count of selected panels.
- The buttons "Layer" and "Template" are together 240 wide, as the drop-down of Width.
- "Draw on layer" says "Draw puts the panels here and moves this layer to the top." or "This layer stays where it is, because your drawing is on it." The rule is `goesOnTop` in `src/drawWhite.ts`, which Draw uses too.
- The picture is no smaller than before: 615 x 820 on the test window of 1024 x 1365, against 608 x 811.
- The new tests in `__tests__/frontPage.test.tsx` and the changed expectations were run failing first, except the test of the lower window, which was written after the code.
- `npm test`: 3371 of 3371 tests passed; tsc and eslint showed no errors. CLAUDE.md is updated. After the review fixes, on 2026-12-29 at 10:20, `npm test` passed 3407 of 3407 in 54 s, tsc clean, eslint 0 errors.

Fixed after review:

- On a page with a quote or digest text the band was so long that the row "Page set-up" ran off the window. The band now says "This page cannot be updated: it has …. Save it under Templates instead. Draw only draws the lines and makes no template." The Template page still gives the full advice. With "Add an empty page" the band no longer mentions the refusal, since it changes nothing Draw does. The warning about borders under 4 px is shorter too.
- A test puts every warning and note that can stand in the band together with "Template" into the page at 1024 x 1365 and 1404 x 1872, and checks that "Page set-up" stays in the window.
- "Draw on layer" was grey and said "The template uses no layer." with "Add an empty page" and a line planned, although the open page keeps the new lines on that layer. It is on now.
- README.md calls it the third row under the picture.
