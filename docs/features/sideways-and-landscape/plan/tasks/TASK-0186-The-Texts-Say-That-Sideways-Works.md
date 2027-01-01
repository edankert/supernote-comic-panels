---
type: "[[task]]"
id: TASK-0186
title: "The texts say that sideways works"
status: done
phase:
owner: agent:claude
created: 2026-12-30
updated: 2026-12-30
source: ["Chat, 2026-12-30, on landscape before the release", "Chat, 2026-12-30, for all plugins (supernote-plugins-common REF-0009): both orientations are supported, the settings pages too"]
parent: "[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"
effort: "S"
due: ""
depends: ["[[TASK-0184-Every-Page-Works-On-A-Tablet-Held-Sideways]]", "[[TASK-0185-Draw-Puts-Everything-In-Its-Place-On-A-Landscape-Note]]"]
blocks: []
related: ["[[REL-0001-v1.0.0]]", "[[ISS-0010-The-Working-Page-Does-Not-Fit-Sideways-Or-On-A-Nomad]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# The texts say that sideways works

The README, the help and the project's own rules say what is true after the two tasks before this one. Nobody reads any more that the Supernote must be held upright.

## What changes
- **README:** the sentence at the top about windows "held upright", "On the A5 X2 the whole page is on the screen and does not scroll", "On a Supernote with a smaller screen, held upright", and the limit "Use it with the Supernote held upright". They say that the page scrolls when the tablet is held sideways, and that landscape notes work.
- **Help** (`src/helpTopics.ts`): its words do not mention sideways or landscape today. Check whether a sentence about scrolling is needed, and add no more than that.
- **`CLAUDE.md`:** "held upright" and "Sideways needs no work" in the rule for the three models; "In a window narrower than 1024 units" for the scrolling list; and "Sideways gets no work of its own (the owner, 2026-12-29)". The six windows and the landscape page sizes go in, with the decision of 2026-12-30.
- **`docs/ARCHITECTURE.md`**, when it names the rule for scrolling or the sticker box.
- **A change note** for 1.0.1 that says what was tried on the Manta and what was only checked on the computer.

## What stays
- [[REL-0001-v1.0.0]] keeps its known limit "Holding the Supernote sideways is not supported". It is true of 1.0.0.
- The release note for 1.0.1, REL-0002, is not made in this task. The release skill makes it when the owner has the release prepared (`tools/skills/release-prep/SKILL.md`).
- The version number. Only an install raises it, and that waits for the owner's yes.

## Definition of Done
- [x] A search for "sideways", "landscape" and "upright" in the README, `CLAUDE.md`, the help and the code comments finds no sentence that is no longer true.
- [x] The README names no other plugin, and says that only a Manta was tried.
- [x] If "Template" still needs a tap in the lasso menu on a landscape note, the README says so.
- [x] The tests of the screen words and the help pass.
- [x] The README shows pictures of the pages as they are now: the working page, a selected slanted line, the note after Draw, Page set-up, Layout and Help, all taken on the Manta with 1.0.13, and its captions fit them. Evidence: six screenshots taken over USB on 2027-01-01 between 11:14 and 11:18, each page opened by the owner for it; `docs/images` 2 to 7, numbered so that they sort in this order.

## Outcome (2026-12-30)

The README now says that Comic Panels is made for the three Supernotes held upright or sideways and for upright and landscape notes, and that sideways and landscape were only checked on a computer. It says that the page scrolls where it does not fit, and that "Update this page" on a landscape note needs one tap in the lasso menu after each restart. The comments at the top of `App.tsx` and `src/MainLayout.tsx` say where the four rows stand sideways.

- The help (`src/helpTopics.ts`) is unchanged: none of its sentences is wrong sideways or on a landscape note.
- `PluginConfig.json` says nothing about how the tablet is held, and `docs/ARCHITECTURE.md` names neither the rule for scrolling nor the sticker box. Both are unchanged.
- `CLAUDE.md` says since 2026-12-30 that every page works upright and sideways, with the decision, the six windows and the landscape pages.
- The change note for 1.0.1 is left to the close-out.

`npm test`: 4370 passed, 0 failed, 71 s on a Mac with a load of 11 to 31 on 12 cores (limit 60 s). The slowest file took 19 s (limit 20 s). `tsc` passes, and eslint finds no error outside `tools/`.

## Outcome (2027-01-01)
The README shows the plugin as it is in 1.0.13. Six new pictures replace the five old ones. Layout is new: a picture of the page with the panels was required too, taken as the Layout page. The title picture was corrected later the same day: it still said "Twelve page layouts". The pictures for InkHub are 1 to 7.
