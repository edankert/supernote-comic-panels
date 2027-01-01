---
type: "[[task]]"
id: TASK-0173
title: "A border moves and slants with several panels on one side"
status: done
phase:
owner: agent:claude
created: 2026-12-29
updated: 2026-12-30
source: ["The owner, 2026-12-29, about 21:54, in the chat, while trying 0.0.56"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[TASK-0147-Lines-In-Line-Are-Held-As-One]]","[[TASK-0167-The-Front-Page-Lines-Up-And-Does-Not-Jump]]"]
tests: ["[[TST-0001-Unit-Tests]]","[[TST-0010-One-Working-Page-On-Device]]"]
---

# A border moves and slants with several panels on one side

> [!note] Reported — 2026-12-29, about 21:54
> A border with two panels on one side and a single panel on the other cannot be moved.

## What happened
A template with four panels under each other. One upright line was planned through the two upper rows, so the second row has two panels. Then the third panel was selected and the border above it held and dragged. The band refused: "The panels on the two sides of this border are not equally long, so the border cannot move. Merge the 2 panels above it into one first, then move it."

The band also grew to three lines with that sentence under a warning, and the page moved down. The front page has room for two lines, so that it does not jump (TASK-0167).

## What it must do
- **Move:** when the panels on one side of the gap reach together as far as the panels on the other side, the border moves and all of them follow. Two above and one below, one above and three below, two above and two others below; upright borders the same.
- **The gaps that end at the border** (here the upright gap between the two upper panels) get longer or shorter with it, with their borders.
- **Only what must move:** a border further along the same line that shares no panel with it stays, unless it is held with it by the rules there are now.
- **Selection:** with one of the two panels selected the whole border still moves, since the panel across cannot move for a half.
- **Still refused:** when the two sides do not end at the same places and nothing further along closes that, or when a panel would get too small. The sentence says in one line what is in the way.

## Slanting too
> [!note] Required — 2026-12-29, about 21:56
> Such a border can be slanted as well.

- The end grips show on such a border, and dragging one slants it for all panels on both sides at once. One Undo takes it back.
- Each border that ends at the slanted one reaches it at its own height, so the panels stay closed with clean corners.
- A border that is slanted already, with several panels on a side, can be moved, slanted further and made straight again.
- Snap to 15, 30 and 45 degrees and straight, and the numbers for the ends and the angle, work as for any other border.

## Done when
- [~] Failing tests first, among them the page and the presses of the log of 21:52 to 21:53. The tests of the move were written after its code (see "Handoff").
- [x] Works for lines planned in this opening, for borders this plugin drew before, for borders of a template and for the user's own lines, level and upright.
- [x] Slanting such a border works in the same cases, also after a move and the other way round.
- [x] Snap, the numbers X, Y, ends and angle, Undo, the grey line while the pen is down, the picture and the later steps of the plan are right.
- [x] The two ways of working a plan out give the same.
- [x] A refusal fits in one line under a warning at 1024 units, and the page does not jump.
- [x] Works at 1024 × 1365, 994 × 1325 and 749 × 998 units, and on a page of 1404 × 1872 pixels.
- [x] `npm test`, tsc, eslint and both-ways pass; help, README and CLAUDE.md are right.
- [x] The owner sees it on the Supernote. 2026-12-30, 1.0.0 (versionCode 58), test 2 passed; the log from 08:03 to 08:04 shows the border between one panel and two moved and slanted, and drawn with "Layer".

## Found in the check of 23:13
Checked by planning slants of 200 px up and down over all made-up pages of `testing/runPages.ts`, and by drawing twelve of them as pictures. Every move works and the slants look right. Two faults, both only with straight lines of the user's own:

- [x] A slant towards the side with several panels is refused from about 60 to 80 px on with "it would run into another panel", though no other panel is there (two above one and two above two others, both grips, cells and outlines). Lines of the plugin and of a template slant there.
- [x] Specks of a pixel or two stay at the old corners, where a side was made shorter or longer.

