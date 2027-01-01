---
type: "[[task]]"
id: TASK-0054
title: "Straight lines under 4 px on a layer are not panel borders"
status: done
phase:
owner: unassigned
created: 2026-12-22
updated: 2026-12-30
source: ["Chat, 2026-12-22, three messages: thin straight lines are no panel borders; the rule also goes into the other plugins and the common notes; a page with straight lines but no panels shows the dashed area and can take panels"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[ISS-0003-Comic-Cannot-Start-On-A-Page-With-Template-Lines]]", "[[TASK-0032-Thin-Template-Lines-Are-Not-Panel-Borders]]", "[[TASK-0045-Border-Width-No-Longer-Offers-3-px]]", "[[RISK-0004-Template-Line-Limits-May-Not-Fit-Real-Templates]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Straight lines under 4 px on a layer are not panel borders

After this task, a dark straight line on a ticked layer counts as a panel border only when it is at least 4 px wide. A thinner line is ignored, as thin template ink already is ([[TASK-0032-Thin-Template-Lines-Are-Not-Panel-Borders]]). Before this task such a line was a wall (something the panel search cannot cross) at any width, so one thin ruled line could keep a page from counting as empty.

## The rule
- The limit is 4 px, the number `TEMPLATE_WALL_MIN_THICKNESS_PX` already holds in the shared `src/pixels.ts`. Use that constant; do not write a second 4.
- A line's width is the element's `thickness` divided by `PEN_UNITS_PER_PX` (96). A line of exactly 384 units is 4 px and stays a border.
- The rule never reads `userData`: each plugin is handed only its own tags, so a rule by tag would give a different answer in each plugin.
- A white line or stroke still clears walls at any width. A freehand dark stroke is still never a wall.
- A line of 4 px or more that crosses a whole panel splits it. There is no special handling.

## Where the change goes
- In the shared `src/panels.ts`, inside `wallKind`: it answers 'skip' for a dark straight line under the limit. Comic Panels' own `wallsForTicks` and `ownStraightLines` (`src/plan.ts`), Perspective Guides' `pageStrokeKind` (its `src/plan.ts`) and the shared `wallsAndCrosses` all ask `wallKind`, so they follow.
- **One caller must not follow.** `wallsAndCrosses` also asks `wallKind` to find crosses: two lines of the user's own that cross and mark a point. A cross of thin lines must still be found. Split the function: one part says what kind of element it is, without the limit, and the cross search uses that part; `wallKind` adds the limit.

## What the other repos need
This task edits only this repo. The shared files must be identical for a release, so each of these has its own task in that repo (IDs under "Outcome"):
- **supernote-composition-guides:** the same `src/panels.ts` byte for byte, the new cases in `__tests__/panels.test.ts`, and a look at `__tests__/whiteGuides.test.ts` and `__tests__/plan.test.ts`, which build walls from lines.
- **supernote-perspective-guides:** the same `src/panels.ts` byte for byte, and a test that `pageStrokeKind` in its `src/plan.ts` skips a thin line. Its parameter type has no `thickness` field; add it there.
- **supernote-plugins-common:** `docs/reference/REF-0012-Picking-A-Panel.md`, section "Walls": "A dark straight line on a ticked layer is a wall" becomes "… is a wall when it is at least 4 px wide", with the template limits of 4 px and 48 px beside it.

At first it was assumed that the other two plugins already had this rule. They have the template half; the half for lines on layers is in none of the three.

## Assumptions the owner can overrule
- A line whose element gives no `thickness` counts as a border, as today.
- This plugin's own lines follow the same limit. No 3 px borders are in use (2026-12-22); an old page that does hold one loses that border, and the plugin no longer takes such a line away.

## Definition of Done
- [x] Unit tests in `__tests__/panels.test.ts`: a line of 383 units is skipped and one of 384 is a wall; the same with and without a `cp` tag; a thin white line still clears a wall; a line with no thickness is a wall; two crossing thin lines are still found as a cross.
- [x] Unit test: a page with one thin line inside the margins and nothing else counts as empty (`emptyPageArea` is not null).
- [x] Unit test: a 4 px line that crosses a whole panel gives two panels.
- [x] The three follow-ups above are opened in their repos: supernote-composition-guides TASK-0032, supernote-perspective-guides TASK-0119 and supernote-plugins-common TASK-0001.
- [x] README, "Split page" section: "straight lines on the ticked layers at any width" becomes the 4 px rule.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six shared files identical with supernote-composition-guides.

## Notes
- Files: `src/panels.ts` (shared), tests, `README.md`.
- `cmp` finds all six shared files identical with supernote-composition-guides, and `src/panels.ts` identical with supernote-perspective-guides.
- No trigger of the risk scan applies: no new package, path, setting, environment variable or exposure.

## Outcome
A dark straight line under 4 px on a ticked layer is no longer a panel border. A page that holds only thin sketch lines now counts as empty and shows the dashed rectangle at the margins.

- **The rule** is in the shared `src/panels.ts`. `elementKind` says what kind of element it is at any width, and the search for crosses asks it. `wallKind` adds the limit, with `TEMPLATE_WALL_MIN_THICKNESS_PX` and `PEN_UNITS_PER_PX` from `src/pixels.ts`. A `thickness` that is missing or 0 counts as "no width given", so that line stays a border.
- **What follows without a change of its own:** the walls and this plugin's own lines (`src/plan.ts`), and the count of the user's borders that a template would miss (`isUserBorder` in `src/template.ts`).
- **Clear does not follow.** `isEdgeLine` in `src/clear.ts` still keeps every dark straight line on a ticked layer as an edge of the panel, thin ones too. This task did not ask for a change there, and changing it would make Clear remove more of the user's drawing.
- **Tests:** new cases in `__tests__/panels.test.ts`, and `__tests__/thinLines.test.ts` for the empty page, the split panel, this plugin's own lines and the user's lines. No existing test had to change for the new rule.
- **Tests that failed before this task, repaired here:** 63 screen tests failed because the stand-in device in `__tests__/screen.test.tsx` had no `readTemplateFacts`, and the tests expected Draw as "Lines on a layer" while the main page starts on "Template" ([[TASK-0048-Draw-As-Template-On-The-Main-Page]]). `__tests__/colour.test.ts` failed now and then because it mocked the installed `sn-plugin-lib` as a virtual module.
- **Results on 2026-12-22:** `npm test` 31 suites, 803 passed, 0 failed; `tsc` and `eslint` clean; `cmp` finds the six shared files identical with supernote-composition-guides.
- **Other repos:** supernote-composition-guides TASK-0032 is done (513 tests pass). supernote-perspective-guides TASK-0119 has the identical `src/panels.ts` (860 tests pass); its note is still `doing`. supernote-plugins-common TASK-0001 is done: REF-0012, "Walls", states the 4 px rule.
- **Not run on the Supernote.** [[TST-0010-One-Working-Page-On-Device]] step 11 checks this rule there, after the later tasks of the feature are built. The task stays `doing` until TST-0010 has a verdict: the validator reports `VERIFY-ACCEPTANCE` for a `done` task whose covering acceptance test is not settled. The change is in [[CHG-20261222-Thin-Straight-Lines-On-Layers-Are-Not-Borders]].
- **Left open:** whether Clear should also ignore thin lines ([[FEAT-0009-One-Working-Page-For-Every-Panel-Change]], "Open for the owner").
