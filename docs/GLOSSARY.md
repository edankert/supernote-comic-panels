---
type: glossary
id: GLOSSARY
status: active
owner: team:docs
created: 2026-12-12
updated: 2026-12-19
tags: [glossary]
---

# Glossary

- **layer**: one sheet of a note page that can be hidden or shown on its own. A page has the template layer, Main Layer and at most three more.
- **Main Layer**: the layer every note page has and cannot lose.
- **extra layer**: one of the at most three layers beside Main Layer (ids 1 to 3).
- **element**: one stored thing on a page: a line, a straight line, a picture, a text box.
- **panel**: one box of a comic page, drawn as four straight lines. Panels this plugin drew are found again from their lines; other panels are found from the template.
- **layout**: an arrangement of panels on a page, such as "2 x 2".
- **margin**: the space between the page edge and the panels.
- **gap**: the space between one panel and the next.
- **drawing id**: six characters (0-9, a-z) shared by every line of one tap on "Draw panels" or "Split panel".
- **inside, crossing, outside**: where a stroke lies in a panel for Clear. Crossing means part of it leaves the panel by more than 12 px.
- **tag**: the text `cp1|<drawing id>|p<number>` the plugin writes into every line it draws, so Replace, Split and Clear can find them again.
- **Replace**: removing the plugin's own older panels from the layer after the new ones are in. Goes with [[FEAT-0004-One-Main-Page-With-Split-And-Merge]].
- **planned change**: a split, merge or clear kept until Draw. It shows over the picture and changes nothing on the note before Draw.
- **white mark**: a white straight line with this plugin's tag. It hides part of an old border, so two panels open into each other or a new gap opens into the old border.
- **main page**: the one page of the plugin that selects panels and draws ([[FEAT-0004-One-Main-Page-With-Split-And-Merge]]).
- **PluginHost**: the Supernote system app that runs plugins inside NOTE and DOC.
- **workflow**: A canonical “front door” activity documented under `workflows/`.
- **feature**: A work package (goal + scope + acceptance) tracked under `features/`.
- **issue**: A problem/gap/bug tracked under `issues/`.
- **change note**: A “what changed and why” record under `changes/`.
- **release test**: Testing a release by hand, check by check. Until 2026-09-27 it was called the walk (project-os-dev ADR-0050).
- **release test sheet**: The generated document a release is tested from — the changed screens first, then every owed check in order with its setup, steps and expected result inline (`tools/instructions/TESTING.md`, "The release test").
- **tester**: The person doing the release test.
- **section**: A group of checks that share one setup state — one build, one account tier, one piece of hardware on the bench — tested in one go.
- **what changed**: The release test sheet's first part: the screens this release changed, one sentence per change, with the screen at the last release beside the screen now.
- **result**: What a tester records for a check: pass, fail, partial, question, blocked, N/A or excused. A ledger entry stores it under `result`.
- **test kind**: Feature, regression or automated: which of the three kinds a check is, derived from its `covers:` and `command:`.
- **procedure**: A written script for one section — the setup stated once, then numbered steps, each naming the screen it happens on. One file per section under `docs/tests/acceptance/release-test/`.
- **owed part**: One numbered step of a check this platform still owes, which is what a procedure is counted against. A check whose steps are not numbered is one part.
- **expectation tag**: A label such as `TST-0648.4` on a line of a procedure step, saying that line satisfies step 4 of that check.
- **section order**: `docs/tests/acceptance/RELEASE-TEST.md`, the one file per project that authors the order of the sections.
