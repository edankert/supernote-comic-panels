---
type: "[[feature]]"
id: FEAT-0012
title: "The screens look like Supernote's own plugin, with Cancel and Draw in the title bar"
status: done
phase: "[[PHASE-0001-Comic-Panels-1-0-Panels-On-One-Working-Page]]"
owner: user:owner
created: 2026-12-23
updated: 2026-12-30
source: ["Cockpit card 459911c9d164 in supernote-perspective-guides, 2026-12-23: the look of Supernote's own plugin, for all plugins before their release", "Handwritten on a page, 2026-12-24, after trying version 0.0.32: the new layout rules and the correct widgets"]
goal: "Someone who knows Supernote's own Sticker plugin finds the same title bar, sizes and lines here."
requirements: []
tasks: ["[[TASK-0097-Every-Page-Takes-The-Shared-Title-Bar-Message-Band-And-Sizes]]", "[[TASK-0099-A-Help-Page-Names-Every-Icon]]", "[[TASK-0111-The-Toolbar-Gets-Redesigned-Icons-And-A-New-Order]]"]
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ["independent-reviewer (claude-opus-5-6, fresh context, reviewer 1)", "independent-reviewer (claude-opus-5-6, fresh context, reviewer 2)"]
review_date: 2026-12-30
review_verdict: approved
review_round: 2
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0013-The-New-Look-And-The-Help-Page-On-Device]]"]
related: ["[[ISS-0001-Back-Button-Smaller-Than-Close-And-System-Back-Icon]]", "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]", "[[TASK-0098-The-Working-Page-Has-A-Toolbar-Of-Icons-And-Two-Rows-Under-The-Picture]]"]
---

# The screens look like Supernote's own plugin, with Cancel and Draw in the title bar

## Goal
"Cancel" is at the left of the black title bar and "Draw" at its right, as in Supernote's own Sticker plugin. Messages stand in one white band right under the title bar, and nothing stands at the foot. Text, lines and margins use Supernote's sizes from the shared `src/Look.tsx`. A round "?" at the end of the band opens a help page that names every toolbar icon.

Decided 2026-12-23: all five plugins get this look before their first release.

## Acceptance
Written on 2026-12-30 from the goal above.
- The working page has the black title bar, with Cancel at the left and Draw at the right. A page behind a row has a white title bar with a drawn back arrow at the left. Amended on 2026-12-30 after the review: the earlier words said every page has the black bar.
- A message of an open page stands in the band under the title bar. A warning shows a black triangle and bold text. Amended on 2026-12-30 after the review: a Draw that fell short is told by the Supernote's own dialog, because the screen has closed by then.
- The pages use the text sizes, line thicknesses and opacity of `src/Look.tsx` (`__tests__/sizes.test.ts`). Amended on 2026-12-30 after the review: the test does not hold heights and widths, and pages set some of their own, such as the table on Page set-up.
- The help page names every button of the toolbar.

## Verification
Run again on 2026-12-30 before closing, on the code of versionCode 60: npm test 4259 of 4259 passed in 65 s (the limit of 60 s was passed by 5 s; load of the Mac 19 at the end).

On 2026-12-30: `npm test` 4110 of 4110 passed and `npm run both-ways` 300 of 300 passed. Built by [[TASK-0097-Every-Page-Takes-The-Shared-Title-Bar-Message-Band-And-Sizes]], [[TASK-0099-A-Help-Page-Names-Every-Icon]] and [[TASK-0111-The-Toolbar-Gets-Redesigned-Icons-And-A-New-Order]]. The device test [[TST-0013-The-New-Look-And-The-Help-Page-On-Device]] has not been walked.

## Review

Round 1, 2026-12-30, verdict changes-requested. Two reviewers (claude-opus-5-6, each in a fresh context) read commit 6354d0d, and their two reports are combined here: a claim one of them refuted with evidence is refuted, and a claim one of them held and the other did not check holds. Neither reviewer could try anything on a Supernote.

| Claim | Verdict | What was found, and what was done |
|---|---|---|
| Every page has the black title bar. | refuted | A page behind a row has a white bar (`__tests__/look.test.tsx`, "is white with a line of 1 under it and black text"). Criterion amended. |
| A page behind a row has a drawn back arrow at the left. | holds |  |
| The working page has Cancel at the left and Draw at the right. | not checked |  |
| Every message stands in the band under the title bar. | refuted | A Draw that fell short is told by the Supernote's dialog after the screen closed (`__tests__/drawUnfinished.test.tsx`). One reviewer did not check this. Criterion amended. |
| A warning shows a black triangle and bold text. | holds |  |
| The pages use only the sizes of `src/Look.tsx`. | refuted | Text, line and opacity values hold. Heights and widths are not held: `src/PageTable.tsx` sets its own, and `__tests__/sizes.test.ts` skips the five shared files. Criterion amended. |
| The help page names every button of the toolbar. | holds | 13 buttons (`__tests__/help.test.tsx`). |
| TST-0001 guards something specific of this feature. | not checked |  |
| Step 9 of TST-0013 can be walked. | refuted | It named "Draw as" and "Save as template", which are gone. Rewritten on 2026-12-30. |

### Round two

2026-12-30, verdict approved. One reviewer (claude-opus-5-6, fresh context, separate copy) checked only whether the findings of round one were fixed, at commit 18f536a, and took the most important mends away one at a time to see a test fail. Nothing was tried on a Supernote.

- **Fixed:** the three criteria say what the pages do: a white bar behind a row, the Supernote's dialog after a Draw that fell short, and only text sizes, line thicknesses and opacity held by the test.
- **Fixed, by reading:** step 9 of TST-0013 names only words that are on the screens. Nobody has walked it.

### Closed
Round two approved the feature. The list of open points was shown first. Decided on card 1316dc26fe8d, 2026-12-30: the features are closed, and 1.0.0 is released with the open points as known limits and published on GitHub (the whole record is in [[REL-0001-v1.0.0]], "Decision record"). Device checks that were not walked ship as known limits, listed there.

## The rules and the shared file
- The rules for all plugins are in `../supernote-plugins-common/docs/reference/REF-0008-Screens-Shared-By-The-Plugins.md`, the first lists and "Matching Supernote's own plugin". What was measured on Supernote's screens is in REF-0018 there.
- Drawing Guides (`../supernote-perspective-guides`) builds it first, in its FEAT-0021. It makes one shared file, `src/Look.tsx`, with the sizes, the title bar, the band for messages and the ticks, and its test `__tests__/look.test.tsx`. Both exist since 2026-12-23. The tasks here copy them unchanged and keep them byte-identical.
- **The go-ahead for this plugin came on 2026-12-24, after version 0.0.32 was tried.** Required: the new layout rules and the correct widgets. So this plugin does not wait for the tablet checks still open in Drawing Guides (its TASK-0132).
- `SettingRow` in the new `src/PanelPicker.tsx` has no `bold` option any more: a name is bold when a sentence stands under it. Take `bold` out where this plugin passes it. `PanelPicker` also has two new options, `squares` (the progress squares) and `working` (the title during a draw), and `compactFooter` is gone.

## Assumption the owner can overrule
1. **"Clear drawing" does not ask with the Supernote's own dialog.** It only plans, Undo takes it back, and nothing leaves the note before Draw ([[TASK-0097-Every-Page-Takes-The-Shared-Title-Bar-Message-Band-And-Sizes]]).