## Handoff
- **Done (2026-12-29, 23:28):** move and slant are built and tested; steps 90 and 91 of TST-0010 are for the owner. A second full `npm test` passed 4085 tests and lost `coverFast.test.ts` to a crashed test process; that file passes alone.
- **Installed:** 0.0.57 is in `MyStyle` since 00:25 on 2026-12-30, with the same md5 as on the Mac. The yes of card 52448ccf0e4f is used up. Before it, `npm test` passed whole on a quiet Mac: 4086 tests in 62 s.
- **Next:** The owner tries steps 90 and 91 of TST-0010; read the log and take a screenshot after it.
- **Set aside:** a rule for exactly two panels against one; a wider white in the plan itself (TASK-0172).
- **Going on apart from this:** TASK-0174 (specks after a slant with one panel on each side) and TASK-0172 (the faint line).

## Outcome

A border with several panels on a side now moves and slants. Nothing was tried on a Supernote.

- **The rule:** from the held panel, the plugin collects every panel on both sides of the gap whose facing sides lie on one line. When the two sides start and end at the same places, the border moves or slants as one step (`borderRun`, `planMoveRun` and `planSlantRun` in `src/edits.ts`). It is used only where one panel facing one panel is not enough.
- **Slanting** is planned on the cells, also on a page planned on outlines. Each panel gets its side along the new line, with the rule for an outer border (`sideSlant`).
- **A "Gaps" pick** on such a border now works too. **Merge** of a slanted one makes it straight first, in the same step.
- **Also changed:** while such a border is dragged, its old place is covered over the whole run, also between the pieces.
- **Refused:** sides that do not end level ("The two sides of this border do not end level. Cut or merge panels until they do."), a slant with a side beside the run already slanted ("A side beside this border is slanted, so this border cannot be slanted."), a panel that would get too narrow, a move past the page edge or into another panel.
- **Plans as before:** 300 random cases, planned on cells and on outlines, gave the same changes as before slanting was built, except where the earlier code refused. The borders that the held line reports at its two ends changed: each now lies at its own end of the run.
- **Fixed after the check of 23:13:** the refusal came from a 4 px wall cell that a user's line leaves past its last pixel. On a run, the question "does the side run into another panel" no longer counts walls within 8 px of the run's own old borders, where no other panel can lie. The specks were pixels of an old upright side above the slanted line's first row; the white mark now goes on to the middle of the new line. Both changes apply only to borders with several panels on a side. A slant with one panel on each side still leaves the same specks of 1 or 2 px on a page of the user's lines, and was not changed.
- **Tests:** `__tests__/runRange.test.ts`, `__tests__/runSpecks.test.ts` (not for templates, whose borders it cannot paint), `__tests__/runSlant.test.ts`, `__tests__/runShown.test.tsx`, `__tests__/runBorder.test.ts` and one test in `__tests__/screen.test.tsx`.
- **Checks:** `npm test` 4086 tests; the last full run passed 4029 and lost one file, `__tests__/slantSnaps.test.tsx`, to a crashed test process (SIGSEGV), and that file's 57 tests pass when run alone. It took 69 s on a busy Mac, over the 60 s limit. tsc is clean, eslint has no errors in the plugin's code, both-ways 300 of 300 with no difference (190 s, over the 180 s limit).
- **Time:** a slant on a made-up page takes at most 113 ms with node's JIT off, so about 1.7 s on the tablet by the factor of 15.
- **Not proved:** the tests of the move were written after its code. The wall cell past the end of a user's line stays in the walls; chains of slants on the made-up pages pass with it there.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-30 (user:owner)
> Does version 0.0.57 go on the tablet when it is ready? It moves and slants a border with several panels on one side. The faint grey line under the top border of the page is not solved in it.
> Decided: install 0.0.57 once the last two faults with hand-drawn borders are mended and the tests pass.
