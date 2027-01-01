---
type: "[[feature]]"
id: FEAT-0020
title: "Two pages side by side, as in a comic book"
status: deferred
phase: "[[PHASE-0006-Reading-Pages-As-Spreads]]"
owner: user:owner
created: 2027-01-01
updated: 2027-01-01
source: ["Chat, 2027-01-01, on a reading mode that shows two pages side by side"]
goal: "The user sees the pages of the open note two by two, as in a printed comic, picks a spread from small pictures of all pages and sees it large."
requirements: []
tasks: []
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[FEAT-0017]]"]
---

# Two pages side by side, as in a comic book

## Goal
The user sees the pages of the open note two by two, as in a printed comic, picks a spread from small pictures of all pages and sees it large. A spread is the two pages that lie open beside each other.

## What was asked for (2027-01-01)
- Proposed: a reading mode that shows the pages in landscape view as in a printed comic book or magazine, so that spreads are easier to judge. To be reviewed first: whether it belongs in Comic Panels or in a plugin of its own, and whether somebody has made it already.
- Decided: it becomes part of Comic Panels, mainly for the user's own pages while drawing. Required: an index of all pages as small pictures, two pages together as one spread. A tap picks a spread, and the spread of the open page is marked. Pictures of it were asked for.
- Decided: it is not part of the release that was being made on that day.
- Decided, on the three pictures and the proposal below: all of it is accepted, with its own button in the Supernote's toolbar.

So it is part of Comic Panels, for the user's own notes, in a later version. A plugin of its own was proposed and not chosen.

## Decided, with pictures
Pictures: `docs/reference/assets/2027-01-01-spreads-manta-sideways.png`, `2027-01-01-spreads-manta-upright.png`, `2027-01-01-spreads-nomad.png`.

- **A button of its own in the Supernote's toolbar** opens it, without reading the panels first. It needs a new button id (not 100 or 101, `src/buttons.ts`) and an icon.
- **All pages:** opens first. Small pictures two by two with their page numbers; the spread of the open page has a thick black frame and is in sight. A tap shows a spread large.
- **The spread:** the two pages touch, with a thin grey line at the fold. ◀ and ▶ or a swipe go to the next spread, ‹ goes back to all pages. A tap on a page closes the plugin's screen and goes to that page in the note.
- **Page 1:** "Alone" (a cover, on the right) or "With page 2".
- **Read from:** "Left" or "Right", for manga. "Right" also puts the lower page number on the right.
- **A landscape page** is shown alone, large.
- It changes nothing in the note. It may have to save the note first, as the working page does.
- **Sizes:** held sideways, two upright pages take the full width on all three models and fit under the title bar, at two thirds of their real size on a Manta. Held upright they are half as wide as the screen each.

## Findings
- **Who has made it:** on 2027-01-01 no Supernote plugin with two pages side by side was found, and no such view of the Supernote itself. The closest is [Supernote Book](https://github.com/burgoon/supernote-book) (MIT licence): all notebooks page by page, a tap opens the page; its page does not mention spreads.
- **Calls:** `generateNotePng` takes a page number, so it should make a picture of any page of the note; `getNoteTotalPageNum` gives the number of pages and `jumpToPage` goes to one while the plugin's screen is open.
- **Speed is the risk.** A page picture takes 0.6 to 1 s, so twenty pages take 12 to 20 s the first time. Agreed, not tried yet: make the open spread first and then the ones near it, show the others as empty pages with their numbers until they are ready, and keep the small pictures so that only changed pages are made again. The work starts with a test of this on the tablet.

## Open questions
- How can the plugin tell which pages changed since their small pictures were made? The note file may show it.
- Can the page pictures be read from the note file, quicker than `generateNotePng`?
- Does `generateNotePng` leave out hidden layers, as the page does?
