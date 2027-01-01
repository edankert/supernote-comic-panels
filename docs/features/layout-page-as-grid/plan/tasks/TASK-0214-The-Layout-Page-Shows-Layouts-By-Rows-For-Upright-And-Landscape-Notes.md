---
type: "[[task]]"
id: TASK-0214
title: "The Layout page shows layouts by rows, for upright and landscape notes"
status: done
phase:
owner: agent:claude
created: 2027-01-01
updated: "2027-01-01"
source: ["Chat, 2027-01-01, on 1.0.8"]
parent: "[[FEAT-0016-The-Layout-Page-Shows-Its-Layouts-In-A-Grid]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[FEAT-0015-A-Saved-Template-Is-Chosen-On-The-Working-Page]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# The Layout page shows layouts by rows, for upright and landscape notes

The Layout page becomes a grid of pictures, sorted by number of rows. An upright note has 42 layouts, 18 of them with four rows, and a landscape note has 36 of its own. The layouts that Grid can make go. Decided 2027-01-01.

## What was asked

Requested 2027-01-01: better layouts in this release. A layout should take the margins, widths and colours that are set, which a template does not; the code was read to confirm it. The page needs something better than one plain list. The existing layouts are reviewed for use: those that Grid can also make may go, and new ones may come in.

Requested 2027-01-01, after the first pictures, which were sorted by number of panels: layouts with four rows, the kind used most, and a set of its own for a landscape note, with pictures of it.

Decided 2027-01-01, on the three pictures: build it as shown, and add layouts in "Tall and large" that have four rows. Six were added: the second line of "Tall and large".

## What a layout follows today (read in the code)

- A layout takes the margins, both gaps, the border width and the border colour of this page, and Layer or Template, as set when it is picked (`placeWay` in `App.tsx`, `placeCells` in `src/layouts.ts`).
- Right after the pick its panels are selected, so a pick in Width, Colour or Gaps changes the whole layout.
- A margin changed before Draw moves it too. After Draw it is a page with panels like any other.
- The small pictures do not follow these values: they have a fixed margin and gap (`layoutPreview`).

## Review of the twelve layouts

Nine are plain grids, which Grid makes: one panel ("Outer border"), 1 × 2, 1 × 3, 1 × 4, 2 × 1, 2 × 2, 2 × 3, 3 × 3 and 2 × 4 (columns × rows). Only three are not: wide on top, wide at the bottom, tall on the left.

One difference: a layout replaces every panel of the page in one tap. Grid splits the selected panels, so on a page with panels it needs "Start again" first.

## What changes

- **The page:** one section for each number of rows, and a last one "Tall and large" for panels that reach over more than one row. Six pictures in a line. No names under them; a screen reader hears a name. A tap puts the layout on the page and goes back, as now. The one in use has a thick black frame.
- **The note decides the set:** a page wider than high (`isLandscape`) gets the landscape set, whichever way the tablet is held.
- **The pictures follow the values of this page:** shape of the note page, margins, gaps, border width and colour.
- **Sizes:** six in a line; on a tablet held sideways with an upright note twelve in a line, a section of six on the left half. The pictures are as large as fits without a scroll, but never smaller than about 96 units wide; then the page scrolls. By the drawings nothing scrolls on a Manta. A Nomad may scroll.
- All layouts have straight borders; a slant is one drag of an end grip afterwards.

Panels in each row, from the top; "large" is a row twice as high, and "2+1" means the first panel twice as wide as the second.

**Upright note (42)**

| Section | Layouts |
| --- | --- |
| 2 rows | 1-2; 2-1; large 1-3; 3-large 1; 2-3; 3-2 |
| 3 rows | 1-2-1; 1-2-2; 2-1-2; 2-2-1; 1-2-3; 3-2-1; 1-3-3; 3-1-3; 3-3-1; 2-3-2; 3-2-3; (2+1)-(1+2)-(2+1) |
| 4 rows | 1-2-2-2; 2-1-2-2; 2-2-1-2; 2-2-2-1; 1-2-1-2; 2-1-2-1; 1-2-2-1; 2-1-1-2; 1-2-3-2; 2-3-2-3; 3-2-3-2; (2+1)-(1+2)-(2+1)-(1+2) |
| Tall and large | tall left and two; two and tall right; tall left and three; three and tall right; large at the top left and five around it; large at the bottom right and five around it; large-2-2; 2-2-large; 2-large-2; tall at the top left and tall at the bottom right with two beside each; tall left and four; four and tall right |

