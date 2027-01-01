---
type: "[[feature]]"
id: FEAT-0017
title: "Comic Panels works sideways and in a landscape note"
status: done
phase: "[[PHASE-0002-Comic-Panels-1-1-Sideways-Landscape-And-Quicker-Changes]]"
owner: user:owner
created: 2026-12-30
updated: 2027-01-01
source: ["Chat, 2026-12-30, on landscape before the release", "Chat, 2026-12-30, on Comic Panels 1.0.0 held sideways: the working page is not laid out right", "Chat, 2026-12-30, for all plugins (supernote-plugins-common REF-0009): both orientations are supported, the settings pages too"]
goal: "Someone who holds the Supernote sideways, or draws in a landscape note, can use every page of Comic Panels and gets the panels in the right place."
requirements: []
tasks: ["[[TASK-0184-Every-Page-Works-On-A-Tablet-Held-Sideways]]", "[[TASK-0185-Draw-Puts-Everything-In-Its-Place-On-A-Landscape-Note]]", "[[TASK-0186-The-Texts-Say-That-Sideways-Works]]", "[[TASK-0187-Every-List-Stands-At-The-Right-Place]]", "[[TASK-0188-Draw-Keeps-Its-Size-When-The-Tablet-Is-Held-The-Other-Way]]", "[[TASK-0189-Draw-With-Layer-Lands-Exactly-However-The-Tablet-Is-Held]]", "[[TASK-0190-The-Number-You-Type-Stays-Above-The-Keyboard-Sideways]]", "[[TASK-0191-Update-This-Page-Works-However-The-Tablet-Is-Held]]", "[[TASK-0192-Update-This-Page-Is-Quicker]]", "[[TASK-0193-Headings-Links-Pictures-Text-Boxes-And-Erased-Strokes-Come-Along-However-The-Tablet-Is-Held]]", "[[TASK-0194-Update-This-Page-Changes-The-Background-In-The-Note-File]]", "[[TASK-0195-Page-Set-Up-Puts-The-Backup-Back-As-A-New-Note]]", "[[TASK-0196-A-Slanted-Border-Ends-At-The-Corner-Of-Its-Panel]]", "[[TASK-0197-Template-Draws-A-New-Picture-Of-The-Panels]]", "[[TASK-0198-Layer-Lays-All-Its-Lines-Anew-At-Every-Draw]]", "[[TASK-0199-The-Plan-Is-The-Panels-Themselves]]", "[[TASK-0200-Layer-Asks-To-Replace-A-Template-With-Panels]]", "[[TASK-0201-Grey-Borders-In-A-Template-Are-Read-As-Panels]]", "[[TASK-0202-Snap-Works-On-A-Line-Over-Several-Rows]]", "[[TASK-0203-Template-Takes-The-Emptied-Panel-Layer-Away]]", "[[TASK-0204-A-Slanted-Line-Snaps-With-All-Its-Ends]]", "[[TASK-0205-One-Row-Moves-The-Selected-Point-Of-A-Line]]", "[[TASK-0206-The-Gaps-Are-One-Section-And-Two-Rows-Change-With-The-Tool]]", "[[TASK-0207-A-Slanted-Line-Lines-Up-With-The-Slanted-Lines-Beside-It]]", "[[TASK-0208-More-Room-In-The-Settings-Column]]", "[[TASK-0209-Template-Always-Updates-The-Open-Page]]", "[[TASK-0210-A-Line-Under-A-Slanted-Row-Snaps-To-The-Gap-Above-It]]", "[[TASK-0211-Template-Keeps-The-Shape-Of-Panels-Without-A-Border-In-The-Picture]]", "[[TASK-0212-Panel-Layers-And-Backup-On-The-Main-Page-And-Page-Set-Up-In-Sections]]", "[[TASK-0213-Greys-Stay-Grey-When-A-Number-Field-Is-On-The-Page]]", "[[TASK-0215-Every-Built-In-Background-Is-Read-As-Itself]]", "[[TASK-0216-A-Page-With-Nine-Panels-Opens-Quickly]]", "[[TASK-0218-A-Gap-Change-Works-On-The-Selected-Panels]]", "[[TASK-0219-A-Second-Draw-With-Layer-Takes-Half-The-Time]]", "[[TASK-0220-A-Gap-Pick-Changes-Exactly-The-Gaps-It-Should]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0014-Sideways-And-Landscape-Notes-On-Device]]"]
risks: ["[[RISK-0017-Stickers-On-A-Landscape-Page-Are-Measured-On-One-Manta-Only]]"]
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ["independent-reviewer (fresh context, reviewer 1)", "independent-reviewer (fresh context, reviewer 2)"]
review_date: 2027-01-01
review_verdict: changes-requested
review_round: 2
review_response: "Round two asked only for the walk of TST-0014, which is settled as partial in the release ledger. The eight smaller faults found after the reviews are repaired in a0a24d7 (TASK-0220). No third review. Decided on 2027-01-01: the completed features of this release are closed. TASK-0220, the last task, was tried on a Manta and closed the same day. No reviewer approved the feature, so the verdict stays as it was."
related: ["[[ISS-0010-The-Working-Page-Does-Not-Fit-Sideways-Or-On-A-Nomad]]", "[[TASK-0168-The-Front-Page-Scrolls-On-A-Smaller-Supernote]]", "[[FEAT-0007-Panels-Become-The-Page-Template]]", "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]", "[[REL-0001-v1.0.0]]"]
---

