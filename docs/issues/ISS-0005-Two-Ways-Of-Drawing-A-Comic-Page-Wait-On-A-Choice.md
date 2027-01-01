---
type: "[[issue]]"
id: ISS-0005
title: "Two ways of drawing a comic page wait on the owner's choice of which to build for"
status: fixed
phase:
owner: unassigned
created: 2026-12-21
updated: 2026-12-30
source: ["Chat, 2026-12-21, about two ways of drawing a comic page", "Chat, 2026-12-21, on the costs", "Chat, 2026-12-21, about the template trials in Layer Tools", "Chat, 2026-12-21, after a run of the cut probe (test 0014 of supernote-event-probe)", "test 0014 of supernote-event-probe, runs of 2026-12-21 (Event Probe 0.0.17 to 0.0.22)"]
reported_by: "user:owner"
question: ""
severity: medium
component: "Direction of the plugin: src/edits.ts (Edit page), src/clear.ts (Clear), src/supernote.ts (device calls)"
parent: ""
related: ["[[FEAT-0007-Panels-Become-The-Page-Template]]", "[[FEAT-0008-Clean-Up-Outside-The-Panels-With-One-Press]]", "[[REF-0002-Two-Ways-To-Draw-A-Comic-Page-Panels-As-Template-Or-Top-Layer]]", "[[ISS-0004-A-Page-Of-Panels-Cannot-Be-Used-Again]]", "[[RISK-0005-Covering-The-Gaps-In-White-May-Hide-Too-Much-Or-Too-Little]]", "[[FEAT-0005-Change-Panels-After-They-Are-Drawn]]", "[[TASK-0044-Cover-Gaps-Lays-White-Over-The-Gaps]]", "[[TASK-0032-Thin-Template-Lines-Are-Not-Panel-Borders]]", "[[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]]", "[[RISK-0006-Rewriting-A-Stroke-The-User-Partly-Erased-May-Make-It-Vanish]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# Two ways of drawing a comic page wait on the owner's choice of which to build for

## Problem
The plugin's next features depend on how a user draws a comic page, and there are two ways. In Flow A the panels become the page's template and the user draws over them. In Flow B the panels stay on the top layer and the user draws under them. A note page has room for four drawing layers, which shapes both. The leaning is Flow A, and a review was requested. The review and its recommendation are in [[REF-0002-Two-Ways-To-Draw-A-Comic-Page-Panels-As-Template-Or-Top-Layer]]; this issue holds the decision.

> [!note] Requested — 2026-12-21 (user:owner)
> Both ways of working are to be supported, and the review says which comes first. In one, the panels become the template and the drawing goes over them; a clean-up that erases what lies outside the panels is still useful there. In the other, the panels are the top layer and all drawing lies below. A note has only five layers, and neither the Background Layer nor Main Layer can be removed; this belongs in the shared Supernote notes. The ideal order from the top is panels, main ink, tone, sketch, guides, with the guides removed after sketching. Panels on top mainly make it easier to draw cleanly up to the edges. Other means can do that too, so the template way may deserve the focus.

> [!note] Answer on the costs — 2026-12-21 (user:owner)
> Layer Tools can already create a template; the leaning is to add that to Comic Panels too. The proposed clean-up is no use if only whole strokes can be deleted. Research must show whether that is so, since the normal eraser takes away part of a line. Panels need not be final before they become a template: the user can change them and make a new one, and that must be as easy as possible. Borders under 4 px are no problem to raise again: the agreed rule is that they do not count as panels.
>
> The trials in Layer Tools with changing a template are to be looked at.

## Options
- **(A) Flow A first (recommended).** Build two new features: "Make this page's panels the template", which settles [[ISS-0004-A-Page-Of-Panels-Cannot-Be-Used-Again]] with its option (a), and "Clean up outside the panels". The clean-up deletes strokes that lie wholly in the gaps and the margin, and cuts strokes that cross a border at the border's edge by shortening their point lists. The probe test 0014 of supernote-event-probe showed that this works for the pens and poorly for the marker, and that a stroke the user partly erased cannot be cut. The clean-up draws no white or border over the cut ink (decided below). Cover gaps and the white-cover changes on template borders stay built, at lower priority, and serve as a last step on a free top layer.
- **(B) Flow B first.** Run `sortLayers` on the device and use it to keep the Panels layer on top. Probe the widest white line and make Cover gaps faster ([[RISK-0005-Covering-The-Gaps-In-White-May-Hide-Too-Much-Or-Too-Little]]). Accept that the tone layer can only be made once the guides layer is deleted.
- **(C) Both as equals.** Every new feature, text and tablet walk covers both flows. This doubles the tablet checks.

## Recommendation
(A). It fits ink, tone, sketch and guides within the four drawing layers at the same time. The borders cannot be lassoed or erased by accident. A saved page of panels starts the next page of a series from the Supernote's own template list. The clean edge that Flow B gives can be had at the end instead, by covering the gaps on a top layer once the guides layer is deleted.

Its costs, as they stand after the owner's answer of 2026-12-21:
- **Changing panels after drawing means making the template again.** Panels need not be final first: the user changes them and makes a new template, and the plugin should make that one step. The step replaces the page, because replacing the page is the only way to give a page that exists a new template (supernote-plugins-common REF-0011). Measured in test 0011 of supernote-event-probe: 19 of 19 items came over, both options were confirmed to work, and the run took 7.6 to 9.9 s including 3 to 4.5 s of the probe's own waits. The Supernote's undo list is empty afterwards. Layer Tools' "Create template" with "Update this page" does the same as a product (its version 0.1.13), but it has not run on a Supernote in that form.
- **Cutting a stroke at a border works for pens and poorly for the marker.** The probe test 0014 of supernote-event-probe ran on an A5 X2 on 2026-12-21 (Event Probe 0.0.17 to 0.0.22); supernote-plugins-common REF-0004, "Cutting or trimming a stroke", has the facts. A plugin can cut a pen stroke by shortening its point lists and inserting new strokes for further pieces, in about 0.1 s per stroke. Pen ink then stops 0 to 1 px short of the border and never on it, but a round end leaves white in its two corners. The marker's cut ends come out tilted, chevron-shaped or round, with white wedges of about 5 to 15 px.
- **The eraser's straight cut cannot be copied.** The Supernote's eraser leaves pieces that keep only an outline and draw with straight, flat ends. A plugin cannot get such an outline drawn: the Supernote draws a stroke a plugin writes from its points, and a stroke with no points draws as nothing.
- **Strokes the user partly erased are left alone.** They have no points, so they cannot be cut. Writing one back made it vanish on the tablet, so the clean-up must not rewrite them ([[RISK-0006-Rewriting-A-Stroke-The-User-Partly-Erased-May-Make-It-Vanish]]). It can only leave them or delete them whole.
- **No white or border over cut ink.** Drawing white and the border again on top of the cut strokes, to hide the corners, is rejected: each layer stays independent. The proposal is to say instead that the clean-up does not work well with the marker.

> [!note] Decided — 2026-12-21, after a run of the cut probe (test 0014 of supernote-event-probe)
> No border and no white is painted on the drawing layers, since no layer may depend on another. To consider: say that the clean-up suits the marker poorly, and use the fact that marker ink does not cover colours that are already there.

Withdrawn as a cost: borders under 4 px. It was already decided that template lines under 4 px are not panel borders (rule R1), and that 3 px panels are not turned into templates ([[TASK-0021-Find-Why-White-Marks-Land-Bigger-Than-Planned]], "Decision record"). So there is no question about refusing or warning.

Where "Make this page's panels the template" lives: the leaning is Comic Panels. It is a leaning, not a decision, and it is part of the choice of (A).

The cockpit card fb039c6274f6 asks three questions. The one on thin borders is void, for the reason above. The one on where making the template lives now has a leaning: Comic Panels. The choice of (A), (B) or (C) is still open.

## Decision
Decided 2026-12-21 in cockpit card fb039c6274f6: (A), template first ([[TASK-0035-Settings-Sit-Beside-The-Page-Picture]], "Decision record"): panels become the template, and ink, tone, sketch and guides get the four drawing layers. The template is made in Comic Panels, and borders under 4 px get a warning; the Border width 0.2 (3 px) is taken off the list by [[TASK-0045-Border-Width-No-Longer-Offers-3-px]]. Two features build it: [[FEAT-0007-Panels-Become-The-Page-Template]] (Draw as Template on the main page) and [[FEAT-0008-Clean-Up-Outside-The-Panels-With-One-Press]] (one press with no screen cuts strokes at the borders). The clean-up is planned and cuts marker strokes too, and it says that this is its weak spot. The text below, from "Options" to "Actual", is the question as it was asked. This issue is fixed when both features are done.

## Expected
The owner picks (A), (B) or (C). Then the planner files the new features with their tasks, and the roadmap moves the lower-priority pieces under Later.

## Actual
No choice yet. Statuses and the focus stay as they are until the owner answers.

## Evidence
- [[REF-0002-Two-Ways-To-Draw-A-Comic-Page-Panels-As-Template-Or-Top-Layer]]: both flows step by step, the features of version 0.0.15 against each flow, the comparison and the recommendation.
- supernote-plugins-common `docs/reference/REF-0002-Layers.md`, "How many layers a page has room for, and a stack for a comic page": the layer limit with its sources.
- Plugin API docs, types/layer (read 2026-12-21): Main Layer can be moved and made current, but not deleted or renamed; the Background Layer can only be shown or hidden.
- supernote-plugins-common `docs/reference/REF-0004-Notes-Lasso-And-SDK-Behaviour.md`, "Cutting or trimming a stroke": what a plugin can and cannot do to a stroke, as measured on the tablet on 2026-12-21, and the hazard for partly erased strokes.
- supernote-event-probe its acceptance test 0014, "Cutting A Pen Stroke At A Line", Evidence: the runs of Ways A to G on the owner's A5 X2, 2026-12-21.
- supernote-plugins-common `docs/reference/REF-0011-Pictures-As-Page-Templates.md`, "A page that exists gets a new background by being replaced": the only way to give an open page a new template, with its measured costs.
- Sibling search: no sibling found (searched `docs/issues/` for: flow, template, top layer, layer limit, clean-up, outside).

## Next Actions
- [x] Choose (A), (B) or (C), and where making the template lives. Decided 2026-12-21: (A), in Comic Panels.
- [x] Then file the new features and their tasks: [[FEAT-0007-Panels-Become-The-Page-Template]] and [[FEAT-0008-Clean-Up-Outside-The-Panels-With-One-Press]] (2026-12-21).
- [~] Not done at this close-out, which edits nothing outside `docs/`: update `ROADMAP.md` and [[REF-0002-Two-Ways-To-Draw-A-Comic-Page-Panels-As-Template-Or-Top-Layer]].
- [x] The probe supernote-event-probe TASK-0014 ran on 2026-12-21: pens cut well, the marker poorly, partly erased strokes cannot be cut (Recommendation, costs).
- [x] Does the clean-up say plainly that it does not work well with the marker? Decided: it cuts marker strokes and says so.
- [x] Answered by the request of 2026-12-27 for a clear setting that offers a panel layer or a template. The question was whether the decision against white and border on top also rules out "Finish the frame" on a separate new top layer ([[REF-0002-Two-Ways-To-Draw-A-Comic-Page-Panels-As-Template-Or-Top-Layer]], "Other ways to get clean edges without a top panel layer", item 2).

## Fix
Fixed on 2026-12-30. Template first was decided on 2026-12-21, and both ways were requested on 2026-12-27. The row "Draw panels in" offers "Layer" or "Template" ([[TASK-0120-A-Clear-Choice-Panels-As-A-Layer-Or-As-The-Template]], `__tests__/panelsRow.test.tsx`).