**Landscape note (36)**

| Section | Layouts |
| --- | --- |
| 1 row | 2+1; 1+2; 2+1+1; 1+2+1; 1+1+2; 2+1+2 |
| 2 rows | 1-2; 2-1; 1-3; 3-1; 2-3; 3-2; 1-4; 4-1; 3-4; 4-3; (2+1)-(1+2); (2+1+1)-(1+1+2) |
| 3 rows | 1-2-3; 1-3-3; 3-1-3; 3-3-1; 2-3-2; 3-2-3 |
| Tall and large | tall left and two; two and tall right; tall left and 2 × 2; 2 × 2 and tall right; tall in the middle with two on each side; two in the middle with a tall one on each side; two tall and two; two and two tall; large left and three; three and large right; large at the top left and five around it; large at the bottom right and five around it |

Pictures: `docs/reference/assets/2027-01-01-layout-page-by-rows.png`, `2027-01-01-layout-page-landscape-note.png`, `2027-01-01-layout-page-other-screens.png`, `2027-01-01-layouts-that-go-and-pictures-that-follow.png`. The exact cells are at the end of this note.

**Checked:** the real planner cuts all 78 as meant, with gaps of 12, 48 and 96 px, on cells and on outlines: the upright set on pages of 1920 × 2560 and 1404 × 1872 pixels, the landscape set on 2560 × 1920 and 1872 × 1404. The cells of `src/layouts.ts` can hold them as they are. None of them is a plain grid and no two are the same.

## Other way, not proposed

Build the page row by row: a number of rows, and a number of panels for each (`2027-01-01-layout-page-row-by-row.png`). It makes every mix of rows, but takes more taps and makes no tall or uneven panels.

## Acceptance

- [x] An upright note shows the 42 upright layouts and a landscape note the 36 landscape ones, in the order of the pictures, whichever way the tablet is held.
- [x] A test checks that no layout is a plain grid and that no two in a set are the same, and that the planner cuts each of them as its picture shows, on cells and on outlines.
- [x] The pictures have the shape of the note page and this page's margins, gaps, border width and colour. A border is at least one pixel of the screen wide.
- [x] A tap plans the layout and goes back, Undo takes it back, and the layout in use has a thick black frame, as before.
- [x] Every picture has a name for a screen reader, such as "4 rows: 1, 2, 2 and 2 panels", and says whether it is the one in use.
- [x] Nothing scrolls in windows of 1024 × 1365, 994 × 1325, 1365 × 1024 and 1325 × 994 units, with either note. In 749 × 998 and 998 × 749 it may scroll, with "▼ More below", and every picture is whole and easy to tap.
- [x] README, the help page and `CLAUDE.md` say what the page shows now.
- [x] On the Manta (1.0.10, 2027-01-01, passed for opening, picture, changed margin or gap, moving a line, and a landscape note): the page opens quickly; the picture shows what the layout gives, on an upright and on a landscape note.

## Handoff (2027-01-01, 09:36)

- **Done:** the page is built (add2b74), the diff and the pictures of the built page were read, `npm test` passes (4803).
- **1.0.10 is in MyStyle on the Manta** since 2027-01-01 09:35 (sha256 fecdc062…, the same on the Mac), as decided below. It holds TASK-0213 too.
- **Tried:** all five steps for the Layout page passed on 2027-01-01.
- **Set aside:** sections by number of panels (the first proposal), and the plain grids on this page, since Grid makes them.
- **Open:** `npm test` took 80 s on a busy Mac, over the 60 s limit, as it did before this task.

## The cells

One line for each layout, in the order of the pictures: rows × columns, then each cell as row, column, rows, columns.

**Upright note**

```text
2 rows
2 x 2: 0 0 1 2 | 1 0 1 1 | 1 1 1 1
2 x 2: 0 0 1 1 | 0 1 1 1 | 1 0 1 2
3 x 3: 0 0 2 3 | 2 0 1 1 | 2 1 1 1 | 2 2 1 1
3 x 3: 0 0 1 1 | 0 1 1 1 | 0 2 1 1 | 1 0 2 3
2 x 6: 0 0 1 3 | 0 3 1 3 | 1 0 1 2 | 1 2 1 2 | 1 4 1 2
2 x 6: 0 0 1 2 | 0 2 1 2 | 0 4 1 2 | 1 0 1 3 | 1 3 1 3
```

