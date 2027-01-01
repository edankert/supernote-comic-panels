---
type: "[[feature]]"
id: FEAT-0008
title: "Clean up outside the panels with one press, no screen"
status: deferred
phase: "[[PHASE-0005-Clearing-And-Cleaning-Up-Every-Kind-Of-Drawing]]"
owner: user:owner
created: 2026-12-21
updated: 2027-01-01
source: ["Chat, 2026-12-21, four messages: the plan may start; the clean-up is planned and cuts marker strokes too; it is one press with no screen; the page may be blank for a while", "A plan file outside the repo, Part 1"]
goal: "While sketching on a Supernote, one press of a Comic Panels button in the side toolbar cuts the user's pen and marker strokes at the panel borders and deletes strokes wholly outside the panels, on the layers chosen on the main page, with no screen and with a message only when there is something to say."
requirements: []
tasks: ["[[TASK-0050-Rules-That-Cut-Strokes-At-The-Panel-Borders]]"]
deferred: ["[[TASK-0049-Measure-Many-Strokes-In-One-Press-With-No-Screen]]", "[[TASK-0051-Clean-Up-Settings-On-The-Main-Page]]", "[[TASK-0052-Clean-Up-Panels-Button-Cleans-The-Whole-Page]]", "[[TASK-0053-Lasso-Button-Cleans-The-Lassoed-Strokes]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0009-Clean-Up-Outside-The-Panels-On-Device]]"]
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[FEAT-0010-Partly-Erased-Strokes-Handled-Like-Other-Strokes]]", "[[ISS-0005-Two-Ways-Of-Drawing-A-Comic-Page-Wait-On-A-Choice]]", "[[FEAT-0007-Panels-Become-The-Page-Template]]", "[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]", "[[FEAT-0006-Remember-Settings-Between-Runs]]", "[[TASK-0035-Settings-Sit-Beside-The-Page-Picture]]", "[[RISK-0006-Rewriting-A-Stroke-The-User-Partly-Erased-May-Make-It-Vanish]]", "[[RISK-0008-The-Clean-Up-Press-Changes-The-Note-With-No-Preview]]", "[[REF-0002-Two-Ways-To-Draw-A-Comic-Page-Panels-As-Template-Or-Top-Layer]]"]
---

# Clean up outside the panels with one press, no screen

## Goal
After this feature, a user who is sketching taps one Comic Panels button in the Supernote's side toolbar, and the ink that ran over the panel borders is gone. Pen and marker strokes that cross a border are cut at the border's inner edge; strokes wholly in the gaps or the margin are deleted. No screen opens; a small box over the note says something only when there is something to say.

It is the clean-up of the "Template first" way of working chosen for [[ISS-0005-Two-Ways-Of-Drawing-A-Comic-Page-Wait-On-A-Choice]]: the panels are the page's template ([[FEAT-0007-Panels-Become-The-Page-Template]]), and the drawing on the four layers above it is tidied at the borders.

> [!note] Required — 2026-12-21 (also in [[TASK-0035-Settings-Sit-Beside-The-Page-Picture]])
> The clean-up runs during sketching, from one press of a button, and opens no screen.

> [!note] Decided — 2026-12-21
> The clean-up is planned. It also cuts marker strokes, and the plugin states their weak spot: an uneven cut end.

## Scope
In:
- **A second toolbar button, "Clean up panels"** (`showType` 0: it opens no screen). One press cleans the whole open page with the last settings.
- **The settings on the main page**: which layers are cleaned, and what happens to a stroke across a border ("Cut", the start value, or "Remove"). They rarely change.
- **What happens to each kind of stroke**:
  - A pen stroke that crosses a border is cut at the border's inner edge, so no ink sits on or past the border line. A stroke that crosses a gap becomes two or more strokes.
  - A pen stroke wholly outside every panel is deleted.
  - A marker stroke is cut the same way. Its cut end comes out uneven and can leave a white wedge of about 5 to 15 px against the border; the message says so in one line when marker strokes were cut.
  - A stroke the user partly erased is never cut or rewritten ([[RISK-0006-Rewriting-A-Stroke-The-User-Partly-Erased-May-Make-It-Vanish]]). It is deleted when it lies wholly outside the panels and left alone otherwise. The message says how many were left.
  - This plugin's lines and white marks, white strokes, pictures, text, headings and links are never touched, as with Clear.
- **The message**: only when there is something to say (strokes left alone, marker strokes cut, or nothing changed because the page had changed), as a small box over the note, top right, closed by a tap on it or outside it.
- **Silent or covered**: a press that only cuts and deletes with the open-page calls shows no screen at all. A press that must insert pieces, reload the page or runs long shows a plain cover with progress until the page is ready (allowed since 2026-12-21).
- **Later, as its own task**: a button in the lasso toolbar that cleans only the lassoed strokes ([[TASK-0053-Lasso-Button-Cleans-The-Lassoed-Strokes]]). A lasso button that changes strokes is not measured yet.