# Comic Panels works sideways and in a landscape note

## Goal
Someone who holds the Supernote sideways, or draws in a landscape note, can use every page of Comic Panels and gets the panels in the right place. This goes into the next version, the one meant for InkHub. The upload to InkHub waits for it.

> [!note] Required — 2026-12-30
> The possible faults in landscape are repaired before the release.

## Two different things
- **The tablet is held sideways.** The plugin's window is then wide and low, whatever the note is. In 1.0.0 the rows under the picture of the working page then covered part of the right column; [[TASK-0184-Every-Page-Works-On-A-Tablet-Held-Sideways]] repaired it.
- **The note was made landscape.** Its page is wider than tall, 2560 × 1920 pixels on a Manta. The note file calls such a page 1090, and an upright one 1000. Lines can then land in the wrong place.

Each can happen without the other, so all four combinations count.

## Scope
In:
- Every page of the plugin in windows of 1365 × 1024 (Manta), 1325 × 994 (A5 X) and 998 × 749 (Nomad), besides the three upright windows.
- Draw with "Layer" and with "Template", and templates saved by name, on pages of 2560 × 1920 and 1872 × 1404 pixels.
- A wide page in an upright window, and an upright page in a sideways window.
- The texts that say sideways is not supported.

Out:
- A setting for landscape. The plugin takes the page size from the note.
- Any change to the layout of an upright window. The working page sideways is laid out as [[TASK-0184-Every-Page-Works-On-A-Tablet-Held-Sideways]] says.
- The other plugins. Each has its own work for this.

## Findings
Checked on 2026-12-30.
- On the Manta held sideways, with a landscape note, the four rows under the picture lie on top of the number rows of the right column (screenshot of 1.0.0, 10:04). The picture shrinks to about 640 × 480 units. [[ISS-0010-The-Working-Page-Does-Not-Fit-Sideways-Or-On-A-Nomad]] had worked out that the rows run off the foot of the screen.
- `App.tsx` scrolls only in a window narrower than 1024 units (`SMALL_WINDOW`). A sideways Manta and A5 X are wider than that, so they do not scroll.
- Comic Panels 1.0.0 opened on a landscape note on the Manta. It read the page as 2560 × 1920, and the page was usable after 2785 ms. Nothing has been drawn there by Comic Panels.
- On a landscape page the Supernote makes a sticker, the file Draw puts its lines in with, as if the page were upright. The box round it stops at the short side: 1930 wide for lines that run over all 2560 pixels. The lines themselves are whole. A plugin that puts the middle of that box on the middle of the lines puts them 320 pixels too far right (seen with Drawing Guides; supernote-plugins-common REF-0004).
- Draw reads its lines back and moves them by the difference, so most Draws should land right. Only when that read fails does it use the middle of the box (`boxFor` in `src/plan.ts`).
- "Template" writes the sticker of each layer itself, but refuses a turned page ("the page is turned", `src/sticker-file.ts`). The Supernote then has to make the sticker from a lasso. After a restart it refuses that with error 904 until a plugin's button in the lasso menu was tapped once, and no page is made.