```text
3 rows
3 x 2: 0 0 1 2 | 1 0 1 1 | 1 1 1 1 | 2 0 1 2
3 x 2: 0 0 1 2 | 1 0 1 1 | 1 1 1 1 | 2 0 1 1 | 2 1 1 1
3 x 2: 0 0 1 1 | 0 1 1 1 | 1 0 1 2 | 2 0 1 1 | 2 1 1 1
3 x 2: 0 0 1 1 | 0 1 1 1 | 1 0 1 1 | 1 1 1 1 | 2 0 1 2
3 x 6: 0 0 1 6 | 1 0 1 3 | 1 3 1 3 | 2 0 1 2 | 2 2 1 2 | 2 4 1 2
3 x 6: 0 0 1 2 | 0 2 1 2 | 0 4 1 2 | 1 0 1 3 | 1 3 1 3 | 2 0 1 6
3 x 3: 0 0 1 3 | 1 0 1 1 | 1 1 1 1 | 1 2 1 1 | 2 0 1 1 | 2 1 1 1 | 2 2 1 1
3 x 3: 0 0 1 1 | 0 1 1 1 | 0 2 1 1 | 1 0 1 3 | 2 0 1 1 | 2 1 1 1 | 2 2 1 1
3 x 3: 0 0 1 1 | 0 1 1 1 | 0 2 1 1 | 1 0 1 1 | 1 1 1 1 | 1 2 1 1 | 2 0 1 3
3 x 6: 0 0 1 3 | 0 3 1 3 | 1 0 1 2 | 1 2 1 2 | 1 4 1 2 | 2 0 1 3 | 2 3 1 3
3 x 6: 0 0 1 2 | 0 2 1 2 | 0 4 1 2 | 1 0 1 3 | 1 3 1 3 | 2 0 1 2 | 2 2 1 2 | 2 4 1 2
3 x 3: 0 0 1 2 | 0 2 1 1 | 1 0 1 1 | 1 1 1 2 | 2 0 1 2 | 2 2 1 1
```

```text
4 rows
4 x 2: 0 0 1 2 | 1 0 1 1 | 1 1 1 1 | 2 0 1 1 | 2 1 1 1 | 3 0 1 1 | 3 1 1 1
4 x 2: 0 0 1 1 | 0 1 1 1 | 1 0 1 2 | 2 0 1 1 | 2 1 1 1 | 3 0 1 1 | 3 1 1 1
4 x 2: 0 0 1 1 | 0 1 1 1 | 1 0 1 1 | 1 1 1 1 | 2 0 1 2 | 3 0 1 1 | 3 1 1 1
4 x 2: 0 0 1 1 | 0 1 1 1 | 1 0 1 1 | 1 1 1 1 | 2 0 1 1 | 2 1 1 1 | 3 0 1 2
4 x 2: 0 0 1 2 | 1 0 1 1 | 1 1 1 1 | 2 0 1 2 | 3 0 1 1 | 3 1 1 1
4 x 2: 0 0 1 1 | 0 1 1 1 | 1 0 1 2 | 2 0 1 1 | 2 1 1 1 | 3 0 1 2
4 x 2: 0 0 1 2 | 1 0 1 1 | 1 1 1 1 | 2 0 1 1 | 2 1 1 1 | 3 0 1 2
4 x 2: 0 0 1 1 | 0 1 1 1 | 1 0 1 2 | 2 0 1 2 | 3 0 1 1 | 3 1 1 1
4 x 6: 0 0 1 6 | 1 0 1 3 | 1 3 1 3 | 2 0 1 2 | 2 2 1 2 | 2 4 1 2 | 3 0 1 3 | 3 3 1 3
4 x 6: 0 0 1 3 | 0 3 1 3 | 1 0 1 2 | 1 2 1 2 | 1 4 1 2 | 2 0 1 3 | 2 3 1 3 | 3 0 1 2 | 3 2 1 2 | 3 4 1 2
4 x 6: 0 0 1 2 | 0 2 1 2 | 0 4 1 2 | 1 0 1 3 | 1 3 1 3 | 2 0 1 2 | 2 2 1 2 | 2 4 1 2 | 3 0 1 3 | 3 3 1 3
4 x 3: 0 0 1 2 | 0 2 1 1 | 1 0 1 1 | 1 1 1 2 | 2 0 1 2 | 2 2 1 1 | 3 0 1 1 | 3 1 1 2
```