Out:
- Clear inside a panel stays on the main page as it is.
- Drawing white or borders over cut ink, or onto any drawing layer: each layer stays independent (decided in ISS-0005).
- Rebuilding the path of a partly erased stroke. It was left out because it changes how the stroke looks. That was replaced on 2026-12-22: round stroke ends are accepted, and a partly erased stroke that crosses a border is rebuilt and then cut as other strokes are. [[TASK-0074-The-Clean-Up-Cuts-Partly-Erased-Strokes]] ([[FEAT-0010-Partly-Erased-Strokes-Handled-Like-Other-Strokes]]) adds it after this feature's button is built. Until then such a stroke is left alone, as this note says.

## What is measured, and what is not
Measured in supernote-plugins-common `docs/reference/REF-0014-Plugin-Buttons-And-How-A-Plugin-Opens.md` ("What the tests showed", "What follows for a plugin") and `REF-0004-Notes-Lasso-And-SDK-Behaviour.md` ("Cutting or trimming a stroke", Ways A to G):
- A press with no screen reaches the plugin, from the side toolbar and the lasso toolbar, and nothing flashes.
- Changing or deleting one line with `modifyPageElements` and `deletePageElements` from such a press shows with no blink, in about 0.1 s. `reloadFile` blinks; `insertElements` blinked in one run and not the next.
- A small box over the live note works, and a tap outside it closes it and leaves no mark.
- Pen strokes cut by their points stop 0 to 1 px short of the border; marker ends come out uneven; partly erased strokes have no points to cut.

Not measured, and checked first ([[TASK-0049-Measure-Many-Strokes-In-One-Press-With-No-Screen]]): many strokes changed or deleted in one no-screen press, and how long that takes (200 strokes took 28.5 s in an earlier test by another route). Also not measured: a lasso button changing the lassoed strokes; whether rewriting a cut stroke's outline helps the lasso and the eraser; how three buttons of one plugin look in the toolbar list.

## Rule that changes
Today `CLAUDE.md` ("Project-specific notes") says: "The plugin changes the note only when Draw is tapped on the main page." The clean-up press changes the note outside that Draw, so the rule needs new words. Proposed wording, to replace that sentence when the implementing task lands (the task, not the planner, edits `CLAUDE.md`):

> The plugin changes the note only from its own action: Draw on the main page, or a press of the "Clean up panels" button (and, once built, the "Clean up" button in the lasso toolbar). With "Draw as: Template", Draw also makes the page's template: it can replace the open page, which empties the Supernote's undo, and it says "Cannot be undone" on the main page before it does. The clean-up press cuts the user's strokes at the panel borders and deletes strokes wholly outside the panels, on the layers ticked on the main page; it never touches this plugin's lines or white marks, white strokes, pictures, text, headings or links, and never cuts or rewrites a stroke the user partly erased.

The sentences that follow it in `CLAUDE.md` (how Draw deletes old lines, Clear's rules) stay as they are. [[FEAT-0007-Panels-Become-The-Page-Template]] and [[FEAT-0008-Clean-Up-Outside-The-Panels-With-One-Press]] share this wording; whichever lands first writes the part that is built and leaves out the rest.

## Assumptions the owner can overrule
- "The last settings" are kept in memory while the plugin runs, as the main page keeps its Border width today. After the Supernote restarts the plugin, the press uses the start values (every layer that is not a Panel layer, Cut) until the main page is opened. Keeping them across restarts is part of [[FEAT-0006-Remember-Settings-Between-Runs]], which is filed for later.
- The clean-up cannot be undone with the Supernote's undo (cutting empties it; REF-0004, "Cutting or trimming a stroke"). The settings on the main page say so, since there is no screen before the press.
- Partly erased strokes left alone are counted in the message; they are not marked on the page, because the press has no picture to mark them on.

## Acceptance
- One press of "Clean up panels" opens no screen, and afterwards no pen ink lies on or past any panel border on the ticked layers.
- Pen strokes wholly in the gaps or the margin are gone; strokes inside the panels are unchanged.
- Marker strokes across a border are cut, and the box says that marker ends may be uneven.
- A partly erased stroke across a border is still on the page, unchanged, and the box counts it; one wholly outside is gone.
- This plugin's lines, white marks, white strokes, pictures, text, headings and links are unchanged.
- When the page changed between the plan and the change, nothing changes and the box says so.

## Verification
Not built yet.

## Links
- Tasks: [[TASK-0049-Measure-Many-Strokes-In-One-Press-With-No-Screen]], [[TASK-0050-Rules-That-Cut-Strokes-At-The-Panel-Borders]], [[TASK-0051-Clean-Up-Settings-On-The-Main-Page]], [[TASK-0052-Clean-Up-Panels-Button-Cleans-The-Whole-Page]], [[TASK-0053-Lasso-Button-Cleans-The-Lassoed-Strokes]]
- Tests: [[TST-0001-Unit-Tests]], [[TST-0009-Clean-Up-Outside-The-Panels-On-Device]]
- Risks: [[RISK-0006-Rewriting-A-Stroke-The-User-Partly-Erased-May-Make-It-Vanish]], [[RISK-0008-The-Clean-Up-Press-Changes-The-Note-With-No-Preview]]
- Repo paths: `index.js` and `src/buttons.ts` (buttons), `src/clear.ts` (sorting strokes inside, crossing and outside; `protectionOf`), `src/supernote.ts` (every device call), `App.tsx` (settings)

## Deferred
Deferred on 2026-12-30 to a version after 1.0.0 (cockpit card 91e42b74a89e). Its open tasks are deferred with it. What is already built stays in the code.