## Acceptance
- [x] In the three sideways windows every row of every page can be reached, "▼ More below" shows while a row is hidden, and nothing passes the right edge or lies over something else. Evidence: the screen tests in the six windows (TASK-0184, TASK-0186, TASK-0187), and every page held sideways on a Manta with 1.0.11. On an A5 X and a Nomad it was checked in the tests only.
- [x] In the three upright windows, with an upright page, a page keeps the places and sizes of 1.0.0 except where a change was decided since: the Gaps section and the Line or Grid rows ([[TASK-0206-The-Gaps-Are-One-Section-And-Two-Rows-Change-With-The-Tool]], 2026-12-31), the settings column ([[TASK-0208-More-Room-In-The-Settings-Column]], 2026-12-31), the rows "Panel layers" and "Backup" and the sections of Page set-up ([[TASK-0212-Panel-Layers-And-Backup-On-The-Main-Page-And-Page-Set-Up-In-Sections]], 2026-12-31), and the Layout grid ([[TASK-0214-The-Layout-Page-Shows-Layouts-By-Rows-For-Upright-And-Landscape-Notes]], 2027-01-01). The working page of a wide page changed with the same decisions. The help page changed only in its words, and in the heights its topics take for them: the words follow what [[TASK-0197-Template-Draws-A-New-Picture-Of-The-Panels]], TASK-0200, TASK-0204, TASK-0205, TASK-0206, TASK-0208, TASK-0209, TASK-0212 and the shapes kept without a border changed (2026-12-31). Nothing moved on "Templates" with the keyboard up or in the rename box: their kept places changed because the test counted one line as two through a rounding error, repaired with TASK-0208. Compared with commit 337498a on 2027-01-01, element by element, in all three windows. The bar "▼ More below" is another: it has the new look in every window (decided 2026-12-30, for all plugins). Evidence: the element-by-element comparison with 337498a named in this criterion.
- [x] Turning the tablet while a page is open keeps that page, the choices and the plan. Evidence: a test turns each page both ways (TASK-0184), and turning with a plan passed on a Manta (1.0.1, TST-0014).
- [x] On pages of 2560 × 1920 and 1872 × 1404 pixels, in the tests, Draw with "Layer" puts every line within 1 pixel of its place when the tablet is held like the note. "Template" paints the page's new background and puts in no sticker, so how the tablet is held makes no difference to it ([[TASK-0194-Update-This-Page-Changes-The-Background-In-The-Note-File]] and [[TASK-0197-Template-Draws-A-New-Picture-Of-The-Panels]], 2026-12-31). Held the other way, with "Layer", every line lies within 3 pixels, on upright pages too: the Supernote puts the sticker in smaller, and it is made larger again in whole pixels ([[TASK-0188-Draw-Keeps-Its-Size-When-The-Tablet-Is-Held-The-Other-Way]]). Evidence: the Draw tests of TASK-0185 and TASK-0188, part of the `npm test` run under "Verification". On a Manta, "Layer" and "Template" on upright and landscape notes held either way were good (1.0.10 and 1.0.11).
- [x] On upright pages, with the tablet held upright, the calls of a Draw with "Layer" are pinned by `__tests__/drawCalls.json`. They are no longer those of 1.0.0: since [[TASK-0198-Layer-Lays-All-Its-Lines-Anew-At-Every-Draw]] (2026-12-31) Draw lays every line again. They were recorded again on 2027-01-01 with the replacement of lines the app passes, so a Draw that ignores it fails them. Evidence: `__tests__/drawCalls.json`, checked by `npm test`.
- [x] The user's drawing is still protected on an upright page, with fewer checks for "Template" than in 1.0.0, as decided on 2026-12-31, because the items on the layers are known to stay the same ([[TASK-0194-Update-This-Page-Changes-The-Background-In-The-Note-File]]). No items are counted and no page pictures compared. Draw adds and removes no page ([[TASK-0209-Template-Always-Updates-The-Open-Page]], 2026-12-31), so no Draw can remove a page with the user's drawing. Evidence: TASK-0194 and TASK-0209. Two review rounds after the work of TASK-0194 found no case where the drawing is lost.
- [~] The owner has walked [[TST-0014-Sideways-And-Landscape-Notes-On-Device]] on the Manta. Walked in parts on a Manta, not as a whole: the result is `partial` in the release ledger. Every step has an answer and none failed, from versions 1.0.1 to 1.0.14. Not reported: undo after step 11, which of a heading, link and text box the page of step 13 had, and how the tablet was held in step 9. With 1.0.15 the steps were not walked again.