```text
Tall and large
2 x 2: 0 0 2 1 | 0 1 1 1 | 1 1 1 1
2 x 2: 0 0 1 1 | 0 1 2 1 | 1 0 1 1
3 x 2: 0 0 3 1 | 0 1 1 1 | 1 1 1 1 | 2 1 1 1
3 x 2: 0 0 1 1 | 0 1 3 1 | 1 0 1 1 | 2 0 1 1
3 x 3: 0 0 2 2 | 0 2 1 1 | 1 2 1 1 | 2 0 1 1 | 2 1 1 1 | 2 2 1 1
3 x 3: 0 0 1 1 | 0 1 1 1 | 0 2 1 1 | 1 0 1 1 | 2 0 1 1 | 1 1 2 2
4 x 2: 0 0 2 2 | 2 0 1 1 | 2 1 1 1 | 3 0 1 1 | 3 1 1 1
4 x 2: 0 0 1 1 | 0 1 1 1 | 1 0 1 1 | 1 1 1 1 | 2 0 2 2
4 x 2: 0 0 1 1 | 0 1 1 1 | 1 0 2 2 | 3 0 1 1 | 3 1 1 1
4 x 2: 0 0 2 1 | 0 1 1 1 | 1 1 1 1 | 2 0 1 1 | 2 1 2 1 | 3 0 1 1
4 x 2: 0 0 4 1 | 0 1 1 1 | 1 1 1 1 | 2 1 1 1 | 3 1 1 1
4 x 2: 0 0 1 1 | 0 1 4 1 | 1 0 1 1 | 2 0 1 1 | 3 0 1 1
```

**Landscape note**

```text
1 row
1 x 3: 0 0 1 2 | 0 2 1 1
1 x 3: 0 0 1 1 | 0 1 1 2
1 x 4: 0 0 1 2 | 0 2 1 1 | 0 3 1 1
1 x 4: 0 0 1 1 | 0 1 1 2 | 0 3 1 1
1 x 4: 0 0 1 1 | 0 1 1 1 | 0 2 1 2
1 x 5: 0 0 1 2 | 0 2 1 1 | 0 3 1 2
```

```text
2 rows
2 x 2: 0 0 1 2 | 1 0 1 1 | 1 1 1 1
2 x 2: 0 0 1 1 | 0 1 1 1 | 1 0 1 2
2 x 3: 0 0 1 3 | 1 0 1 1 | 1 1 1 1 | 1 2 1 1
2 x 3: 0 0 1 1 | 0 1 1 1 | 0 2 1 1 | 1 0 1 3
2 x 6: 0 0 1 3 | 0 3 1 3 | 1 0 1 2 | 1 2 1 2 | 1 4 1 2
2 x 6: 0 0 1 2 | 0 2 1 2 | 0 4 1 2 | 1 0 1 3 | 1 3 1 3
2 x 4: 0 0 1 4 | 1 0 1 1 | 1 1 1 1 | 1 2 1 1 | 1 3 1 1
2 x 4: 0 0 1 1 | 0 1 1 1 | 0 2 1 1 | 0 3 1 1 | 1 0 1 4
2 x 12: 0 0 1 4 | 0 4 1 4 | 0 8 1 4 | 1 0 1 3 | 1 3 1 3 | 1 6 1 3 | 1 9 1 3
2 x 12: 0 0 1 3 | 0 3 1 3 | 0 6 1 3 | 0 9 1 3 | 1 0 1 4 | 1 4 1 4 | 1 8 1 4
2 x 3: 0 0 1 2 | 0 2 1 1 | 1 0 1 1 | 1 1 1 2
2 x 4: 0 0 1 2 | 0 2 1 1 | 0 3 1 1 | 1 0 1 1 | 1 1 1 1 | 1 2 1 2
```