Only a Manta is there. The A5 X and the Nomad are checked on the computer, and no text says they were tried.

## Verification
- **Full run after the repairs of TASK-0220 (a0a24d7), 2027-01-01:** `npm test` 4898 passed, 0 failed (77 s; the limit of 60 s is not met, ISS-0011). `npm run both-ways` 300 of 300 alike. `npx tsc --noEmit` clean.
- **Full run on 1.0.15, 2027-01-01:** `npm test` 4886 passed, 0 failed (76 s on a busy Mac; the limit of 60 s is not met, TASK-0217). `npm run both-ways` 300 of 300 alike.
- **Full run, 2027-01-01, 11:37:** `npm test`: 4845 passed, 0 failed, in 196 suites (88 s on a busy Mac; the limit of 60 s is not met, TASK-0217). `npx tsc --noEmit` clean. gradle passed earlier the same day; no Kotlin changed since. `npm run both-ways`: 300 of 300 alike, run before the last two small changes.
`npm test` on 2026-12-30, on commit 359eec8: 4595 passed, 0 failed, in 164 suites. It took 71 s with a load of 8 to 23 on 12 cores, over the limit of 60 s. In one run before it one suite did not start and its 18 tests were missing; the cause was not caught, and the next run was complete.

After the first round of the review, on commit b287ab5: 4813 passed, 0 failed. The worker of `borderUnderMark.test.tsx` crashed (SIGSEGV, as Node 24 was seen to do before); that file run alone passes its 8 tests. It took 118 s with a load of 14 to 53. `npx tsc --noEmit` is clean and eslint gives no errors outside `tools/`. Comic Panels was not tried on a tablet.

## Review
**Round 1, 2026-12-30: changes requested.** Two reviewers, each with a fresh context, read commit 337498a. Neither found a fault that puts the user's drawing at risk.

| Refuted claim | What was done |
|---|---|
| Upright pages look as in 1.0.0: the bar "▼ More below" has a new look, and no test saw it | The criterion names the decision; `__tests__/moreBelowBar.test.tsx` checks the look |
| Every line within 1 pixel: 2.7 to 6.4 px with the tablet held the other way | The worst case in the tests is 2.33 px now, mostly because the stand-in's box has the margin measured on the Manta (about 5 px a side). The size of the sticker file is read first; that decides the two cases measured on the Manta and a box that does not tell its size. The criterion says 3 px |
| "Template" on a landscape page: a copy shifted by 320 px passed the test that nothing moved | The stand-in moves a sticker from the lasso now, the shifted copy fails on both sizes, and a new test shows that the run keeps the old page |
| "Template": panel lines shifted by 320 px in the small note passed (one reviewer) | New tests hold every line within 1 px of its place for each kind of run, on both sizes |
| Same calls as in 1.0.0 on upright pages: not with the tablet held sideways | The criterion says "with the tablet held upright" |
| A check that cannot tell keeps both pages: a new page of unknown size is taken away | The criterion says so; the old page always stays |
| The owner has walked TST-0014 | Open until 1.0.1 is installed |

**Round 2, 2026-12-30: changes requested for one reason only.** One reviewer with a fresh context read commit 71c0802. The first six claims are fixed, and no code change is asked for. What stays open is the owner's walk of TST-0014. The reviewer corrected the reason given for the 2.33 px in the table above. That the new landscape tests catch panel lines shifted in the small note was checked by reading and by a shift that failed 36 tests, not by the names of the landscape tests.

### The work after the first review