```text
3 rows
3 x 6: 0 0 1 6 | 1 0 1 3 | 1 3 1 3 | 2 0 1 2 | 2 2 1 2 | 2 4 1 2
3 x 3: 0 0 1 3 | 1 0 1 1 | 1 1 1 1 | 1 2 1 1 | 2 0 1 1 | 2 1 1 1 | 2 2 1 1
3 x 3: 0 0 1 1 | 0 1 1 1 | 0 2 1 1 | 1 0 1 3 | 2 0 1 1 | 2 1 1 1 | 2 2 1 1
3 x 3: 0 0 1 1 | 0 1 1 1 | 0 2 1 1 | 1 0 1 1 | 1 1 1 1 | 1 2 1 1 | 2 0 1 3
3 x 6: 0 0 1 3 | 0 3 1 3 | 1 0 1 2 | 1 2 1 2 | 1 4 1 2 | 2 0 1 3 | 2 3 1 3
3 x 6: 0 0 1 2 | 0 2 1 2 | 0 4 1 2 | 1 0 1 3 | 1 3 1 3 | 2 0 1 2 | 2 2 1 2 | 2 4 1 2
```

```text
Tall and large
2 x 2: 0 0 2 1 | 0 1 1 1 | 1 1 1 1
2 x 2: 0 0 1 1 | 0 1 2 1 | 1 0 1 1
2 x 3: 0 0 2 1 | 0 1 1 1 | 0 2 1 1 | 1 1 1 1 | 1 2 1 1
2 x 3: 0 0 1 1 | 0 1 1 1 | 0 2 2 1 | 1 0 1 1 | 1 1 1 1
2 x 3: 0 0 1 1 | 0 1 2 1 | 0 2 1 1 | 1 0 1 1 | 1 2 1 1
2 x 3: 0 0 2 1 | 0 1 1 1 | 0 2 2 1 | 1 1 1 1
2 x 3: 0 0 2 1 | 0 1 2 1 | 0 2 1 1 | 1 2 1 1
2 x 3: 0 0 1 1 | 0 1 2 1 | 0 2 2 1 | 1 0 1 1
3 x 3: 0 0 3 2 | 0 2 1 1 | 1 2 1 1 | 2 2 1 1
3 x 3: 0 0 1 1 | 0 1 3 2 | 1 0 1 1 | 2 0 1 1
3 x 3: 0 0 2 2 | 0 2 1 1 | 1 2 1 1 | 2 0 1 1 | 2 1 1 1 | 2 2 1 1
3 x 3: 0 0 1 1 | 0 1 1 1 | 0 2 1 1 | 1 0 1 1 | 2 0 1 1 | 1 1 2 2
```

## Outcome

The Layout page is built as a grid of pictures, with the 42 upright and 36 landscape layouts of this note, and it was tried on the Manta with 1.0.10 (the last box of Acceptance). Nothing was tried on a Nomad or an A5 X. The README and `CLAUDE.md` describe it; the help page's sentence about Layout was still true and stays.

One thing in the planner did need a change. Holding a line of a planned layout threw an error when a column of the layout's grid had no panel ending on it, such as the first column of a row "AAABBB" (`rectPlanOf` in `src/edits.ts`).

Readings chosen:

- A picture uses the margins the plan uses, which is what a tap cuts inside. Page set-up can show other margins while a plan keeps its own.
- A new layout takes the chosen border width. With "Same as template" it takes the default width, and so does its picture.
- Twelve pictures stand in a line only when each stays at least 90 units wide, so a Nomad held sideways has six.
- The nine plain grids live on in `testing/plainGrids.ts`, for tests only, so the tests that planned with them check what they checked. The random plans still draw from the twelve old choices, so the known differences of each seed stand. `__tests__/layoutCuts.test.ts` covers the 78 new layouts.

The box about README, help page and `CLAUDE.md` has no test, and the box about the Manta needs the tablet.

**Added 2027-01-01, after the review of FEAT-0016.** The list keeps 40 units of empty room under its last row (`src/ListWindow.tsx`), which the sizes of the pictures did not count. So in four of the eight large windows the page could be moved a few units with nothing hidden; "▼ More below" did not show, since that room does not count as a row. The sizes count it now, and the room under a line of pictures went from 6 to 4 units, so the pictures are at most a few units narrower. This was worked out in the tests and not seen on a tablet. Evidence: `__tests__/layoutPage.test.tsx`, "all fit".

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2027-01-01 (user:owner)
> Install the new Layout page on the Manta as 1.0.10?
> Decided: install 1.0.10.