Most of the feature was built after 2026-12-30, so that work got a review of its own.

**Round 1, 2027-01-01: changes requested.** Two reviewers, each with a fresh context, read 71c0802..a2308ee. Neither found a case where a line lands in the wrong place or the user's drawing is lost.

| Refuted claim or finding | What was done |
|---|---|
| The note file is never left damaged: the opening saved the note without waiting for the cut of a write that broke off | The opening waits for the cut, at most 10 s, and no cut starts after that; the cut refuses when the file has another length than when it was looked at (23f1ddc) |
| A broken-off write that a power loss left as zeros was not cut | It is cut, by one rule in Kotlin and JavaScript; a file that ends in a footer is left alone (23f1ddc) |
| The band warns whenever undo is lost: a stroke that cannot be read, or old lines no lasso can hold, gave no warning | Both warn (99b6331). While the strokes are still being read there is no warning yet; that stays |
| Saved panels are what a reading gives: with two 8 px borders and a 12 px gap, or slanted borders 4 px wide, the reading is the worse one | A tick asks `whyNotFromPicture` again and keeps the saved panels (99b6331). The claim is wrong as worded: the saved panels are what Draw painted |
| `drawCalls.json` pins the calls of a Draw with "Layer": it pinned a way the app no longer takes | Recorded again through `replacement`; leaving out `replace` fails all four (f217475) |
| Upright pages keep their places but for the listed decisions: the list was not complete | The criterion names what moved. Nothing moved that nobody decided (f217475) |
| No check that protects the drawing is made looser: fewer checks were decided on 2026-12-31 | The criterion says so (f217475) |
| The owner has walked TST-0014 | Open: the rest waits for 1.0.14, see its table |

**Round 2, 2027-01-01: changes requested for one reason only.** One reviewer with a fresh context read commit 2db6b7d. Every code finding is fixed: six repairs were broken again one by one and tests failed for the three about the cut, and two more test files failed without the reviewer seeing which test; the Kotlin side, the new recording of `drawCalls.json` and the list of what moved were checked by reading only. What stays open is the owner's walk of TST-0014.

**2027-01-01, the walk.** TST-0014, the one thing round 2 of both reviews left open, is settled as `partial` in the release ledger. TASK-0218 and TASK-0219 were built after these reviews. They had no formal review: the independent reviewer did not do one, and the rules allow no third round. A general helper is searching the two changes for faults instead.

**What was left before it closed, 2027-01-01.** Only TASK-0220: a feature cannot be `done` while a task under it is `doing` (`STATUSES.md`, validator VERIFY), and its repairs (a0a24d7) were not yet tried on a Supernote. The reviews do not hold it: the walk of TST-0014 that round two asked for is settled as `partial` in the release ledger. No reviewer approved it, so the verdict stays `changes-requested`. Decided on 2027-01-01: the completed features of this release are closed.

**Closed, 2027-01-01.** TASK-0220 is done: its repairs were tried with 1.1.1, and all three gap tests passed. The repairs had no formal review either; their tests and the random gap picks in `npm test` cover them.

## Impact on what exists
- **Replaces a decision.** On 2026-12-29 it was decided that these pages need no work for sideways ([[ISS-0010-The-Working-Page-Does-Not-Fit-Sideways-Or-On-A-Nomad]], [[TASK-0168-The-Front-Page-Scrolls-On-A-Smaller-Supernote]]). The decision of 2026-12-30 replaces that. No other conflict was found. Checked: FEAT-0007, FEAT-0009 and FEAT-0012. The project has no requirement notes and no active phase.
- **Risk scan.** The new danger is a sticker placed wrong on a landscape page: [[RISK-0017-Stickers-On-A-Landscape-Page-Are-Measured-On-One-Manta-Only]]. The sticker file itself is already in [[RISK-0016-The-Sticker-File-Format-Can-Change]]. No new dependency, permission or setting.

## Links
- Plan: `docs/features/sideways-and-landscape/plan/PLAN.md`
- Shared rule: supernote-plugins-common REF-0009, "The three models every plugin supports"
- The same work in Drawing Guides: supernote-perspective-guides FEAT-0025, with its TASK-0175 and TASK-0176
